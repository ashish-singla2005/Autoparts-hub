import { useState } from 'react';
import { api, imgUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  const run = async (fn, ok) => { try { await fn(); toast(ok); } catch (e) { toast(e.message, 'err'); } };
  // multer on the server expects multipart/form-data with the field name "avatar"
  const upload = (e) => run(async () => {
    const form = new FormData(); form.append('avatar', e.target.files[0]);
    const d = await api('/auth/avatar', { method: 'POST', form }); setUser(d.user);
  }, 'Photo updated');
  const saveName = (e) => { e.preventDefault(); run(async () => { const d = await api('/auth/profile', { method: 'PUT', body: { name } }); setUser(d.user); }, 'Name updated'); };
  const savePw = (e) => { e.preventDefault(); run(async () => { await api('/auth/password', { method: 'PUT', body: pw }); setPw({ currentPassword: '', newPassword: '' }); }, 'Password changed'); };

  return (
    <div className="page-pad narrow">
      <h1>My profile</h1>
      <div className="panel profile">
        {user.avatar ? <img className="avatar" src={imgUrl(user.avatar)} alt="Your profile" /> : <div className="avatar ph">{user.name[0]}</div>}
        <div><h2>{user.name}</h2><p className="muted">{user.email}</p><span className="pill delivered">{user.role}</span><br />
          <label className="secondary-btn file-btn">Upload photo<input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload} /></label>
          <p className="muted">JPG, PNG or WEBP, up to 2 MB.</p></div>
      </div>
      <form className="panel admin-form" onSubmit={saveName}><h2>Display name</h2><input required minLength="2" value={name} onChange={(e) => setName(e.target.value)} /><div className="actions"><button className="primary-btn">Save name</button></div></form>
      <form className="panel admin-form" onSubmit={savePw}><h2>Change password</h2>
        <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <input required type="password" placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <input required type="password" minLength="6" placeholder="New password (min 6)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        </div><div className="actions"><button className="primary-btn">Update password</button></div></form>
    </div>
  );
}
