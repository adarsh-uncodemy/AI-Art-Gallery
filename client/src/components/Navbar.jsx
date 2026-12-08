import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);

  async function handleLogout() {
    await logout();
    close();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="container nav-in">
        <Link to="/" className="brand" onClick={close}>ArtSpark</Link>
        <button className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>Menu</button>
        <nav id="main-nav" className={open ? 'links open' : 'links'} aria-label="Main">
          <NavLink to="/explore" onClick={close}>Explore</NavLink>
          {user && <NavLink to="/studio" onClick={close}>Studio</NavLink>}
          {user && <NavLink to="/upload" onClick={close}>Upload</NavLink>}
          {user && <NavLink to="/me" onClick={close}>My Studio</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" onClick={close}>Admin</NavLink>}
          {user ? (
            <button className="btn ghost" onClick={handleLogout}>Log out</button>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <Link className="btn" to="/register" onClick={close}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
