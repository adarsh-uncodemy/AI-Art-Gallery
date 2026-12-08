import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import ArtCard from '../components/ArtCard.jsx';
import { SkeletonGrid, ErrorBox, Empty, Pagination } from '../components/ui.jsx';
import { STYLES, CATEGORIES } from '../utils/constants.js';

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  const query = {
    q, category: params.get('category'), style: params.get('style'), tag: params.get('tag'),
    sort: params.get('sort') || 'newest', page: params.get('page') || 1, limit: 12,
  };
  const state = useAsync(() => api('/artworks', { query }), [params.toString()]);

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  return (
    <>
      <h1>Explore the gallery</h1>
      <form className="filters" role="search" onSubmit={(e) => { e.preventDefault(); update('q', text.trim()); }}>
        <label className="sr" htmlFor="q">Search artwork</label>
        <input id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search titles and tags" maxLength={60} />
        <label className="sr" htmlFor="cat">Category</label>
        <select id="cat" value={query.category || ''} onChange={(e) => update('category', e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <label className="sr" htmlFor="sty">Style</label>
        <select id="sty" value={query.style || ''} onChange={(e) => update('style', e.target.value)}><option value="">All styles</option>{STYLES.map((s) => <option key={s}>{s}</option>)}</select>
        <label className="sr" htmlFor="sort">Sort</label>
        <select id="sort" value={query.sort} onChange={(e) => update('sort', e.target.value)}><option value="newest">Newest</option><option value="popular">Most liked</option></select>
        <button className="btn">Search</button>
      </form>
      {query.tag && <p>Tag: <strong>{query.tag}</strong> <button className="btn ghost small" onClick={() => update('tag', '')}>Clear</button></p>}

      {state.loading ? <SkeletonGrid /> : state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> :
        state.data.items.length === 0 ? <Empty title="No artwork found">Try a different search or clear the filters.</Empty> : (
          <>
            <div className="grid">{state.data.items.map((a) => <ArtCard key={a.id} art={a} />)}</div>
            <Pagination page={state.data.page} pages={state.data.pages} onChange={(p) => update('page', String(p))} />
          </>)}
    </>
  );
}
