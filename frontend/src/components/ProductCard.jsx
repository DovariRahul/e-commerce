import { useState } from 'react';
// 1. Added Link to the import below
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Check, Package } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ProductCard({ product }) {
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const outOfStock = product.stock_quantity <= 0;
  const lowStock = product.stock_quantity > 0 && product.stock_quantity <= 5;

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setAdding(true);
    try {
      const cartRes = await axiosClient.get('/cart');
      const existingItem = (cartRes.data.items || []).find(
        (item) => item.product_id === product.id
      );
      const nextQty = existingItem ? existingItem.quantity + 1 : 1;

      await axiosClient.post('/cart', {
        product_id: product.id,
        quantity: nextQty,
      });

      await refreshCartCount();
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } catch (error) {
      alert(error.response?.data?.message || 'Could not add item to cart.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card">
      {/* 2. Changed this wrapper from <div> to <Link> so clicking the image opens the detail page */}
      <Link to={`/products/${product.id}`} className="product-img-wrap">
        {product.image_url && !imgError ? (
          <img
            src={product.image_url}
            alt={product.name}
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6366f1',
            }}
          >
            <Package size={48} strokeWidth={1.6} />
          </div>
        )}

        {product.category_name && (
          <span className="category-chip">{product.category_name}</span>
        )}
      </Link>

      <div className="product-body">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.35rem',
          }}
        >
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: outOfStock ? '#dc2626' : lowStock ? '#f97316' : '#10b981',
            }}
          >
            {outOfStock
              ? 'Out of Stock'
              : lowStock
              ? `Only ${product.stock_quantity} left`
              : 'In Stock'}
          </span>
        </div>

        {/* 3. Wrapped the title in <Link> so clicking the product name also opens the detail page */}
        <Link to={`/products/${product.id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <p className="product-desc">
          {product.description || 'Crafted for everyday performance and modern style.'}
        </p>

        <div className="product-footer">
          <span className="price-tag">${Number(product.price).toFixed(2)}</span>

          {/* Kept outside <Link> so clicking Add only adds to cart */}
          <button
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            className="btn btn-primary"
            style={{
              padding: '0.55rem 0.95rem',
              fontSize: '0.86rem',
              background: added ? '#10b981' : undefined,
            }}
          >
            {added ? (
              <>
                <Check size={16} />
                Added
              </>
            ) : (
              <>
                <ShoppingCart size={16} />
                {adding ? 'Adding...' : 'Add'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}