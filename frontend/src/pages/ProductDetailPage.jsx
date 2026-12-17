import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Check, Plus, Minus, Package, ShieldCheck, Truck } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshCartCount } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const { data } = await axiosClient.get(`/products/${id}`);
        setProduct(data.product);
      } catch (error) {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setAdding(true);
    try {
      const cartRes = await axiosClient.get('/cart');
      const existing = (cartRes.data.items || []).find(
        (item) => item.product_id === product.id
      );
      const totalDesired = (existing ? existing.quantity : 0) + quantity;

      await axiosClient.post('/cart', {
        product_id: product.id,
        quantity: totalDesired,
      });

      await refreshCartCount();
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to add item to cart.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <main className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading product details...
      </main>
    );
  }

  if (!product) {
    return (
      <main className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '0.75rem' }}>Product not found</h2>
        <Link to="/" className="btn btn-primary">
          Back to Catalog
        </Link>
      </main>
    );
  }

  const outOfStock = product.stock_quantity <= 0;

  return (
    <main className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontWeight: 700,
          color: 'var(--text-muted)',
          marginBottom: '1.5rem',
        }}
      >
        <ArrowLeft size={18} />
        Back to Products
      </Link>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem',
          background: '#ffffff',
          padding: '2rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* Left Column: Product Image */}
        <div
          style={{
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #eef2ff 0%, #fae8ff 100%)',
            minHeight: '340px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {product.image_url && !imgError ? (
            <img
              src={product.image_url}
              alt={product.name}
              onError={() => setImgError(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <Package size={72} color="#6366f1" />
          )}
        </div>

        {/* Right Column: Info & Purchase Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {product.category_name && (
            <span
              style={{
                alignSelf: 'flex-start',
                padding: '0.3rem 0.85rem',
                borderRadius: '999px',
                background: '#eef2ff',
                color: 'var(--primary)',
                fontSize: '0.8rem',
                fontWeight: 700,
                marginBottom: '0.85rem',
              }}
            >
              {product.category_name}
            </span>
          )}

          <h1 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '0.75rem' }}>
            {product.name}
          </h1>

          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '1rem' }}>
            ${Number(product.price).toFixed(2)}
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '1.5rem' }}>
            {product.description || 'Engineered with durable materials and modern aesthetics for everyday use.'}
          </p>

          <div
            style={{
              fontWeight: 700,
              fontSize: '0.9rem',
              color: outOfStock ? '#dc2626' : '#10b981',
              marginBottom: '1.25rem',
            }}
          >
            {outOfStock ? 'Currently Out of Stock' : `${product.stock_quantity} units in stock and ready to ship`}
          </div>

          {/* Quantity Picker + Add Button */}
          {!outOfStock && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', marginBottom: '1.75rem' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1.5px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.25rem',
                }}
              >
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '0.45rem 0.7rem', background: 'transparent' }}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus size={16} />
                </button>
                <span style={{ fontWeight: 800, minWidth: '34px', textAlign: 'center' }}>{quantity}</span>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '0.45rem 0.7rem', background: 'transparent' }}
                  onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={adding}
                className="btn btn-primary"
                style={{
                  flex: '1 1 200px',
                  background: added ? '#10b981' : undefined,
                }}
              >
                {added ? (
                  <>
                    <Check size={18} />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingCart size={18} />
                    {adding ? 'Adding...' : 'Add to Cart'}
                  </>
                )}
              </button>
            </div>
          )}

          {/* Trust Badges */}
          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              paddingTop: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              fontSize: '0.88rem',
              color: 'var(--text-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={17} color="#4f46e5" />
              <span>Free standard shipping on all orders</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={17} color="#10b981" />
              <span>1-year warranty &amp; secure checkout</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}