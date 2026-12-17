import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Package } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function CartPage() {
  const { user, refreshCartCount } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const navigate = useNavigate();
  
  useEffect(() => {
    async function fetchCart() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await axiosClient.get('/cart');
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
      } catch (error) {
        console.error('Error loading cart:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchCart();
  }, [user]);

  const handleUpdateQuantity = async (productId, newQuantity) => {
    setUpdatingId(productId);
    try {
      const { data } = await axiosClient.post('/cart', {
        product_id: productId,
        quantity: newQuantity,
      });
      setItems(data.items || []);
      setSubtotal(data.subtotal || 0);
      await refreshCartCount();
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to update quantity.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemoveItem = async (productId) => {
    setUpdatingId(productId);
    try {
      const { data } = await axiosClient.delete(`/cart/${productId}`);
      setItems(data.items || []);
      setSubtotal(data.subtotal || 0);
      await refreshCartCount();
    } catch (error) {
      alert('Unable to remove item.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!user) {
    return (
      <main className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <div
          style={{
            maxWidth: '460px',
            margin: '0 auto',
            background: '#ffffff',
            padding: '2.5rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <ShoppingBag size={44} color="#4f46e5" style={{ marginBottom: '1rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Sign in to view your cart</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Your cart items are saved securely to your account across devices.
          </p>
          <Link to="/login" className="btn btn-primary">
            Sign In Now
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container" style={{ padding: '2.5rem 1.5rem 4rem' }}>
      <h1 style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: '1.75rem' }}>
        Your Shopping Cart
      </h1>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading your cart...</p>
      ) : items.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            padding: '3.5rem 1.5rem',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            border: '1px solid var(--border-light)',
          }}
        >
          <ShoppingBag size={48} color="#94a3b8" style={{ marginBottom: '1rem' }} />
          <h3 style={{ marginBottom: '0.4rem' }}>Your cart is empty</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Explore our catalog and add something colorful to get started.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* Left: Cart Items List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', gridColumn: 'span 2' }}>
            {items.map((item) => (
              <div
                key={item.product_id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1.25rem',
                  background: '#ffffff',
                  padding: '1.15rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  boxShadow: 'var(--shadow-sm)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '220px' }}>
                  <div
                    style={{
                      width: '74px',
                      height: '74px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #eef2ff 0%, #fae8ff 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Package size={28} color="#6366f1" />
                    )}
                  </div>

                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{item.name}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                      ${Number(item.price).toFixed(2)} each
                    </p>
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '0.4rem 0.6rem' }}
                    disabled={updatingId === item.product_id}
                    onClick={() => handleUpdateQuantity(item.product_id, item.quantity - 1)}
                  >
                    <Minus size={15} />
                  </button>

                  <span style={{ fontWeight: 800, minWidth: '28px', textAlign: 'center' }}>
                    {item.quantity}
                  </span>

                  <button
                    className="btn btn-outline"
                    style={{ padding: '0.4rem 0.6rem' }}
                    disabled={updatingId === item.product_id || item.quantity >= item.stock_quantity}
                    onClick={() => handleUpdateQuantity(item.product_id, item.quantity + 1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>

                {/* Line Total & Remove */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--primary)' }}>
                    ${Number(item.line_total).toFixed(2)}
                  </span>

                  <button
                    onClick={() => handleRemoveItem(item.product_id)}
                    disabled={updatingId === item.product_id}
                    title="Remove item"
                    style={{
                      background: '#fef2f2',
                      color: '#dc2626',
                      border: 'none',
                      padding: '0.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Order Summary Card */}
          <aside
            style={{
              background: '#ffffff',
              padding: '1.65rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>
              Order Summary
            </h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Subtotal</span>
              <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>${subtotal.toFixed(2)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.15rem', color: 'var(--text-muted)' }}>
              <span>Shipping</span>
              <span style={{ fontWeight: 700, color: '#10b981' }}>FREE</span>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-light)',
                paddingTop: '1rem',
                marginBottom: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>Total</span>
              <span style={{ fontWeight: 800, fontSize: '1.45rem', color: 'var(--primary)' }}>
                ${subtotal.toFixed(2)}
              </span>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate('/checkout')}
              >
              Proceed to Checkout
              <ArrowRight size={18} />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}