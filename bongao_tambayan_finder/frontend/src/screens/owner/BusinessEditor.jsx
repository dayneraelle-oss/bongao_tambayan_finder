import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';

export default function BusinessEditor({ Form }) {
  const { id } = useParams();
  return <EditorLoader key={id} id={id} Form={Form} />;
}

function EditorLoader({ id, Form }) {
  const [biz, setBiz] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    businessService.get(id)
      .then(({ data }) => { if (active) setBiz(data); })
      .catch((err) => { if (active) setError(getError(err, 'Could not load this listing')); });
    return () => { active = false; };
  }, [id, attempt]);

  if (error) return (
    <>
      <p className="error-msg" role="alert">{error}</p>
      <button type="button" className="btn secondary" onClick={() => {
        setError(''); setAttempt((n) => n + 1);
      }}>Retry</button>
    </>
  );
  return biz ? <Form id={id} biz={biz} /> : <LoadingSpinner />;
}
