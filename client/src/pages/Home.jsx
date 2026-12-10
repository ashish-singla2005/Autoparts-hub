import { useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { Footer } from '../components/Chrome';
import { Empty, ICONS, Stat, Svg } from '../components/Bits';

const CATS = [
  ['Engine', 'Engine parts', 'Filters, plugs, oils and more'],
  ['Brakes', 'Brake system', 'Pads, discs and calipers'],
  ['Electrical', 'Electrical', 'Batteries, lights and wiring'],
  ['Suspension', 'Suspension', 'Struts, shocks and mounts'],
  ['Tyres', 'Tyres & wheels', 'Radials, alloys and rims'],
  ['Accessories', 'Accessories', 'Interior and exterior gear'],
];
// the hero diagram's icons come in this order (matches the original design)
const HERO_ORDER = ['Engine', 'Electrical', 'Brakes', 'Suspension', 'Tyres', 'Accessories'];
const TRUST = [['Genuine parts', 'OEM and certified aftermarket'], ['Fast dispatch', 'Ships within 24–48 hours'], ['Secure checkout', 'Protected account and orders'], ['7-day returns', 'Simple exchange process']];
const ABOUT = [['Quality-checked sourcing', 'Every part is inspected against OEM tolerance before listing.'], ['Fitment-first search', 'Filter by category and compare specs before you buy.'], ['Real support', 'Reach the team directly for fitment or warranty questions.']];

function Skeletons() { return Array.from({ length: 6 }, (_, i) => <div key={i} className="product-card skeleton"><div className="product-image" /><div className="product-info"><i /><i /><i className="short" /></div></div>); }

function Contact() {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const d = await api('/contact', { method: 'POST', body: f }); toast(d.message); setF({ name: '', email: '', subject: '', message: '' }); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <section id="contact" className="section contact-section">
      <div className="section-heading" data-reveal><h2>Ask us about a part</h2><p>Not sure it fits your car? Send the part number and your model.</p></div>
      <form className="contact-form" onSubmit={send} data-reveal>
        <div className="form-row"><input required placeholder="Your name" value={f.name} onChange={set('name')} /><input required type="email" placeholder="Your email" value={f.email} onChange={set('email')} /></div>
        <input required placeholder="Subject" value={f.subject} onChange={set('subject')} />
        <textarea required rows="5" minLength="5" placeholder="Your message" value={f.message} onChange={set('message')} />
        <button className="primary-btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>
    </section>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState(null);
  const [state, setState] = useState('loading');
  const [tick, setTick] = useState(0);

  // The server does the searching, filtering, sorting and paging (debounced while typing).
  useEffect(() => {
    setState('loading');
    const t = setTimeout(() => {
      const q = new URLSearchParams({ page, limit: 9 });
      if (search) q.set('search', search);
      if (category) q.set('category', category);
      if (sort) q.set('sort', sort);
      api(`/products?${q}`).then((d) => { setProducts(d.products); setPages(d.pages); setTotal(d.total); setState('ok'); }).catch(() => setState('error'));
    }, 250);
    return () => clearTimeout(t);
  }, [search, category, sort, page, tick]);
  useReveal(state);

  const pick = (c) => { setCategory(c); setPage(1); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); };
  const reset = () => { setSearch(''); setCategory(''); setSort(''); setPage(1); };

  return (
    <main>
      <section id="home" className="hero">
        <div className="grid-bg" /><div className="scan-line" />
        <div className="hero-inner">
          <div className="hero-content">
            <p className="eyebrow">Your trusted automobile partner</p>
            <h1>Precision parts.<span>Built to perform.</span></h1>
            <p>Find the right part by system, check the real spec sheet, and see honest stock levels before you order.</p>
            <div className="hero-buttons"><a href="#products" className="primary-btn">Shop parts</a><a href="#categories" className="secondary-btn">Browse by system</a></div>
            <div className="hero-stats"><Stat to={580} suffix="+" label="Parts listed" /><Stat to={12400} suffix="+" label="Orders fulfilled" /><Stat to={98} suffix="%" label="Fitment accuracy" /></div>
          </div>
          <div className="hero-diagram" role="group" aria-label="Pick a car system">
            <div className="center-ring" />
            {HERO_ORDER.map((c, i) => (
              <button key={c} className={`part-node n${i + 1}`} data-label={c.toUpperCase()} onClick={() => pick(c)} aria-label={`Shop ${c}`}><Svg html={ICONS.hero[i]} /></button>
            ))}
          </div>
        </div>
      </section>

      <div className="trust-strip">{TRUST.map(([h, p], i) => <div className="trust-item" key={h}><Svg html={ICONS.trust[i]} /><div><h4>{h}</h4><p>{p}</p></div></div>)}</div>

      <section id="categories" className="section">
        <div className="section-heading" data-reveal><h2>Find the right part, fast</h2><p>Six systems, fully stocked. Browse by what your vehicle needs.</p></div>
        <div className="category-container" data-reveal-group>
          {CATS.map(([c, h, p], i) => (
            <div key={c} className={`category-card ${category === c ? 'selected' : ''}`} data-reveal style={{ '--i': i }} onClick={() => pick(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && pick(c)}>
              <div className="category-icon"><Svg html={ICONS.cats[i]} /></div><h3>{h}</h3><p>{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="products" className="section products-section">
        <div className="section-heading" data-reveal><h2>Popular automobile parts</h2><p>Every listing has a full spec sheet: material, warranty and fitment.</p></div>
        <div className="product-controls" data-reveal>
          <div className="search-box"><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search parts, e.g. brake pads" aria-label="Search parts" /></div>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Category"><option value="">All categories</option>{CATS.map(([c, h]) => <option key={c} value={c}>{h}</option>)}</select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="">Newest first</option><option value="price">Price: low to high</option><option value="-price">Price: high to low</option><option value="name">Name A–Z</option></select>
          <button className="secondary-btn" onClick={reset}>Clear</button>
        </div>
        {state === 'ok' && <p className="result-count">{total} part{total !== 1 && 's'} found{category && ` in ${category}`}</p>}
        {state === 'error' && <Empty title="Can't reach the server" hint="Start the backend (npm run dev in the server folder), then try again."><button className="secondary-btn" onClick={() => setTick(tick + 1)}>Try again</button></Empty>}
        {state === 'ok' && products.length === 0 && <Empty title="No parts match your search" hint="Try a shorter keyword or clear the filters."><button className="secondary-btn" onClick={reset}>Clear filters</button></Empty>}
        <div className="product-container">{state === 'loading' ? <Skeletons /> : products.map((p) => <ProductCard key={p._id} p={p} onOpen={setSelected} />)}</div>
        {pages > 1 && (
          <div className="pager">
            <button className="secondary-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="secondary-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>

      <section id="about" className="about-section section">
        <div className="about-grid">
          <div className="about-content" data-reveal>
            <p className="eyebrow">About AutoParts Hub</p><h2>Everything your car needs, verified</h2>
            <p className="lead">We sell parts for people who want to know exactly what they're installing: real specs, real fitment data, no filler.</p>
            <div className="feature-list">{ABOUT.map(([h, p], i) => <div className="feature-row" key={h}><div className="f-icon"><Svg html={ICONS.about[i]} /></div><div><h4>{h}</h4><p>{p}</p></div></div>)}</div>
          </div>
          <div className="about-stats" data-reveal-group>
            {[['580+', 'Products'], ['12.4K', 'Customers'], ['24/7', 'Support'], ['98%', 'Fitment accuracy']].map(([a, b], i) => <div className="about-stat" key={b} data-reveal style={{ '--i': i }}><strong>{a}</strong><span>{b}</span></div>)}
          </div>
        </div>
      </section>

      <Contact />
      <Footer />
      <ProductModal p={selected} onClose={() => setSelected(null)} onChanged={() => setTick((t) => t + 1)} />
    </main>
  );
}
