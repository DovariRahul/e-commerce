import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageCheck, CheckCircle2, ShoppingBag, Package } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function OrdersPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const justPlaced = searchParams.get('placed') === 'true';

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await axiosClient.get('/orders');
        setOrders(data.orders || []);
      } catch (error) {
        console.error('Failed to load orders:', error);
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, [user]);

  if (!user) {
    return (
      <main className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '0.75rem' }}>Sign in to view your orders</h2>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </main>
    );
  }

  return (
    <main className="container" style={{ padding: '2.5rem 1.5rem 4rem' }}>
      {justPlaced && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            background: 'linear-gradient(135deg, #ecfdf5 0%, #eef2ff 100%)',
            border: '1.5px solid #6ee7b7',
            padding: '1.15rem 1.4rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.75rem',
          }}
        >
          <CheckCircle2 size={28} color="#10b981" />
          <div>
            <strong style={{ display: 'block', fontSize: '1.05rem', color: '#065f46' }}>
              Order Placed Successfully!
            </strong>
            <span style={{ fontSize: '0.9rem', color: '#047857' }}>
              Your inventory has been reserved and your receipt is listed below.
            </span>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.9rem', fontWeight: 800 }}>My Orders</h1>
        <Link to="/" className="btn btn-outline">
          Continue Shopping
        </Link>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading your order history...</p>
      ) : orders.length === 0 ? (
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
          <h3 style={{ marginBottom: '0.4rem' }}>No orders yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Once you complete a checkout, your orders and line-item receipts will appear here.
          </p>
          <Link to="/" className="btn btn-primary">
            Start Exploring
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {orders.map((order) => (
            <article
              key={order.id}
              style={{
                background: '#ffffff',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-light)',
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
              }}
            >
              {/* Order Header Bar */}
              <div
                style={{
                  background: '#f8fafc',
                  padding: '1rem 1.5rem',
                  borderBottom: '1px solid var(--border-light)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.75rem' }}>
                  <div>
                    <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Order ID
                    </span>
                    <strong>#{order.id}</strong>
                  </div>

                  <div>
                    <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Date Placed
                    </span>
                    <strong>{new Date(order.created_at).toLocaleDateString()}</strong>
                  </div>

                  <div>
                    <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Total
                    </span>
                    <strong style={{ color: 'var(--primary)' }}>
                      ${Number(order.total_amount).toFixed(2)}
                    </strong>
                  </div>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.35rem 0.9rem',
                    borderRadius: '999px',
                    background: '#eef2ff',
                    color: 'var(--primary)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textTransform: 'capitalize',
                  }}
                >
                  <PackageCheck size={15} />
                  {order.status || 'Confirmed'}
                </span>
              </div>

              {/* Order Line Items */}
              <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {(order.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '10px',
                          background: '#eef2ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <Package size={22} color="#6366f1" />
                        )}
                      </div>

                      <div>
                        <Link to={`/products/${item.product_id}`} style={{ fontWeight: 700 }}>
                          {item.product_name}
                        </Link>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                          Qty: {item.quantity} × ${Number(item.unit_price).toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <span style={{ fontWeight: 700 }}>
                      ${(Number(item.unit_price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}

                {order.street_line && (
                  <div
                    style={{
                      marginTop: '0.5rem',
                      paddingTop: '0.75rem',
                      borderTop: '1px dashed var(--border-light)',
                      fontSize: '0.84rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Delivering to: <strong>{order.recipient_name}</strong> — {order.street_line}, {order.city}, {order.state} {order.postal_code}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}