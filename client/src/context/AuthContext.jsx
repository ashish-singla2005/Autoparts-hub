import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// [VIVA: REACT] Context API keeps the logged-in user available to every component.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  // Restore session from the stored JWT on page load
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, body) => {
    const d = await api(path, { method: 'POST', body });
    localStorage.setItem('token', d.token);
    setUser(d.user);
    setLoggedOut(false);
    return d.user;
  };
  const login = (email, password) => authenticate('/auth/login', { email, password });
  const register = (name, email, password) => authenticate('/auth/register', { name, email, password });
  const logout = () => { localStorage.removeItem('token'); setLoggedOut(true); setUser(null); };

  const toggleWishlist = async (productId) => {
    const d = await api(`/auth/wishlist/${productId}`, { method: 'POST' });
    setUser((u) => ({ ...u, wishlist: d.wishlist }));
  };

  return <AuthContext.Provider value={{ user, setUser, loading, loggedOut, login, register, logout, toggleWishlist }}>{children}</AuthContext.Provider>;
}
