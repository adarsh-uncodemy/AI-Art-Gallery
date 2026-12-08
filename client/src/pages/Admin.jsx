import { useState } from 'react';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { ErrorBox, Spinner, Empty } from '../components/ui.jsx';

function Overview() {
  const s = useAsync(() => api('/admin/overview'), []);
  if (s.loading) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  const m = s.data.metrics;
  const cards = [['Students', m.users], ['Public artworks', m.publicArtworks], ['Generations', m.generations], ['Open reports', m.openReports]];
  const max = Math.max(1, ...cards.map((c) => c[1]));
  return (
    <>
      <div className="cards">{cards.map(([label, n]) => <div className="card stat" key={label}><strong>{n}</strong><span className="muted">{label}</span></div>)}</div>
      <div className="card bars" aria-label="Summary chart">{cards.map(([label, n]) => (
        <div key={label} className="bar-row"><span>{label}</span><div className="bar"><i style={{ width: `${(n / max) * 100}%` }} /></div><span>{n}</span></div>))}</div>
      <h3>Recent moderation actions (audit trail)</h3>
      {s.data.recentActions.length === 0 ? <p className="muted">No actions yet.</p> : (
        <ul>{s.data.recentActions.map((a) => <li key={a.id}>{a.admin} · {a.action} {a.targetType}{a.reason ? ` (${a.reason})` : ''} · {new Date(a.createdAt).toLocaleString()}</li>)}</ul>)}
    </>
  );
}

function Reports() {
  const [status, setStatus] = useState('open');
  const s = useAsync(() => api('/admin/reports', { query: { status, limit: 30 } }), [status]);
  const [msg, setMsg] = useState('');
  async function resolve(id, action) {
    const reason = action === 'dismiss' ? '' : window.prompt('Reason for this action (shown in the audit trail):') || '';
    try { const d = await api(`/admin/reports/${id}`, { method: 'PATCH', body: { action, reason } }); setMsg(d ? 'Done.' : ''); s.reload(); }
    catch (err) { setMsg(err.message); }
  }
  return (
    <>
      <div className="row"><label htmlFor="rs">Show</label>
        <select id="rs" value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open</option><option value="actioned">Actioned</option><option value="dismissed">Dismissed</option></select></div>
      {msg && <p role="status" className="muted">{msg}</p>}
      {s.loading ? <Spinner /> : s.error ? <ErrorBox error={s.error} onRetry={s.reload} /> :
        s.data.items.length === 0 ? <Empty title="Queue is clear">No {status} reports.</Empty> : (
          <div className="tbl"><table>
            <thead><tr><th>Artwork</th><th>Reason</th><th>Reporter</th><th>Details</th><th>Actions</th></tr></thead>
            <tbody>{s.data.items.map((r) => (
              <tr key={r.id}>
                <td>{r.artwork ? <a href={`/artwork/${r.artwork.id}`}>{r.artwork.title}</a> : 'Removed'} {r.artwork && <span className="muted small">({r.artwork.status})</span>}</td>
                <td>{r.reason}</td><td>{r.reporter}</td><td>{r.details || '-'}</td>
                <td>{r.status === 'open' ? (
                  <div className="row">
                    <button className="btn small" onClick={() => resolve(r.id, 'hide')}>Hide</button>
                    <button className="btn small danger-btn" onClick={() => resolve(r.id, 'remove')}>Remove</button>
                    <button className="btn small ghost" onClick={() => resolve(r.id, 'dismiss')}>Dismiss</button>
                  </div>) : r.status}</td>
              </tr>))}</tbody></table></div>)}
    </>
  );
}

function Users() {
  const s = useAsync(() => api('/admin/users', { query: { limit: 50 } }), []);
  async function toggle(u) {
    await api(`/admin/users/${u.id}/status`, { method: 'PATCH', body: { status: u.status === 'active' ? 'suspended' : 'active' } });
    s.reload();
  }
  if (s.loading) return <Spinner />;
  if (s.error) return <ErrorBox error={s.error} onRetry={s.reload} />;
  return (
    <div className="tbl"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{s.data.items.map((u) => (
        <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.status}</td>
          <td>{u.role === 'admin' ? '-' : <button className="btn small ghost" onClick={() => toggle(u)}>{u.status === 'active' ? 'Suspend' : 'Restore'}</button>}</td></tr>))}</tbody></table></div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const tabs = [['overview', 'Overview'], ['reports', 'Moderation queue'], ['users', 'Users']];
  return (
    <>
      <h1>Admin dashboard</h1>
      <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'overview' && <Overview />}{tab === 'reports' && <Reports />}{tab === 'users' && <Users />}
    </>
  );
}
