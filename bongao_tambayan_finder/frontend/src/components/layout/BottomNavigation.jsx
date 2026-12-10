import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';

const CATEGORY_ICONS = {
  cafe: '☕', restaurant: '🍛', carinderia: '🍲', 'milk-tea': '🧋',
  bakeshop: '🥐', beach: '🏖️', park: '🌳', viewpoint: '🌅',
  market: '🛒', other: '📍',
};

export default function BottomNavigation() {
  const { user, isOwner } = useAuth();
  const isAdmin = user?.role === 'admin';
  return (
    <nav className="bottomnav">
      <Link to="/">🏠 Home</Link>
      <Link to="/search">🔍 Search</Link>
      <Link to="/map">🗺️ Map</Link>
      {user && <Link to="/favorites">♥ Saved</Link>}
      {isAdmin
        ? <Link to="/admin">🛡️ Admin</Link>
        : isOwner
          ? <Link to="/owner">🧾 Manage</Link>
          : <Link to="/profile">👤 Profile</Link>}
    </nav>
  );
}

export { CATEGORY_ICONS };
