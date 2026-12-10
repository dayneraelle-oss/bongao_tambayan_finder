export default function RatingStars({ value = 0, total = 0 }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="stars" title={`${value} (${total} reviews)`}>
      {'★'.repeat(rounded) || '☆'} {Number(value || 0).toFixed(1)} ({total})
    </span>
  );
}
