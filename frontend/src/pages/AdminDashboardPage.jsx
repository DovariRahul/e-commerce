import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  PlusCircle,
  Trash2,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Tag,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = {
  pending: { bg: '#fef3c7', text: '#b45309' },
  paid: { bg: '#e0e7ff', text: '#4338ca' },
  shipped: { bg: '#cffafe', text: '#0e7490' },
  delivered: { bg: '#d1fae5', text: '#047857' },
  cancelled: { bg: '#fee2e2', text: '#b91c1c' },
};

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products' | 'create'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // New Category form state
  const [categoryName, setCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  // New Product form state
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    category_id: '',
    name: '',
    description: '',
    price: '',
    stock_quantity: '10',
    image_url: '',
  });

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 3200);
  };

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, orderRes] = await Promise.all([
        axiosClient.get('/products', { params: { limit: 50 } }),
        axiosClient.get('/categories'),
        axiosClient.get('/orders/admin/all'),
      ]);

      const loadedCategories = catRes.data.categories || [];
      setProducts(prodRes.data.items || []);
      setCategories(loadedCategories);
      setOrders(orderRes.data.orders || []);

      if (loadedCategories.length > 0) {
        setNewProduct((prev) =>
          prev.category_id ? prev : { ...prev, category_id: String(loadedCategories[0].id) }
        );
      }
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    loadDashboardData();
  }, [user, navigate, loadDashboardData]);

  // Update order status
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await axiosClient.put(`/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      showToast('success', `Order #${orderId} marked as "${newStatus}".`);
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Could not update order status.');
    }
  };

  // Quick restock product (+5 units)
  const handleRestock = async (product, delta = 5) => {
    const updatedStock = Math.max(0, product.stock_quantity + delta);
    try {
      await axiosClient.put(`/products/${product.id}`, {
        stock_quantity: updatedStock,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock_quantity: updatedStock } : p))
      );
      showToast('success', `Updated "${product.name}" stock to ${updatedStock} units.`);
    } catch (error) {
      showToast('error', 'Failed to update stock.');
    }
  };

  // Soft-delete product
  const handleDeactivateProduct = async (product) => {
    if (!window.confirm(`Remove "${product.name}" from the active storefront?`)) return;
    try {
      await axiosClient.delete(`/products/${product.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast('success', `"${product.name}" deactivated from storefront.`);
    } catch (error) {
      showToast('error', 'Failed to deactivate product.');
    }
  };

  // Create new category
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) return;
    setCreatingCategory(true);
    try {
      const { data } = await axiosClient.post('/categories', { name: categoryName.trim() });
      const created = data.category;
      setCategories((prev) => [...prev, created]);
      setNewProduct((prev) => ({ ...prev, category_id: String(created.id) }));
      setCategoryName('');
      showToast('success', `Category "${created.name}" created.`);
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Could not create category.');
    } finally {
      setCreatingCategory(false);
    }
  };

  // Create new product
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setCreatingProduct(true);
    try {
      await axiosClient.post('/products', {
        category_id: Number(newProduct.category_id),
        name: newProduct.name.trim(),
        description: newProduct.description.trim() || null,
        price: Number(newProduct.price),
        stock_quantity: Number(newProduct.stock_quantity),
        image_url: newProduct.image_url.trim() || null,
      });

      setNewProduct((prev) => ({
        ...prev,
        name: '',
        description: '',
        price: '',
        stock_quantity: '10',
        image_url: '',
      }));

      await loadDashboardData();
      setActiveTab('products');
      showToast('success', 'New product published to storefront!');
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Could not create product.');
    } finally {
      setCreatingProduct(false);
    }
  };

  if (!user || user.role !== 'admin') return null;

  // Store KPI Metrics
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);
  const lowStockCount = products.filter((p) => p.stock_quantity <= 5).length;

  return (
    <main className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.8rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--primary)',
              marginBottom: '0.25rem',
            }}
          >
            <LayoutDashboard size={15} />
            Store Control Center
          </span>
          <h1 style={{ fontSize: '1.95rem', fontWeight: 800 }}>Admin Dashboard</h1>
        </div>

        <button onClick={loadDashboardData} className="btn btn-outline">
          <RefreshCw size={16} />
          Refresh Data
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.85rem 1.15rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.5rem',
            fontWeight: 700,
            fontSize: '0.92rem',
            background: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
            color: feedback.type === 'error' ? '#dc2626' : '#047857',
            border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#6ee7b7'}`,
          }}
        >
          {feedback.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          {feedback.text}
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.15rem',
          marginBottom: '2rem',
        }}
      >
        <div
          style={{
            background: 'var(--gradient-brand)',
            color: '#ffffff',
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.9, fontSize: '0.85rem', fontWeight: 700 }}>
            <span>Total Revenue</span>
            <DollarSign size={18} />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.35rem' }}>
            ${totalRevenue.toFixed(2)}
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 700 }}>
            <span>Customer Orders</span>
            <ShoppingBag size={18} color="#4f46e5" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.35rem' }}>
            {orders.length}
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 700 }}>
            <span>Active Products</span>
            <Package size={18} color="#10b981" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.35rem' }}>
            {products.length}
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 700 }}>
            <span>Low-Stock Alerts</span>
            <AlertTriangle size={18} color="#f97316" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.35rem', color: lowStockCount > 0 ? '#f97316' : 'inherit' }}>
            {lowStockCount}
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="category-pills" style={{ marginBottom: '1.5rem' }}>
        <button
          className={`pill-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Products &amp; Stock ({products.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          + Add Product / Category
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>Loading store records...</p>
      ) : activeTab === 'orders' ? (
        /* TAB 1: CUSTOMER ORDERS MANAGEMENT */
        <section
          style={{
            background: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-card)',
            overflowX: 'auto',
          }}
        >
          {orders.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No customer orders have been placed yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.92rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-light)' }}>
                  <th style={{ padding: '1rem' }}>Order</th>
                  <th style={{ padding: '1rem' }}>Customer</th>
                  <th style={{ padding: '1rem' }}>Items</th>
                  <th style={{ padding: '1rem' }}>Total</th>
                  <th style={{ padding: '1rem' }}>Fulfillment Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const badge = STATUS_COLORS[order.status] || STATUS_COLORS.pending;
                  return (
                    <tr key={order.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                        <strong>#{order.id}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </td>

                      <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                        <strong>{order.customer_name}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {order.customer_email}
                        </div>
                        {order.city && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {order.city}, {order.state}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                        {(order.items || []).map((item, i) => (
                          <div key={i} style={{ fontSize: '0.85rem' }}>
                            {item.product_name} × <strong>{item.quantity}</strong>
                          </div>
                        ))}
                      </td>

                      <td style={{ padding: '1rem', verticalAlign: 'top', fontWeight: 800, color: 'var(--primary)' }}>
                        ${Number(order.total_amount).toFixed(2)}
                      </td>

                      <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                        <select
                          value={order.status || 'pending'}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          style={{
                            padding: '0.42rem 0.75rem',
                            borderRadius: '999px',
                            border: 'none',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            background: badge.bg,
                            color: badge.text,
                            cursor: 'pointer',
                          }}
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ) : activeTab === 'products' ? (
        /* TAB 2: INVENTORY & PRODUCT MANAGEMENT */
        <section
          style={{
            background: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-card)',
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.92rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-light)' }}>
                <th style={{ padding: '1rem' }}>Product</th>
                <th style={{ padding: '1rem' }}>Category</th>
                <th style={{ padding: '1rem' }}>Price</th>
                <th style={{ padding: '1rem' }}>Stock</th>
                <th style={{ padding: '1rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => (
                <tr key={prod.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '1rem', fontWeight: 700 }}>{prod.name}</td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{prod.category_name}</td>
                  <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
                    ${Number(prod.price).toFixed(2)}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span
                      style={{
                        fontWeight: 800,
                        color: prod.stock_quantity <= 5 ? '#f97316' : '#10b981',
                      }}
                    >
                      {prod.stock_quantity} units
                    </span>
                  </td>
                  <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleRestock(prod, 5)}
                      className="btn btn-outline"
                      style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                    >
                      +5 Stock
                    </button>
                    <button
                      onClick={() => handleDeactivateProduct(prod)}
                      title="Deactivate product"
                      style={{
                        background: '#fef2f2',
                        color: '#dc2626',
                        border: 'none',
                        padding: '0.42rem 0.65rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        /* TAB 3: ADD NEW PRODUCT & CATEGORY */
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* Add Product Form */}
          <form
            onSubmit={handleCreateProduct}
            style={{
              gridColumn: 'span 2',
              background: '#ffffff',
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PlusCircle size={20} color="#4f46e5" />
              Publish New Product
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Studio Condenser Microphone"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-input"
                  value={newProduct.category_id}
                  onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows="3"
                className="form-input"
                placeholder="Highlight key features, materials, and specifications..."
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  placeholder="59.99"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Initial Stock</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={newProduct.stock_quantity}
                  onChange={(e) => setNewProduct({ ...newProduct, stock_quantity: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={newProduct.image_url}
                  onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={creatingProduct}>
              <PlusCircle size={18} />
              {creatingProduct ? 'Publishing...' : 'Publish Product'}
            </button>
          </form>

          {/* Add Category Card */}
          <form
            onSubmit={handleCreateCategory}
            style={{
              background: '#ffffff',
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Tag size={19} color="#ec4899" />
              Create Category
            </h2>

            <div className="form-group">
              <label className="form-label">Category Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Smart Home"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={creatingCategory}>
              {creatingCategory ? 'Adding...' : 'Add Category'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}