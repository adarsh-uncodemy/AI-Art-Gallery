import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const Spinner = ({ label = 'Loading' }) => <div className="spinner" role="status" aria-label={label} />;

export const SkeletonGrid = ({ count = 6 }) => (
  <div className="grid" aria-busy="true" aria-label="Loading artworks">
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" />)}
  </div>
);

export const ErrorBox = ({ error, onRetry }) => (
  <div className="notice error" role="alert">
    <p>{error?.message || 'Something went wrong.'}</p>
    {onRetry && <button className="btn small" onClick={onRetry}>Try again</button>}
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="empty"><h3>{title}</h3><p className="muted">{children}</p></div>
);

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="btn ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
