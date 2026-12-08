import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { CATEGORIES } from '../utils/constants.js';

const MAX = 5 * 1024 * 1024;

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [form, setForm] = useState({ title: '', description: '', tags: '', category: 'Other', visibility: 'public', isAiGenerated: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    if (!file) return setPreview('');
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(e) {
    const f = e.target.files[0];
    setError('');
    if (!f) return setFile(null);
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(f.type)) { setError('Choose a PNG, JPEG, WebP or GIF image.'); return setFile(null); }
    if (f.size > MAX) { setError('Image must be 5 MB or smaller.'); return setFile(null); }
    setFile(f);
  }

  async function submit(e) {
    e.preventDefault();
    if (!file) return setError('Please choose an image first.');
    const body = new FormData();
    body.append('image', file);
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    setBusy(true); setError('');
    try { const d = await api('/artworks/upload', { method: 'POST', body }); navigate(`/artwork/${d.artwork.id}`); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>Upload artwork</h1>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="field"><label htmlFor="file">Image (PNG, JPEG, WebP or GIF, up to 5 MB)</label><input id="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={pick} /></div>
      {preview && <img className="preview" src={preview} alt="Preview of the chosen file" />}
      <div className="field"><label htmlFor="u-title">Title</label><input id="u-title" value={form.title} onChange={set('title')} required minLength={2} maxLength={80} /></div>
      <div className="field"><label htmlFor="u-desc">Description</label><textarea id="u-desc" rows={3} value={form.description} onChange={set('description')} maxLength={1000} /></div>
      <div className="field"><label htmlFor="u-tags">Tags (comma separated)</label><input id="u-tags" value={form.tags} onChange={set('tags')} /></div>
      <div className="field"><label htmlFor="u-cat">Category</label><select id="u-cat" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="field"><label htmlFor="u-vis">Visibility</label><select id="u-vis" value={form.visibility} onChange={set('visibility')}><option value="public">Public</option><option value="private">Private</option></select></div>
      <label className="check"><input type="checkbox" checked={form.isAiGenerated} onChange={set('isAiGenerated')} /> This image was made with AI</label>
      <button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Upload artwork'}</button>
    </form>
  );
}
