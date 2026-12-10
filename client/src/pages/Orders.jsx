import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, imgUrl, onImgError, inr } from '../api';
import { useToast } from '../context/ToastContext';
import { Empty } from '../components/Bits';

const STEPS = ['Order Placed', 'Packed', 'Shipped', 'Delivered'];

function Tracker({ status }) {
  if (status === 'Cancelled') return <p className="pill cancelled">Cancelled</p>;
  const at = STEPS.indexOf(status);
  return <ol className="tracker">{STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}><i />{s}</li>)}</ol>;
}

export default function Orders() {
  const toast = useToast();
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/orders/mine').then((d) => setOrders(d.orders)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const cancel = async (o) => {
    if (!confirm(`Cancel order ${o.orderId}?`)) return;
    try { await api(`/orders/${o._id}/cancel`, { method: 'PATCH' }); toast('Order cancelled'); load(); } catch (e) { toast(e.message, 'err'); }
  };
  if (err) return <p className="page-msg error">{err}</p>;
  if (!orders) return <p className="page-msg">Loading your orders…</p>;
  return (
    <div className="page-pad narrow">
      <h1>My orders</h1>
      {orders.length === 0 && <Empty title="No orders yet" hint="Your orders and their delivery progress will appear here."><Link to="/" className="primary-btn">Shop parts</Link></Empty>}
      {orders.map((o) => (
        <div className="panel" key={o._id}>
          <div className="panel-head"><strong className="mono">{o.orderId}</strong><span className="muted">{new Date(o.createdAt).toLocaleString('en-IN')}</span></div>
          <Tracker status={o.status} />
          {o.items.map((i) => <div className="row-item" key={i.product}><img src={imgUrl(i.image)} onError={onImgError} alt="" /><span>{i.name} × {i.quantity}</span><span>{inr(i.price * i.quantity)}</span></div>)}
          <div className="row-item total"><span>{o.paymentMethod} · {o.shipping.city}</span><strong>{inr(o.total)}</strong></div>
          {o.status === 'Order Placed' && <button className="secondary-btn sm danger" onClick={() => cancel(o)}>Cancel order</button>}
        </div>
      ))}
    </div>
  );
}
