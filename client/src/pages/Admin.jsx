import { useEffect, useState } from 'react';
import { api, imgUrl, onImgError, inr } from '../api';
import { useToast } from '../context/ToastContext';

const CATS = ['Engine', 'Brakes', 'Electrical', 'Suspension', 'Tyres', 'Accessories'];
const STATUSES = ['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const TABS = [['overview', 'Overview'], ['products', 'Products'], ['orders', 'Orders'], ['messages', 'Messages'], ['users', 'Users']];
const empty = { name: '', brand: '', category: 'Engine', price: '', stock: '', partNumber: '', description: '' };

export default function Admin() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="page-pad">
      <h1>Admin dashboard</h1>
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'overview' && <Overview />}
      {tab === 'products' && <Products />}
      {tab === 'orders' && <OrdersAdmin />}
      {tab === 'messages' && <Messages />}
      {tab === 'users' && <UsersAdmin />}
    </div>
  );
}

function Overview() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then((d) => setS(d.stats)); }, []);
  if (!s) return <p className="muted">Loading figures…</p>;
  const max = Math.max(...s.last7Days.map((d) => d.revenue), 1);
  const cards = [['Revenue', inr(s.revenue)], ['Orders', s.orders], ['Customers', s.users], ['Products', s.products], ['Messages', s.messages]];
  return (
    <>
      <div className="stat-cards">{cards.map(([l, v]) => <div className="stat-card" key={l}><span>{l}</span><strong>{v}</strong></div>)}</div>
      <div className="two-col">
        <div className="panel"><h2>Revenue, last 7 days</h2>
          <div className="bars">{s.last7Days.map((d) => (
            <div className="bar" key={d.date} title={`${d.date}: ${inr(d.revenue)}`}><i style={{ height: `${(d.revenue / max) * 100}%` }} /><small>{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' })}</small></div>
          ))}</div>
        </div>
        <div className="panel"><h2>Orders by status</h2>
          {STATUSES.map((st) => <div className="status-row" key={st}><span>{st}</span><div><i style={{ width: `${((s.byStatus[st] || 0) / Math.max(s.orders, 1)) * 100}%` }} /></div><b>{s.byStatus[st] || 0}</b></div>)}
        </div>
      </div>
      <div className="panel"><h2>Running low on stock</h2>
        {s.lowStock.length === 0 ? <p className="muted">All parts are well stocked.</p> : s.lowStock.map((p) => <div className="row-item" key={p._id}><span className="mono">{p.partNumber}</span><span>{p.name}</span><strong className={p.stock === 0 ? 'danger' : ''}>{p.stock} left</strong></div>)}
      </div>
    </>
  );
}

function Products() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [editId, setEditId] = useState(null);
  const load = () => api('/products?limit=50&sort=name').then((d) => setList(d.products));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    // [VIVA: MULTER on React side] FormData sends text fields + image file as multipart/form-data.
    const fd = new FormData(); // multipart so multer can read the image
    Object.entries(form).forEach(([k, v]) => v !== '' && v != null && fd.append(k, v));
    if (file) fd.append('image', file);
    try {
      await api(editId ? `/products/${editId}` : '/products', { method: editId ? 'PUT' : 'POST', form: fd });
      toast(editId ? 'Product updated' : 'Product created');
      setForm(empty); setFile(null); setEditId(null); e.target.reset(); load();
    } catch (err) { toast(err.message, 'err'); }
  };
  const edit = (p) => { setEditId(p._id); setForm({ name: p.name, brand: p.brand, category: p.category, price: p.price, stock: p.stock, partNumber: p.partNumber, description: p.description }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const del = async (p) => { if (confirm(`Delete "${p.name}"?`)) { await api(`/products/${p._id}`, { method: 'DELETE' }); toast('Product deleted'); load(); } };

  return (
    <>
      <form className="panel admin-form" onSubmit={save}>
        <h2>{editId ? 'Edit product' : 'Add product'}</h2>
        <div className="grid3">
          <input required placeholder="Name" value={form.name} onChange={set('name')} />
          <input required placeholder="Brand" value={form.brand} onChange={set('brand')} />
          <select value={form.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input required type="number" min="0" placeholder="Price (₹)" value={form.price} onChange={set('price')} />
          <input required type="number" min="0" placeholder="Stock" value={form.stock} onChange={set('stock')} />
          <input required placeholder="Part number" value={form.partNumber} onChange={set('partNumber')} />
        </div>
        <textarea rows="2" placeholder="Description" value={form.description} onChange={set('description')} />
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files[0])} />
        <div className="actions"><button className="primary-btn">{editId ? 'Save changes' : 'Create product'}</button>
          {editId && <button type="button" className="secondary-btn" onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}</div>
      </form>
      <div className="panel table-wrap"><table className="tbl"><thead><tr><th /><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th /></tr></thead>
        <tbody>{list.map((p) => (
          <tr key={p._id}><td><img src={imgUrl(p.image)} onError={onImgError} alt="" className="thumb" /></td><td>{p.name}<br /><small className="mono">{p.partNumber}</small></td><td>{p.category}</td><td>{inr(p.price)}</td><td className={p.stock <= 5 ? 'danger' : ''}>{p.stock}</td>
            <td><button className="secondary-btn sm" onClick={() => edit(p)}>Edit</button> <button className="secondary-btn sm danger" onClick={() => del(p)}>Delete</button></td></tr>
        ))}</tbody></table></div>
    </>
  );
}

function OrdersAdmin() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const load = () => api('/orders').then((d) => setOrders(d.orders));
  useEffect(() => { load(); }, []);
  const change = async (id, status) => { try { await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } }); toast(`Marked ${status}`); load(); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div className="panel table-wrap"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>{orders.map((o) => (
        <tr key={o._id}><td className="mono">{o.orderId}<br /><small>{new Date(o.createdAt).toLocaleDateString('en-IN')}</small></td><td>{o.user?.name}<br /><small>{o.shipping.city} · {o.shipping.phone}</small></td>
          <td>{o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</td><td>{inr(o.total)}</td>
          <td><select value={o.status} onChange={(e) => change(o._id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td></tr>
      ))}</tbody></table>{orders.length === 0 && <p className="muted">No orders yet.</p>}</div>
  );
}

function Messages() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const load = () => api('/contact').then((d) => setList(d.messages));
  useEffect(() => { load(); }, []);
  const del = async (id) => { await api(`/contact/${id}`, { method: 'DELETE' }); toast('Message deleted'); load(); };
  return (
    <>{list.length === 0 && <p className="muted">No messages yet. Questions from the contact form will show up here.</p>}
      {list.map((m) => <div className="panel" key={m._id}><div className="panel-head"><strong>{m.subject}</strong><span className="muted">{new Date(m.createdAt).toLocaleString('en-IN')}</span></div>
        <p>{m.message}</p><p className="muted">{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a></p><button className="secondary-btn sm danger" onClick={() => del(m._id)}>Delete</button></div>)}</>
  );
}

function UsersAdmin() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api('/auth/users').then((d) => setUsers(d.users)); }, []);
  return <div className="panel table-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody></table></div>;
}
