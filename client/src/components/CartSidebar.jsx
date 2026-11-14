import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { imgUrl, onImgError, inr } from '../api';

export default function CartSidebar() {
  const { items, setQty, remove, total, open, setOpen } = useCart();
  const { user } = useAuth();
  const nav = useNavigate();
  const go = () => { setOpen(false); nav(user ? '/checkout' : '/login', { state: { from: '/checkout' } }); };
  return (
    <>
      <div className={`cart-overlay ${open ? 'active' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`cart-sidebar ${open ? 'active' : ''}`} aria-hidden={!open}>
        <div className="cart-header"><h2>Your cart</h2><button onClick={() => setOpen(false)} aria-label="Close cart">✕</button></div>
        <div className="cart-items">
          {items.length === 0 && <p className="empty-cart">Your cart is empty. Add a part to get started.</p>}
          {items.map((i) => (
            <div className="cart-item" key={i._id}>
              <img src={imgUrl(i.image)} onError={onImgError} alt={i.name} />
              <div className="cart-item-info">
                <h4>{i.name}</h4>
                <p className="cart-item-price">{inr(i.price)}</p>
                <div className="quantity-controls">
                  <button onClick={() => setQty(i._id, i.quantity - 1)} aria-label="Decrease">−</button>
                  <span>{i.quantity}</span>
                  <button onClick={() => setQty(i._id, i.quantity + 1)} aria-label="Increase">+</button>
                  <button className="delete-item" onClick={() => remove(i._id)}>Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="cart-footer">
          <div className="cart-total"><span>Total</span><strong>{inr(total)}</strong></div>
          <button className="checkout-btn" disabled={!items.length} onClick={go}>Go to checkout</button>
        </div>
      </aside>
    </>
  );
}
