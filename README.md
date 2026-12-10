# AutoParts Hub — MERN Stack E-commerce

Car-parts store with a REST API (Node.js + Express + MongoDB) and a React (Vite) frontend.

## Features
| Requirement | Where it is implemented |
|---|---|
| **Authentication** (register/login, bcrypt, JWT) | `server/controllers/authController.js`, `middleware/auth.js → protect` |
| **Authorization** (roles `user` / `admin`, ownership checks) | `middleware/auth.js → authorize`, `orderController.getOrder` |
| **Multer** (product images, avatars; type + 2 MB limit) | `server/middleware/upload.js` |
| **MongoDB** (Mongoose models: User, Product, Order) | `server/models/` |
| **React** (routing, context, protected routes, admin UI) | `client/src/` |
| Validation, error handling, logging | `express-validator`, `middleware/errorHandler.js`, `winston` + `morgan` → `server/logs/` |
| Security | helmet, CORS, rate-limit on `/api/auth`, password hashing, server-side price calculation |
| Reviews & ratings, admin analytics, contact form, order cancel, password change | `reviewController`, `adminController` (MongoDB aggregation), `contactController` |
| Tests | `server/tests/api.test.js` (12 integration tests) |
| Deployment | `server/Dockerfile`, `docker-compose.yml` |

## Quick start (one command)
```bash
npm run setup      # installs root + server + client
# create server/.env from server/.env.example and put your MONGO_URI in it
npm run seed       # 21 products + admin user
npm run dev        # starts API (5000) and website (5173) together
```
Search the code for `VIVA:` to jump to every place where Multer, Authentication, Authorization and MongoDB are used.

## Run locally (step by step)
```bash
# 1. API
cd server
npm install
cp .env.example .env          # Windows: copy .env.example .env   (then edit MONGO_URI if using Atlas)
npm run seed                  # 21 products + admin user
npm run dev                   # http://localhost:5000

# 2. React (new terminal)
cd client
npm install
npm run dev                   # http://localhost:5173
```
Admin login: `admin@autopartshub.com` / `Admin@123` (created by the seed script).

## API
Base URL `/api`. Auth: `Authorization: Bearer <JWT>`. Errors: `{ "success": false, "message": "...", "errors": [{field, message}] }`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | `{name,email,password}`; role always `user` |
| POST | `/auth/login` | public | returns `{token,user}` |
| GET | `/auth/me` | user | current user |
| POST | `/auth/avatar` | user | multipart, field `avatar` |
| POST | `/auth/wishlist/:productId` | user | toggle |
| GET | `/auth/users` | admin | list users |
| GET | `/products` | public | `?search&category&minPrice&maxPrice&sort=price\|-price\|name&page&limit` |
| GET | `/products/:id` | public | |
| POST | `/products` | admin | multipart, optional field `image` |
| PUT | `/products/:id` | admin | multipart |
| DELETE | `/products/:id` | admin | also deletes image file |
| POST | `/orders` | user | `{items:[{product,quantity}], shipping, paymentMethod}`; server computes total and decrements stock atomically |
| GET | `/orders/mine` | user | own orders |
| GET | `/orders` | admin | all orders |
| GET | `/orders/:id` | owner/admin | 403 for others |
| PATCH | `/orders/:id/status` | admin | cancelling restocks items |
| PUT | `/auth/profile` | user | `{name}` |
| PUT | `/auth/password` | user | `{currentPassword,newPassword}` |
| GET | `/products/:id/reviews` | public | |
| POST | `/products/:id/reviews` | user | `{rating 1-5, comment}`; one review per user, updates average |
| DELETE | `/reviews/:reviewId` | owner/admin | |
| PATCH | `/orders/:id/cancel` | owner | only while status is "Order Placed"; restocks |
| GET | `/admin/stats` | admin | revenue, orders by status, 7-day chart data, low stock |
| POST | `/contact` | public | contact form (rate-limited) |
| GET/DELETE | `/contact`, `/contact/:id` | admin | read / delete messages |
| GET | `/health` | public | |

Status codes used: 200, 201, 400 (bad id / bad upload), 401, 403, 404, 409 (duplicate / out of stock), 422 (validation), 429 (rate limit), 500.

## Tests
`cd server && npm test` (downloads an in-memory MongoDB on first run) or `TEST_MONGO_URI=mongodb://127.0.0.1:27017/autoparts_test npm test`.

## Docker
`docker compose up --build` → API on :5000. Then `docker compose exec api node seed/seed.js`.
