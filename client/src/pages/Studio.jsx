import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { ErrorBox, Spinner } from '../components/ui.jsx';
import { STYLES, RATIOS, CATEGORIES, downloadImage } from '../utils/constants.js';

function PublishPanel({ artwork }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: artwork.title, description: '', tags: '', category: 'Other', showPrompt: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function publish(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await api(`/artworks/${artwork.id}/publish`, { method: 'POST', body: form });
      navigate(`/artwork/${d.artwork.id}`);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <form className="form" onSubmit={publish}>
      <h3>Publish to the gallery</h3>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="field"><label htmlFor="pub-title">Title</label><input id="pub-title" value={form.title} onChange={set('title')} required minLength={2} maxLength={80} /></div>
      <div className="field"><label htmlFor="pub-desc">Description</label><textarea id="pub-desc" rows={2} value={form.description} onChange={set('description')} maxLength={1000} /></div>
      <div className="field"><label htmlFor="pub-tags">Tags (comma separated)</label><input id="pub-tags" value={form.tags} onChange={set('tags')} placeholder="fox, neon, city" /></div>
      <div className="field"><label htmlFor="pub-cat">Category</label><select id="pub-cat" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <label className="check"><input type="checkbox" checked={form.showPrompt} onChange={set('showPrompt')} /> Show my prompt on the artwork page</label>
      <p className="muted small">This image is labelled "AI" in the gallery. Check your AI provider's terms before you claim ownership.</p>
      <button className="btn" disabled={busy}>{busy ? 'Publishing…' : 'Publish'}</button>
    </form>
  );
}

export default function Studio() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ prompt: params.get('prompt') || '', negativePrompt: '', style: 'Digital art', aspectRatio: '1:1' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { artwork, prompt }
  const cfg = useAsync(() => api('/generations/config'), [result]);
  const history = useAsync(() => api('/generations', { query: { limit: 8 } }), [result]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function generate(e) {
    e.preventDefault();
    if (form.prompt.trim().length < 3) return setError('Write at least 3 characters to describe your image.');
    setBusy(true); setError('');
    try {
      const d = await api('/generations', { method: 'POST', body: form });
      setResult({ artwork: d.artwork });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const c = cfg.data;
  return (
    <div className="studio">
      <h1>AI Studio</h1>
      {c && !c.configured && <div className="notice warn" role="status">AI generation is not set up on this server. Gallery and login still work. Add the AI key in <code>server/.env</code>.</div>}
      {c && c.demo && <div className="notice info" role="status">Demo mode: images are placeholder art, not real AI output.</div>}
      {c && <p className="muted small">{c.usedToday} of {c.dailyLimit} daily generations used.</p>}

      <div className="split">
        <form className="card form" onSubmit={generate}>
          <div className="field"><label htmlFor="prompt">Prompt</label>
            <textarea id="prompt" rows={4} value={form.prompt} onChange={set('prompt')} maxLength={500} placeholder="A paper boat on a glowing river at night" />
            <span className="muted small">{form.prompt.length}/500</span></div>
          <div className="field"><label htmlFor="neg">Negative prompt (optional)</label><input id="neg" value={form.negativePrompt} onChange={set('negativePrompt')} maxLength={300} placeholder="blurry, text, watermark" /></div>
          <fieldset className="field"><legend>Style</legend>
            <div className="chips">{STYLES.map((s) => (
              <button type="button" key={s} className={form.style === s ? 'chip on' : 'chip'} aria-pressed={form.style === s} onClick={() => setForm({ ...form, style: s })}>{s}</button>
            ))}</div></fieldset>
          <div className="field"><label htmlFor="ratio">Aspect ratio</label>
            <select id="ratio" value={form.aspectRatio} onChange={set('aspectRatio')}>{RATIOS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select></div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Generating…' : 'Generate'}</button>
          {error && !busy && <button type="button" className="btn ghost" onClick={generate}>Retry</button>}
        </form>

        <div className="card result" aria-live="polite">
          {busy ? (<div className="center"><Spinner label="Generating" /><p>Creating your image. This can take up to a minute.</p></div>)
            : result ? (
              <>
                <img src={result.artwork.imageUrl} alt={result.artwork.title} />
                <p className="muted small">Saved to your history as a private draft.</p>
                <div className="row">
                  <button className="btn ghost" onClick={() => downloadImage(result.artwork.imageUrl, `${result.artwork.title}.png`)}>Download</button>
                </div>
                <PublishPanel key={result.artwork.id} artwork={result.artwork} />
              </>
            ) : <div className="empty"><h3>Your image appears here</h3><p className="muted">Write a prompt and press Generate.</p></div>}
        </div>
      </div>

      <section className="block">
        <h2>Recent generations</h2>
        {history.loading ? <Spinner /> : history.error ? <ErrorBox error={history.error} onRetry={history.reload} /> :
          history.data.items.length === 0 ? <p className="muted">No generations yet.</p> :
          <div className="thumbs">{history.data.items.map((g) => g.status === 'succeeded' && g.artwork ? (
            <button key={g.id} className="thumb" onClick={() => setResult({ artwork: { id: g.artwork.id, title: g.artwork.title, imageUrl: g.artwork.imageUrl } })}>
              <img src={g.assetUrl} alt={g.prompt} loading="lazy" /><span className="small">{g.artwork.visibility}</span>
            </button>
          ) : <div key={g.id} className="thumb failed small">Failed ({g.errorCode || 'error'})</div>)}</div>}
      </section>
    </div>
  );
}
