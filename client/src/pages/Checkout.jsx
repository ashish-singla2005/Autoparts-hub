import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, imgUrl, onImgError, inr } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Empty } from '../components/Bits';

export default function Checkout() {
  const { user } = useAuth();
  const { items, total, clear } = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ name: user.name, email: user.email, phone: '', address: '', city: '', pincode: '' });
  const [payment, setPayment] = useState('COD');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const d = await api('/orders', { method: 'POST', body: { items: items.map((i) => ({ product: i._id, quantity: i.quantity })), shipping: f, paymentMethod: payment } });
      clear(); toast(`Order ${d.order.orderId} placed`); nav('/orders');
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };

  if (!items.length) return <div className="page-pad narrow"><Empty title="Your cart is empty" hint="Add a few parts and come back to check out."><Link to="/" className="primary-btn">Browse parts</Link></Empty></div>;
  return (
    <div className="checkout-container page-pad">
      <div className="checkout-header"><h1>Checkout</h1><p>Enter where we should deliver your parts.</p></div>
      <div className="checkout-grid">
        <div className="checkout-card">
          <h2>Delivery details</h2>
          <form onSubmit={submit}>
            <div className="form-group"><label>Full name</label><input required value={f.name} onChange={set('name')} /></div>
            <div className="form-group"><label>Email</label><input type="email" required value={f.email} onChange={set('email')} /></div>
            <div className="form-group"><label>Mobile number</label><input required inputMode="numeric" maxLength="10" value={f.phone} onChange={set('phone')} placeholder="10-digit number" /></div>
            <div className="form-group"><label>Address</label><textarea rows="3" required value={f.address} onChange={set('address')} placeholder="House no., street, area" /></div>
            <div className="form-row">
              <div className="form-group"><label>City</label><input required value={f.city} onChange={set('city')} /></div>
              <div className="form-group"><label>Pincode</label><input required inputMode="numeric" maxLength="6" value={f.pincode} onChange={set('pincode')} placeholder="6 digits" /></div>
            </div>
            <h2 className="payment-title">Payment method</h2>
            <div className="payment-options">
              {[['COD', 'Cash on delivery'], ['UPI', 'UPI'], ['Card', 'Credit / debit card']].map(([v, l]) => <label className="payment-option" key={v}><input type="radio" name="pay" checked={payment === v} onChange={() => setPayment(v)} /><span>{l}</span></label>)}
            </div>
            <button className="auth-button" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${inr(total)}`}</button>
          </form>
          {err && <p className="auth-message" role="alert" style={{ color: 'var(--danger)' }}>{err}</p>}
        </div>
        <div className="checkout-card order-summary-card">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div className="checkout-item" key={i._id}>
              <div className="checkout-item-image"><img src={imgUrl(i.image)} onError={onImgError} alt={i.name} /></div>
              <div className="checkout-item-info"><h3>{i.name}</h3><p>Quantity: {i.quantity}</p><strong>{inr(i.price * i.quantity)}</strong></div>
            </div>
          ))}
          <div className="checkout-total"><span>Total</span><strong>{inr(total)}</strong></div>
          <p className="muted">Prices are confirmed by the server when you place the order.</p>
        </div>
      </div>
    </div>
  );
}
