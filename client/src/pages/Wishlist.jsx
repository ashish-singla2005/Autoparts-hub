import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { Empty } from '../components/Bits';

export default function Wishlist() {
  const { user } = useAuth();
  const [all, setAll] = useState([]);
  const [sel, setSel] = useState(null);
  useEffect(() => { api('/products?limit=50').then((d) => setAll(d.products)); }, []);
  const mine = all.filter((p) => user.wishlist.includes(p._id));
  return (
    <div className="page-pad">
      <h1>Your wishlist</h1>
      {mine.length === 0 && <Empty title="Nothing saved yet" hint="Tap the heart on any part to keep it here."><Link to="/" className="primary-btn">Browse parts</Link></Empty>}
      <div className="product-container">{mine.map((p) => <ProductCard key={p._id} p={p} onOpen={setSel} />)}</div>
      <ProductModal p={sel} onClose={() => setSel(null)} />
    </div>
  );
}
