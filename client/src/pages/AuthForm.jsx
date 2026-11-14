import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ICONS, Svg } from '../components/Bits';

export default function AuthForm({ mode }) {
  const isReg = mode === 'register';
  const { login, register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/';
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (isReg && f.password !== f.confirm) return setErr('Passwords do not match.');
    setBusy(true);
    try {
      const u = isReg ? await register(f.name, f.email, f.password) : await login(f.email, f.password);
      toast(`Welcome, ${u.name.split(' ')[0]}`);
      nav(u.role === 'admin' && from === '/' ? '/admin' : from, { replace: true });
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-page"><div className="auth-split">
      <aside className="auth-aside">
        <Svg html={ICONS.logo} className="aside-logo" />
        <h2>{isReg ? 'Your garage, in one account.' : 'Welcome back to the garage.'}</h2>
        <p>Track orders, save parts to your wishlist and review what you've fitted.</p>
      </aside>
      <div className="auth-card">
        <Link to="/" className="auth-logo">AutoParts Hub</Link>
        <h1>{isReg ? 'Create account' : 'Log in'}</h1>
        <p className="auth-subtitle">{isReg ? 'It takes less than a minute.' : 'Enter your details to continue.'}</p>
        <form onSubmit={submit}>
          {isReg && <div className="form-group"><label htmlFor="n">Full name</label><input id="n" required value={f.name} onChange={set('name')} placeholder="Your full name" /></div>}
          <div className="form-group"><label htmlFor="e">Email</label><input id="e" type="email" required value={f.email} onChange={set('email')} placeholder="you@example.com" /></div>
          <div className="form-group"><label htmlFor="p">Password</label><input id="p" type="password" required minLength={isReg ? 6 : 1} value={f.password} onChange={set('password')} placeholder={isReg ? 'At least 6 characters' : 'Your password'} /></div>
          {isReg && <div className="form-group"><label htmlFor="c">Confirm password</label><input id="c" type="password" required value={f.confirm} onChange={set('confirm')} placeholder="Repeat password" /></div>}
          <button className="auth-button" disabled={busy}>{busy ? 'Please wait…' : isReg ? 'Create account' : 'Log in'}</button>
        </form>
        {err && <p className="auth-message" role="alert" style={{ color: 'var(--danger)' }}>{err}</p>}
        <p className="auth-switch">{isReg ? <>Already registered? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}</p>
      </div>
    </div></div>
  );
}
