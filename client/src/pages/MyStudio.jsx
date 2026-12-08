import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import ArtCard from '../components/ArtCard.jsx';
import { SkeletonGrid, ErrorBox, Empty, Spinner } from '../components/ui.jsx';

const TABS = [['works', 'My artwork'], ['history', 'Generation history'], ['likes', 'Liked'], ['edit', 'Edit profile']];

function Works() {
  const s = useAsync(() => api('/users/me/artworks'), []);
  if (s.loading) return <SkeletonGrid count={3} />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return s.data.items.length === 0 ? <Empty title="No artwork yet">Create one in the Studio or upload your own.</Empty>
    : <div className="grid">{s.data.items.map((a) => <ArtCard key={a.id} art={a} />)}</div>;
}

function History() {
  const s = useAsync(() => api('/generations', { query: { limit: 50 } }), []);
  if (s.loading) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return s.data.items.length === 0 ? <Empty title="No generations yet">Your private history appears here.</Empty> : (
    <ul className="history">{s.data.items.map((g) => (
      <li key={g.id} className="card row">
        {g.assetUrl ? <img src={g.assetUrl} alt={g.prompt} loading="lazy" /> : <div className="thumb failed small">Failed</div>}
        <div><p>{g.prompt}</p><p className="muted small">{g.style} · {g.aspectRatio} · {g.status}{g.errorCode ? ` (${g.errorCode})` : ''} · {new Date(g.createdAt).toLocaleString()}</p></div>
      </li>))}</ul>
  );
}

function Likes() {
  const s = useAsync(() => api('/users/me/likes'), []);
  if (s.loading) return <SkeletonGrid count={3} />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return s.data.items.length === 0 ? <Empty title="Nothing liked yet">Like artwork in the gallery to collect it here.</Empty>
    : <div className="grid">{s.data.items.map((a) => <ArtCard key={a.id} art={a} />)}</div>;
}

function EditProfile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio || '');
  const [avatar, setAvatar] = useState(null);
  const [msg, setMsg] = useState(null);
  const [password, setPassword] = useState('');

  async function save(e) {
    e.preventDefault();
    const body = new FormData();
    body.append('name', name); body.append('bio', bio);
    if (avatar) body.append('avatar', avatar);
    try { const d = await api('/users/me', { method: 'PATCH', body }); setUser(d.user); setMsg({ ok: true, text: 'Profile saved.' }); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
  }
  async function deleteAccount(e) {
    e.preventDefault();
    if (!window.confirm('Delete your account and all your artwork? This cannot be undone.')) return;
    try { await api('/users/me', { method: 'DELETE', body: { password } }); await logout(); navigate('/'); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
  }
  return (
    <>
      <form className="card form narrow" onSubmit={save}>
        {msg && <div className={msg.ok ? 'notice info' : 'notice error'} role="status">{msg.text}</div>}
        <div className="field"><label htmlFor="p-name">Display name</label><input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={50} /></div>
        <div className="field"><label htmlFor="p-bio">Bio</label><textarea id="p-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} /></div>
        <div className="field"><label htmlFor="p-avatar">Avatar</label><input id="p-avatar" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setAvatar(e.target.files[0] || null)} /></div>
        <p className="muted small">Your name, bio, avatar and published artwork are public. Your email and generation history are not.</p>
        <button className="btn">Save profile</button>
      </form>
      <form className="card form narrow danger" onSubmit={deleteAccount}>
        <h3>Delete account</h3>
        <p className="muted small">Removes your profile, artwork, comments, likes and stored images.</p>
        <div className="field"><label htmlFor="del-pass">Confirm password</label><input id="del-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <button className="btn danger-btn">Delete my account</button>
      </form>
    </>
  );
}

export default function MyStudio() {
  const { user } = useAuth();
  const [tab, setTab] = useState('works');
  return (
    <>
      <div className="profile-head">
        {user.avatarUrl && <img className="avatar" src={user.avatarUrl} alt="" />}
        <div><h1>{user.name}</h1><p className="muted">{user.bio || 'Add a short bio in Edit profile.'}</p></div>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <div role="tabpanel">
        {tab === 'works' && <Works />}{tab === 'history' && <History />}{tab === 'likes' && <Likes />}{tab === 'edit' && <EditProfile />}
      </div>
    </>
  );
}
