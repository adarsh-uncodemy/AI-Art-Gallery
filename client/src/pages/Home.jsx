import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import ArtCard from '../components/ArtCard.jsx';
import { SkeletonGrid, ErrorBox, Empty } from '../components/ui.jsx';
import { STYLES } from '../utils/constants.js';

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const navigate = useNavigate();
  const featured = useAsync(() => api('/artworks', { query: { sort: 'popular', limit: 6 } }), []);
  const recent = useAsync(() => api('/artworks', { query: { limit: 6 } }), []);

  const start = (e) => {
    e.preventDefault();
    navigate(`/studio?prompt=${encodeURIComponent(prompt)}`);
  };

  const Section = ({ title, state, link }) => (
    <section className="block">
      <div className="row between"><h2>{title}</h2><Link to={link}>See all</Link></div>
      {state.loading ? <SkeletonGrid count={3} /> : state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> :
        state.data.items.length === 0 ? <Empty title="Nothing here yet">Be the first to publish a piece.</Empty> :
        <div className="grid">{state.data.items.map((a) => <ArtCard key={a.id} art={a} />)}</div>}
    </section>
  );

  return (
    <>
      <section className="hero">
        <h1>Describe an idea. Get artwork. Share it with other students.</h1>
        <p className="lead">Type a prompt, pick a style, and let AI draw it. Save your favourites, publish to the gallery and see what classmates create.</p>
        <form className="prompt-row" onSubmit={start}>
          <label htmlFor="home-prompt" className="sr">Describe your artwork</label>
          <input id="home-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="A lighthouse on a cliff at sunset, watercolor" maxLength={500} />
          <button className="btn" type="submit">Create artwork</button>
        </form>
      </section>

      <Section title="Popular artwork" state={featured} link="/explore?sort=popular" />

      <section className="block">
        <h2>How it works</h2>
        <ol className="steps">
          <li><h3>Write a prompt</h3><p>Say what you want to see. Add a style and shape.</p></li>
          <li><h3>Generate and save</h3><p>Every image is saved to your private history.</p></li>
          <li><h3>Publish</h3><p>Add a title and tags, then share it with the gallery.</p></li>
          <li><h3>Join in</h3><p>Like, comment and follow what others make.</p></li>
        </ol>
      </section>

      <section className="block">
        <h2>Popular styles</h2>
        <div className="chips">{STYLES.map((s) => <Link key={s} className="chip" to={`/explore?style=${encodeURIComponent(s)}`}>{s}</Link>)}</div>
      </section>

      <Section title="Recent in the gallery" state={recent} link="/explore" />
    </>
  );
}
