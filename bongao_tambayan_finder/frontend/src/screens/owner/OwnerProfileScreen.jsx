import useAuth from '../../hooks/useAuth.js';
import Button from '../../components/common/Button.jsx';

export default function OwnerProfileScreen() {
  const { user, logout } = useAuth();
  return (
    <>
      <h1>Owner profile</h1>
      <p>{user?.name} · {user?.email} · {user?.role}</p>
      <Button variant="secondary" onClick={logout}>Logout</Button>
    </>
  );
}
