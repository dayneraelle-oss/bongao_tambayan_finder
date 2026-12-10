import ReportButton from '../common/ReportButton.jsx';

export default function ReviewCard({ review, onDelete, canDelete }) {
  return (
    <div className="card">
      <p><b>{review.user_name || 'User'}</b> — {'★'.repeat(review.rating)}</p>
      <p>{review.comment}</p>
      <div className="badge-row">
        <ReportButton targetType="review" targetId={review.id} />
        {canDelete && onDelete && (
          <button className="btn secondary" onClick={() => onDelete(review)}>Delete</button>
        )}
      </div>
    </div>
  );
}
