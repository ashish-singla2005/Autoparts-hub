process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod, app, adminToken, userToken, productId;
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

before(async () => {
  // Use TEST_MONGO_URI if provided, otherwise spin up an in-memory MongoDB.
  if (process.env.TEST_MONGO_URI) await mongoose.connect(process.env.TEST_MONGO_URI);
  else { mongod = await MongoMemoryServer.create(); await mongoose.connect(mongod.getUri()); }
  await mongoose.connection.dropDatabase();
  app = require('../app');
  const User = require('../models/User');
  await User.create({ name: 'Admin', email: 'admin@t.com', password: 'secret1', role: 'admin' });
});
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); if (mongod) await mongod.stop(); });

test('register validates input', async () => {
  const r = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '1' });
  assert.equal(r.status, 422);
  assert.ok(r.body.errors.length >= 3);
});

test('register + duplicate + login + me', async () => {
  const body = { name: 'Niharika', email: 'n@t.com', password: 'secret1' };
  let r = await request(app).post('/api/auth/register').send({ ...body, role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'user'); // role injection ignored
  userToken = r.body.token;
  r = await request(app).post('/api/auth/register').send(body);
  assert.equal(r.status, 409);
  r = await request(app).post('/api/auth/login').send({ email: 'n@t.com', password: 'wrong' });
  assert.equal(r.status, 401);
  r = await request(app).post('/api/auth/login').send({ email: 'admin@t.com', password: 'secret1' });
  adminToken = r.body.token;
  r = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${userToken}`);
  assert.equal(r.body.user.email, 'n@t.com');
  assert.equal(r.body.user.password, undefined);
});

test('protected route without/with bad token -> 401', async () => {
  assert.equal((await request(app).get('/api/orders/mine')).status, 401);
  assert.equal((await request(app).get('/api/orders/mine').set('Authorization', 'Bearer junk')).status, 401);
});

test('authorization: user cannot create product (403), admin can with multer image', async () => {
  const fields = (r) => r.field('name', 'Test Pad').field('brand', 'X').field('category', 'Brakes').field('price', '100').field('stock', '5').field('partNumber', 'T-1');
  let r = await fields(request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`));
  assert.equal(r.status, 403);
  r = await fields(request(app).post('/api/products').set('Authorization', `Bearer ${adminToken}`)).attach('image', PNG, { filename: 'a.png', contentType: 'image/png' });
  assert.equal(r.status, 201);
  assert.match(r.body.product.image, /^\/uploads\/image-/);
  productId = r.body.product._id;
  assert.equal((await request(app).get(r.body.product.image)).status, 200);
});

test('multer rejects non-image and oversized files', async () => {
  const base = () => request(app).post('/api/products').set('Authorization', `Bearer ${adminToken}`).field('name', 'n').field('brand', 'b').field('category', 'Brakes').field('price', '1').field('stock', '1').field('partNumber', 'T-2');
  let r = await base().attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
  assert.equal(r.status, 400);
  r = await base().attach('image', Buffer.alloc(3 * 1024 * 1024), { filename: 'big.png', contentType: 'image/png' });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /too large/i);
});

test('product list: search, filter, pagination; bad id -> 422', async () => {
  let r = await request(app).get('/api/products?search=test&category=Brakes');
  assert.equal(r.body.total, 1);
  r = await request(app).get('/api/products?maxPrice=50');
  assert.equal(r.body.total, 0);
  assert.equal((await request(app).get('/api/products/123')).status, 422);
});

test('order: server-side pricing, validation, stock decrement, oversell blocked', async () => {
  const shipping = { name: 'N', email: 'n@t.com', phone: '9876543210', address: 'Rajpura', city: 'Patiala', pincode: '140401' };
  const auth = { Authorization: `Bearer ${userToken}` };
  let r = await request(app).post('/api/orders').set(auth).send({ items: [{ product: productId, quantity: 2, price: 1 }], shipping: { ...shipping, phone: '123' } });
  assert.equal(r.status, 422);
  r = await request(app).post('/api/orders').set(auth).send({ items: [{ product: productId, quantity: 2, price: 1 }], shipping });
  assert.equal(r.status, 201);
  assert.equal(r.body.order.total, 200); // client price ignored
  const orderId = r.body.order._id;
  r = await request(app).get(`/api/products/${productId}`);
  assert.equal(r.body.product.stock, 3);
  r = await request(app).post('/api/orders').set(auth).send({ items: [{ product: productId, quantity: 10 }], shipping });
  assert.equal(r.status, 409);
  // user can't change status; admin can; cancel restocks
  assert.equal((await request(app).patch(`/api/orders/${orderId}/status`).set(auth).send({ status: 'Shipped' })).status, 403);
  r = await request(app).patch(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status: 'Cancelled' });
  assert.equal(r.status, 200);
  assert.equal((await request(app).get(`/api/products/${productId}`)).body.product.stock, 5);
});

test('order ownership: another user gets 403', async () => {
  const r2 = await request(app).post('/api/auth/register').send({ name: 'Other', email: 'o@t.com', password: 'secret1' });
  const mine = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${userToken}`);
  const r = await request(app).get(`/api/orders/${mine.body.orders[0]._id}`).set('Authorization', `Bearer ${r2.body.token}`);
  assert.equal(r.status, 403);
});

test('wishlist toggle & unknown route 404', async () => {
  let r = await request(app).post(`/api/auth/wishlist/${productId}`).set('Authorization', `Bearer ${userToken}`);
  assert.equal(r.body.wishlist.length, 1);
  r = await request(app).post(`/api/auth/wishlist/${productId}`).set('Authorization', `Bearer ${userToken}`);
  assert.equal(r.body.wishlist.length, 0);
  assert.equal((await request(app).get('/api/nope')).status, 404);
});

test('reviews: upsert, average recalculated, validation, delete rules', async () => {
  const U = { Authorization: `Bearer ${userToken}` };
  let r = await request(app).post(`/api/products/${productId}/reviews`).set(U).send({ rating: 9 });
  assert.equal(r.status, 422);
  r = await request(app).post(`/api/products/${productId}/reviews`).set(U).send({ rating: 4, comment: 'Good' });
  assert.equal(r.status, 201);
  await request(app).post(`/api/products/${productId}/reviews`).set(U).send({ rating: 5 }); // same user updates, not duplicates
  r = await request(app).get(`/api/products/${productId}/reviews`);
  assert.equal(r.body.count, 1);
  assert.equal((await request(app).get(`/api/products/${productId}`)).body.product.ratingAvg, 5);
  assert.equal((await request(app).post(`/api/products/${productId}/reviews`).send({ rating: 3 })).status, 401);
  const rid = r.body.reviews[0]._id;
  const o = await request(app).post('/api/auth/register').send({ name: 'Third', email: 'x@t.com', password: 'secret1' });
  assert.equal((await request(app).delete(`/api/reviews/${rid}`).set('Authorization', `Bearer ${o.body.token}`)).status, 403);
  assert.equal((await request(app).delete(`/api/reviews/${rid}`).set(U)).status, 200);
  assert.equal((await request(app).get(`/api/products/${productId}`)).body.product.ratingCount, 0);
});

test('owner can cancel only a fresh order; shipped cannot be cancelled', async () => {
  const U = { Authorization: `Bearer ${userToken}` }, A = { Authorization: `Bearer ${adminToken}` };
  const shipping = { name: 'N', email: 'n@t.com', phone: '9876543210', address: 'Rajpura', city: 'Patiala', pincode: '140401' };
  const before = (await request(app).get(`/api/products/${productId}`)).body.product.stock;
  const o = await request(app).post('/api/orders').set(U).send({ items: [{ product: productId, quantity: 1 }], shipping });
  const id = o.body.order._id;
  let r = await request(app).patch(`/api/orders/${id}/cancel`).set(U);
  assert.equal(r.body.order.status, 'Cancelled');
  assert.equal((await request(app).get(`/api/products/${productId}`)).body.product.stock, before);
  const o2 = await request(app).post('/api/orders').set(U).send({ items: [{ product: productId, quantity: 1 }], shipping });
  await request(app).patch(`/api/orders/${o2.body.order._id}/status`).set(A).send({ status: 'Shipped' });
  assert.equal((await request(app).patch(`/api/orders/${o2.body.order._id}/cancel`).set(U)).status, 409);
});

test('admin stats, contact form, profile & password', async () => {
  const U = { Authorization: `Bearer ${userToken}` }, A = { Authorization: `Bearer ${adminToken}` };
  assert.equal((await request(app).get('/api/admin/stats').set(U)).status, 403);
  let r = await request(app).get('/api/admin/stats').set(A);
  assert.equal(r.status, 200);
  assert.ok(r.body.stats.orders >= 2 && r.body.stats.last7Days.length === 7);
  assert.equal((await request(app).post('/api/contact').send({ name: 'a', email: 'bad', subject: '', message: 'x' })).status, 422);
  assert.equal((await request(app).post('/api/contact').send({ name: 'A', email: 'a@t.com', subject: 'Hi', message: 'Need fitment help' })).status, 201);
  assert.equal((await request(app).get('/api/contact').set(U)).status, 403);
  assert.equal((await request(app).get('/api/contact').set(A)).body.count, 1);
  assert.equal((await request(app).put('/api/auth/profile').set(U).send({ name: 'Niharika J' })).body.user.name, 'Niharika J');
  assert.equal((await request(app).put('/api/auth/password').set(U).send({ currentPassword: 'nope', newPassword: 'newpass1' })).status, 401);
  assert.equal((await request(app).put('/api/auth/password').set(U).send({ currentPassword: 'secret1', newPassword: 'newpass1' })).status, 200);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'n@t.com', password: 'newpass1' })).status, 200);
});
