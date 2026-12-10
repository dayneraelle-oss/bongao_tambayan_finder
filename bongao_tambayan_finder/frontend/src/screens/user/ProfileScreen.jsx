import { Navigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import Button from '../../components/common/Button.jsx';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/auth/login" replace />;
  return (
    <>
      <h1>{user.name}</h1>
      <p>{user.email} · {user.role}</p>
      <Button variant="secondary" onClick={logout}>Logout</Button>
    </>
  );
}
