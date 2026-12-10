import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../hooks';
import { imgUrl } from '../api';
import { ICONS, Svg } from './Bits';

const heart = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"></path></svg>';
const bag = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count, setOpen } = useCart();
  const [light, toggleTheme] = useTheme();
  const [menu, setMenu] = useState(false);
  const nav = useNavigate();
  const close = () => setMenu(false);
  const links = (
    <>
      <NavLink to="/" end onClick={close}>Shop</NavLink>
      {user && <NavLink to="/orders" onClick={close}>My orders</NavLink>}
      {user?.role === 'admin' && <NavLink to="/admin" onClick={close}>Dashboard</NavLink>}
    </>
  );
  return (
    <>
      <header className="navbar">
        <Link to="/" className="logo"><Svg html={ICONS.logo} /><div>AutoParts Hub<span className="logo-sub">Genuine · Certified · Tested</span></div></Link>
        <nav>{links}</nav>
        <div className="nav-actions">
          {user ? (
            <div className="user-section">
              <Link to="/profile" className="nav-user">{user.avatar && <img className="nav-avatar" src={imgUrl(user.avatar)} alt="" />}{user.name.split(' ')[0]}</Link>
              <a href="#logout" onClick={(e) => { e.preventDefault(); nav('/'); logout(); }}>Log out</a>
            </div>
          ) : (
            <div className="user-section"><Link to="/login">Log in</Link><Link to="/register">Register</Link></div>
          )}
          <button className="theme-toggle" onClick={toggleTheme} aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'}><span className="knob" /></button>
          {user && <Link to="/wishlist" className="icon-btn" aria-label="Wishlist"><Svg html={heart} /><span className="badge-count">{user.wishlist?.length || 0}</span></Link>}
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open cart"><Svg html={bag} />Cart <span>{count}</span></button>
          <button className={`menu-toggle ${menu ? 'active' : ''}`} onClick={() => setMenu(!menu)} aria-label="Menu"><span /><span /><span /></button>
        </div>
      </header>
      <nav className={`mobile-nav ${menu ? 'active' : ''}`}>{links}{!user && <><Link to="/login" onClick={close}>Log in</Link><Link to="/register" onClick={close}>Register</Link></>}{user && <Link to="/profile" onClick={close}>Profile</Link>}</nav>
    </>
  );
}
