import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import CartSidebar from './components/CartSidebar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import { Preloader, BackToTop } from './components/Chrome';
import { useEffect } from 'react';

// Route guard: redirects to /login if not signed in, to / if role is not allowed.
// [VIVA: AUTHORIZATION on React side] Route guard: not logged in -> /login, wrong role -> home.
function Protected({ children, role }) {
  const { user, loading, loggedOut } = useAuth();
  const loc = useLocation();
  if (loading) return <p className="page-msg">Loading…</p>;
  if (!user) return loggedOut ? <Navigate to="/" replace /> : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { pathname } = useLocation();
  const bare = ['/login', '/register'].includes(pathname);
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <Preloader />
      {!bare && <Navbar />}
      {!bare && <CartSidebar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="/orders" element={<Protected><Orders /></Protected>} />
        <Route path="/wishlist" element={<Protected><Wishlist /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/admin" element={<Protected role="admin"><Admin /></Protected>} />
        <Route path="*" element={<p className="page-msg">Page not found. <a href="/">Back to the shop</a></p>} />
      </Routes>
      {!bare && <BackToTop />}
    </>
  );
}
