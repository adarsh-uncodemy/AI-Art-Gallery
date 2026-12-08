import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <p className="muted">The page you want does not exist or has moved.</p>
      <Link className="btn" to="/">Back to home</Link>
    </div>
  );
}
