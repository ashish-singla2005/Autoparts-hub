import { useEffect, useState } from 'react';

export function Preloader() {
  const [hide, setHide] = useState(false);
  useEffect(() => { const t = setTimeout(() => setHide(true), 600); return () => clearTimeout(t); }, []);
  return (
    <div className={`preloader ${hide ? 'hidden' : ''}`}>
      <svg viewBox="0 0 50 50" fill="none"><circle cx="25" cy="25" r="20" strokeWidth="3" /><path d="M25 5a20 20 0 0 1 20 20" strokeWidth="3" strokeLinecap="round" /></svg>
      <span className="preloader-text">Loading inventory…</span>
    </div>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => { const f = () => setShow(window.scrollY > 600); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f); }, []);
  return (
    <button className={`back-to-top ${show ? 'visible' : ''}`} aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </button>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="footer-content">
        <div><div className="logo">AutoParts Hub</div><p>Genuine automobile parts with real specs, honest stock levels and fast dispatch.</p></div>
        <div><h3>Shop</h3><a href="/#categories">Categories</a><a href="/#products">All parts</a><a href="/#about">About us</a><a href="/#contact">Contact</a></div>
        <div><h3>Account</h3><a href="/login">Log in</a><a href="/register">Register</a><a href="/orders">My orders</a></div>
        <div><h3>Contact</h3><p>Punjab, India</p><p>support@autopartshub.com</p></div>
      </div>
      <div className="footer-bottom"><p>© 2026 AutoParts Hub</p><p className="mono">MERN stack · University project</p></div>
    </footer>
  );
}
