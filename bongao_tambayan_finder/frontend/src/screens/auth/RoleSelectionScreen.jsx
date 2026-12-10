import { Link } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';

export default function RoleSelectionScreen() {
  return (
    <>
      <h1>Join as...</h1>
      <p>
        <Link to="/auth/register?role=user"><Button>Customer — find tambayan</Button></Link>
      </p>
      <p>
        <Link to="/auth/register?role=owner"><Button>Owner — list my business</Button></Link>
      </p>
    </>
  );
}
