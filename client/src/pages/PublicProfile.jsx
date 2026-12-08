import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import ArtCard from '../components/ArtCard.jsx';
import { SkeletonGrid, ErrorBox, Empty } from '../components/ui.jsx';
import { formatDate } from '../utils/constants.js';

export default function PublicProfile() {
  const { id } = useParams();
  const s = useAsync(() => api(`/users/${id}`), [id]);
  if (s.loading) return <SkeletonGrid count={3} />;
  if (s.error) return s.error.status === 404
    ? <div className="empty"><h1>Creator not found</h1><Link className="btn" to="/explore">Back to gallery</Link></div>
    : <ErrorBox error={s.error} onRetry={s.reload} />;
  const { user, items } = s.data;
  return (
    <>
      <div className="profile-head">
        {user.avatarUrl && <img className="avatar" src={user.avatarUrl} alt="" />}
        <div><h1>{user.name}</h1><p className="muted">{user.bio || 'No bio yet.'}</p><p className="muted small">Joined {formatDate(user.createdAt)}</p></div>
      </div>
      <h2>Published artwork</h2>
      {items.length === 0 ? <Empty title="Nothing published yet">Check back soon.</Empty> : <div className="grid">{items.map((a) => <ArtCard key={a.id} art={a} />)}</div>}
    </>
  );
}
