import { peso, imageUrl } from '../../utils/helpers.js';

export default function ProductCard({ product, onEdit, onDelete }) {
  return (
    <div className="card menu-item">
      {product.image
        ? <img src={imageUrl(product.image)} alt={product.name} />
        : <div style={{ width: 64, height: 64, borderRadius: 10, background: '#f7e8d3', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🍽️</div>}
      <div>
        <b>{product.name}</b>
        <div style={{ fontSize: 12, color: '#8a7a66' }}>{product.description}</div>
        {!product.is_available && <div><i>Unavailable</i></div>}
        {(onEdit || onDelete) && (
          <div style={{ marginTop: 6 }}>
            {onEdit && <button className="btn btn-secondary btn-sm" onClick={() => onEdit(product)}>Edit</button>}{' '}
            {onDelete && <button className="btn btn-secondary btn-sm" onClick={() => onDelete(product)}>Remove</button>}
          </div>
        )}
      </div>
      <span className="price">{peso(product.price)}</span>
    </div>
  );
}
