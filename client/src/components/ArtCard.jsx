import { Link } from 'react-router-dom';

export default function ArtCard({ art }) {
  return (
    <article className="card art">
      <Link to={`/artwork/${art.id}`} className="art-img">
        <img src={art.imageUrl} alt={art.title} loading="lazy" />
        {art.isAiGenerated && <span className="badge">AI</span>}
        {art.visibility === 'private' && <span className="badge dim">Private</span>}
        {art.status === 'hidden' && <span className="badge warn">Hidden</span>}
      </Link>
      <div className="art-body">
        <h3><Link to={`/artwork/${art.id}`}>{art.title}</Link></h3>
        <p className="muted small">
          {art.owner ? <Link to={`/u/${art.owner.id}`}>{art.owner.name}</Link> : 'You'} · {art.likeCount} likes
        </p>
      </div>
    </article>
  );
}
