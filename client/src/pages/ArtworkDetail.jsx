import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorBox, Spinner } from '../components/ui.jsx';
import { REPORT_REASONS, formatDate } from '../utils/constants.js';

function Comments({ id, user }) {
  const list = useAsync(() => api(`/artworks/${id}/comments`), [id]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  async function post(e) {
    e.preventDefault();
    setError('');
    try { await api(`/artworks/${id}/comments`, { method: 'POST', body: { text } }); setText(''); list.reload(); }
    catch (err) { setError(err.message); }
  }
  return (
    <section className="block">
      <h2>Comments</h2>
      {user ? (
        <form className="form" onSubmit={post}>
          <div className="field"><label htmlFor="comment">Add a comment</label><textarea id="comment" rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} required /></div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <button className="btn small">Post comment</button>
        </form>
      ) : <p className="muted"><Link to="/login">Log in</Link> to comment.</p>}
      {list.loading ? <Spinner /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> :
        list.data.items.length === 0 ? <p className="muted">No comments yet.</p> :
        <ul className="comments">{list.data.items.map((c) => (
          <li key={c.id}><strong>{c.user?.name || 'Former student'}</strong> <span className="muted small">{formatDate(c.createdAt)}</span><p>{c.text}</p></li>
        ))}</ul>}
    </section>
  );
}

function ReportBox({ id }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('inappropriate');
  const [details, setDetails] = useState('');
  const [msg, setMsg] = useState(null);
  async function send(e) {
    e.preventDefault();
    try { const d = await api(`/artworks/${id}/report`, { method: 'POST', body: { reason, details } }); setMsg({ ok: true, text: d ? 'Report sent. A moderator will review it.' : '' }); setOpen(false); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
  }
  return (
    <div>
      <button className="btn ghost small" onClick={() => setOpen(!open)} aria-expanded={open}>Report</button>
      {msg && <p role="status" className={msg.ok ? 'muted' : 'error-text'}>{msg.text}</p>}
      {open && (
        <form className="form" onSubmit={send}>
          <div className="field"><label htmlFor="reason">Reason</label><select id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>{REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div className="field"><label htmlFor="details">Details (optional)</label><textarea id="details" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} /></div>
          <button className="btn small">Send report</button>
        </form>
      )}
    </div>
  );
}

export default function ArtworkDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const state = useAsync(() => api(`/artworks/${id}`), [id, user?.id]);
  const [like, setLike] = useState(null);
  const [copied, setCopied] = useState(false);

  if (state.loading) return <Spinner />;
  if (state.error) return state.error.status === 404
    ? <div className="empty"><h1>Artwork not found</h1><p className="muted">It may be private or removed.</p><Link className="btn" to="/explore">Back to gallery</Link></div>
    : <ErrorBox error={state.error} onRetry={state.reload} />;

  const art = state.data.artwork;
  const liked = like ? like.liked : art.liked;
  const likeCount = like ? like.likeCount : art.likeCount;
  const mine = user && user.id === art.ownerId;

  async function toggleLike() {
    if (!user) return navigate('/login', { state: { from: `/artwork/${id}` } });
    try { setLike(await api(`/artworks/${id}/like`, { method: 'POST', body: { liked: !liked } })); } catch { /* keep current state */ }
  }
  async function share() {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  }
  async function remove() {
    if (!window.confirm('Delete this artwork? This cannot be undone.')) return;
    await api(`/artworks/${id}`, { method: 'DELETE' });
    navigate('/me');
  }

  return (
    <>
      <div className="detail">
        <img className="detail-img" src={art.imageUrl} alt={art.title} />
        <div>
          <h1>{art.title}</h1>
          {art.isAiGenerated && <span className="badge inline">AI-generated</span>}
          {art.visibility === 'private' && <span className="badge dim inline">Private</span>}
          {art.status === 'hidden' && <span className="badge warn inline">Hidden by moderator</span>}
          {art.owner && (
            <p className="creator"><Link to={`/u/${art.owner.id}`}>{art.owner.avatarUrl && <img src={art.owner.avatarUrl} alt="" />} {art.owner.name}</Link>
              <span className="muted small"> · {formatDate(art.createdAt)}</span></p>
          )}
          {art.description && <p>{art.description}</p>}
          {art.prompt && <p className="prompt"><strong>Prompt:</strong> {art.prompt}</p>}
          <p className="muted small">Category: {art.category}{art.style ? ` · Style: ${art.style}` : ''}</p>
          <div className="chips">{art.tags.map((t) => <Link key={t} className="chip" to={`/explore?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}</div>
          <div className="row actions">
            <button className="btn" aria-pressed={liked} onClick={toggleLike}>{liked ? 'Liked' : 'Like'} · {likeCount}</button>
            <button className="btn ghost" onClick={share}>{copied ? 'Link copied' : 'Share'}</button>
            {mine && <button className="btn ghost" onClick={remove}>Delete</button>}
            {user?.role === 'admin' && !mine && <button className="btn ghost" onClick={remove}>Remove (admin)</button>}
          </div>
          {user && !mine && art.visibility === 'public' && <ReportBox id={id} />}
        </div>
      </div>
      {art.visibility === 'public' && art.status === 'active' && <Comments id={id} user={user} />}
    </>
  );
}
