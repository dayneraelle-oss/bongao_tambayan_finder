import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import useAuth from '../../hooks/useAuth.js';
import NotificationBell from './NotificationBell.jsx';

export default function Header() {
  const { user, isOwner, logout } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const isAdmin = user?.role === 'admin';

  return (
    <header className="topbar">
      <Link className="brand" to="/">📍 Bongao Tambayan Finder</Link>
      <form
        className="topsearch"
        onSubmit={(e) => {
          e.preventDefault();
          nav('/search?q=' + encodeURIComponent(q));
        }}
      >
        <input
          placeholder="Search for tambayan spots..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" aria-label="Search">🔍</button>
      </form>
      <div className="topauth">
        {user ? (
          <>
            <Link to="/">Home</Link>
            <Link to="/map">Map</Link>
            {isOwner && <Link to="/owner">Dashboard</Link>}
            {isAdmin && <Link to="/admin">Admin</Link>}
            <NotificationBell key={user.id} />
            <span className="hello">{user.name}</span>
            <button className="btn btn-dark btn-sm" onClick={() => { logout(); nav('/'); }}>Logout</button>
          </>
        ) : (
          <>
            <Link className="btn btn-light btn-sm" to="/auth/login">Log in</Link>
            <Link className="btn btn-dark btn-sm" to="/auth/register">Sign up</Link>
          </>
        )}
      </div>
    </header>
  );
}
