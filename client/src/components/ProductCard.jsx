import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { imgUrl, onImgError, inr } from '../api';
import { Stars } from './Bits';

const HEART = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" /></svg>;

export default function ProductCard({ p, onOpen }) {
  const { user, toggleWishlist } = useAuth();
  const { add, setOpen } = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const wished = user?.wishlist?.includes(p._id);
  const out = p.stock === 0;
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  return (
    <div className="product-card" onClick={() => onOpen(p)}>
      <div className="product-image">
        <img src={imgUrl(p.image)} onError={onImgError} alt={p.name} loading="lazy" />
        <span className="part-no mono">{p.partNumber}</span>
        <span className={`stock-flag ${p.stock <= 5 ? 'low' : ''}`}>{out ? 'Out of stock' : p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}</span>
        <button className={`wishlist-toggle ${wished ? 'active' : ''}`} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={stop(async () => { if (!user) return nav('/login'); await toggleWishlist(p._id); toast(wished ? 'Removed from wishlist' : 'Saved to wishlist'); })}>{HEART}</button>
      </div>
      <div className="product-info">
        <span className="product-category">{p.category}</span>
        <h3>{p.name}</h3>
        <div className="rating-line"><Stars value={p.ratingAvg} size={14} /><small>{p.ratingCount ? `${p.ratingAvg} (${p.ratingCount})` : 'No reviews yet'}</small></div>
        <p className="product-description">{p.description}</p>
        <div className="product-bottom">
          <span className="product-price">{inr(p.price)}<small>{p.brand}</small></span>
          <button className="add-cart" disabled={out} onClick={stop(() => { add(p); toast('Added to cart'); setOpen(true); })}>{out ? 'Sold out' : 'Add'}</button>
        </div>
      </div>
    </div>
  );
}
