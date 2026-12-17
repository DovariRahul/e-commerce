import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin, Plus, CreditCard, ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function CheckoutPage() {
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');

  // Inline new-address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipient_name: '',
    phone: '',
    street_line: '',
    city: '',
    state: '',
    postal_code: '',
    is_default: true,
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    async function loadCheckoutData() {
      try {
        const [cartRes, addrRes] = await Promise.all([
          axiosClient.get('/cart'),
          axiosClient.get('/addresses'),
        ]);

        const cartItems = cartRes.data.items || [];
        if (cartItems.length === 0) {
          navigate('/cart');
          return;
        }

        setItems(cartItems);
        setSubtotal(cartRes.data.subtotal || 0);

        const savedAddresses = addrRes.data.addresses || [];
        setAddresses(savedAddresses);

        if (savedAddresses.length > 0) {
          const defaultAddr = savedAddresses.find((a) => a.is_default) || savedAddresses[0];
          setSelectedAddressId(defaultAddr.id);
        } else {
          setShowAddressForm(true);
        }
      } catch (err) {
        setError('Failed to load checkout details.');
      } finally {
        setLoading(false);
      }
    }

    loadCheckoutData();
  }, [user, navigate]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    setError('');

    try {
      const { data } = await axiosClient.post('/addresses', newAddress);
      const created = data.address;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setShowAddressForm(false);
      setNewAddress({
        recipient_name: '',
        phone: '',
        street_line: '',
        city: '',
        state: '',
        postal_code: '',
        is_default: false,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select or save a delivery address first.');
      return;
    }

    setPlacingOrder(true);
    setError('');

    try {
      await axiosClient.post('/orders', {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
      });

      await refreshCartCount();
      navigate('/orders?placed=true');
    } catch (err) {
      setError(err.response?.data?.message || 'Order could not be placed.');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <main className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Preparing secure checkout...
      </main>
    );
  }

  return (
    <main className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      <Link
        to="/cart"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontWeight: 700,
          color: 'var(--text-muted)',
          marginBottom: '1.25rem',
        }}
      >
        <ArrowLeft size={18} />
        Back to Cart
      </Link>

      <h1 style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: '1.5rem' }}>
        Checkout
      </h1>

      {error && <div className="alert-error">{error}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        {/* Left Column: Shipping Address & Payment Method */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Step 1: Delivery Address */}
          <section
            style={{
              background: '#ffffff',
              padding: '1.65rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={20} color="#4f46e5" />
                1. Delivery Address
              </h2>

              {!showAddressForm && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                  onClick={() => setShowAddressForm(true)}
                >
                  <Plus size={16} />
                  New Address
                </button>
              )}
            </div>

            {addresses.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.9rem', marginBottom: showAddressForm ? '1.5rem' : 0 }}>
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: isSelected ? '2px solid var(--primary)' : '1.5px solid var(--border-light)',
                        background: isSelected ? '#f5f3ff' : '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <strong style={{ fontSize: '0.98rem' }}>{addr.recipient_name}</strong>
                        {isSelected && <CheckCircle2 size={18} color="#4f46e5" />}
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        {addr.street_line}, {addr.city}, {addr.state} {addr.postal_code}
                      </p>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        Phone: {addr.phone}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {showAddressForm && (
              <form
                onSubmit={handleSaveAddress}
                style={{
                  background: '#f8fafc',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
                  Add Shipping Address
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Recipient Name</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Full Name"
                      value={newAddress.recipient_name}
                      onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Phone Number</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="9876543210"
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '0.85rem' }}>
                  <label className="form-label">Street Address</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Flat / House No., Street, Landmark"
                    value={newAddress.street_line}
                    onChange={(e) => setNewAddress({ ...newAddress, street_line: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Postal Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newAddress.postal_code}
                      onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.1rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={savingAddress}>
                    {savingAddress ? 'Saving...' : 'Save & Use Address'}
                  </button>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setShowAddressForm(false)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* Step 2: Payment Method */}
          <section
            style={{
              background: '#ffffff',
              padding: '1.65rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <CreditCard size={20} color="#ec4899" />
              2. Payment Method
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
              {[
                { id: 'card', label: 'Credit / Debit Card' },
                { id: 'upi', label: 'Instant UPI' },
                { id: 'cod', label: 'Cash on Delivery' },
              ].map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`pill-btn ${paymentMethod === method.id ? 'active' : ''}`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Final Order Summary */}
        <aside
          style={{
            background: '#ffffff',
            padding: '1.65rem',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.15rem' }}>
            Order Review ({items.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {items.map((item) => (
              <div
                key={item.product_id}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}
              >
                <span style={{ color: 'var(--text-muted)' }}>
                  {item.name} × <strong>{item.quantity}</strong>
                </span>
                <span style={{ fontWeight: 700 }}>${Number(item.line_total).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              paddingTop: '1rem',
              marginBottom: '1.35rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 800 }}>Amount Due</span>
            <span style={{ fontWeight: 800, fontSize: '1.45rem', color: 'var(--primary)' }}>
              ${Number(subtotal).toFixed(2)}
            </span>
          </div>

          <button
            onClick={handlePlaceOrder}
            disabled={placingOrder || !selectedAddressId}
            className="btn btn-primary"
            style={{ width: '100%' }}
          >
            <ShieldCheck size={18} />
            {placingOrder ? 'Processing Order...' : 'Place Order'}
          </button>
        </aside>
      </div>
    </main>
  );
}