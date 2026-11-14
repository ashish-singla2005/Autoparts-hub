import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, imgUrl, onImgError, inr } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Stars } from './Bits';

function Reviews({ productId, onChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const load = () => api(`/products/${productId}/reviews`).then((d) => setList(d.reviews));
  useEffect(() => { load(); }, [productId]);

  const submit = async (e) => {
    e.preventDefault();
    try { await api(`/products/${productId}/reviews`, { method: 'POST', body: { rating, comment } }); setComment(''); toast('Review saved'); load(); onChange(); }
    catch (err) { toast(err.message, 'err'); }
  };
  const remove = async (id) => { await api(`/reviews/${id}`, { method: 'DELETE' }); toast('Review deleted'); load(); onChange(); };

  return (
    <div className="reviews">
      <h3>Customer reviews</h3>
      {user ? (
        <form onSubmit={submit} className="review-form">
          <Stars value={rating} size={22} onPick={setRating} />
          <textarea rows="2" maxLength="500" placeholder="How did this part work for you? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="secondary-btn" type="submit">Post review</button>
        </form>
      ) : <p className="muted"><Link to="/login">Log in</Link> to rate this part.</p>}
      {list.length === 0 && <p className="muted">No reviews yet. Be the first to rate this part.</p>}
      {list.map((r) => (
        <div className="review" key={r._id}>
          <div><strong>{r.user?.name || 'Customer'}</strong> <Stars value={r.rating} size={13} /></div>
          {r.comment && <p>{r.comment}</p>}
          {(user?.role === 'admin' || user?.id === r.user?._id) && <button className="link-btn" onClick={() => remove(r._id)}>Delete</button>}
        </div>
      ))}
    </div>
  );
}

export default function ProductModal({ p, onClose, onChanged }) {
  const { add, setOpen } = useCart();
  const toast = useToast();
  const [fresh, setFresh] = useState(p);
  useEffect(() => setFresh(p), [p]);
  useEffect(() => {
    if (!p) return;
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [p, onClose]);
  if (!fresh) return null;
  const refresh = () => api(`/products/${fresh._id}`).then((d) => { setFresh(d.product); onChanged?.(); });
  const specs = [['Material', fresh.material], ['Compatibility', fresh.compatibility], ['Warranty', fresh.warranty], ['Weight', fresh.weight], ['Availability', fresh.stock === 0 ? 'Out of stock' : `${fresh.stock} in stock`]];
  return (
    <div className="product-modal active" onClick={onClose} role="dialog" aria-modal="true">
      <div className="product-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="close-product-modal" onClick={onClose} aria-label="Close">✕</button>
        <div className="product-detail">
          <div className="product-detail-image bracket always-on"><img src={imgUrl(fresh.image)} onError={onImgError} alt={fresh.name} /></div>
          <div>
            <span className="product-detail-category">{fresh.category} · {fresh.partNumber}</span>
            <h2>{fresh.name}</h2>
            <p className="product-detail-brand">Brand: <strong>{fresh.brand}</strong> <Stars value={fresh.ratingAvg} size={14} /> <small>{fresh.ratingCount ? `${fresh.ratingAvg} from ${fresh.ratingCount} review${fresh.ratingCount > 1 ? 's' : ''}` : ''}</small></p>
            <p className="product-detail-description">{fresh.description}</p>
            <div className="spec-table">{specs.filter(([, v]) => v).map(([k, v]) => <div className="spec-row" key={k}><span>{k}</span><span>{v}</span></div>)}</div>
            <div className="product-detail-price">{inr(fresh.price)}<small>Inclusive of all taxes</small></div>
            <button className="product-detail-button" disabled={fresh.stock === 0} onClick={() => { add(fresh); toast('Added to cart'); onClose(); setOpen(true); }}>{fresh.stock === 0 ? 'Out of stock' : 'Add to cart'}</button>
          </div>
        </div>
        <Reviews productId={fresh._id} onChange={refresh} />
      </div>
    </div>
  );
}
