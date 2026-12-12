export default function Pagination({ meta, onPage, label = 'Result pages' }) {
  if (!meta || (meta.pages <= 1 && meta.page === 1)) return null;
  return (
    <nav aria-label={label} className="search-row wrap">
      <button type="button" className="btn secondary" disabled={meta.page <= 1}
        onClick={() => onPage(Math.min(meta.page - 1, Math.max(1, meta.pages)))}>Previous</button>
      <span>Page {meta.page} of {Math.max(1, meta.pages)}</span>
      <button type="button" className="btn secondary" disabled={meta.page >= meta.pages}
        onClick={() => onPage(meta.page + 1)}>Next</button>
    </nav>
  );
}
