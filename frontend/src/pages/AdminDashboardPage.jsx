import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  PlusCircle,
  Trash2,
  RotateCcw,
  Pencil,
  X,
  Search,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Tag,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const STATUS_COLORS = {
  pending: { bg: '#fef3c7', text: '#b45309' },
  paid: { bg: '#e0e7ff', text: '#4338ca' },
  shipped: { bg: '#cffafe', text: '#0e7490' },
  delivered: { bg: '#d1fae5', text: '#047857' },
  cancelled: { bg: '#fee2e2', text: '#b91c1c' },
};

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products' | 'create'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');

  // Edit modal state
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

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
        axiosClient.get('/products/admin/all'),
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
    loadDashboardData();
  }, [loadDashboardData]);

  // Update order fulfillment status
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
    const updatedStock = Math.max(0, Number(product.stock_quantity) + delta);
    try {
      await axiosClient.put(`/products/${product.id}`, {
        stock_quantity: updatedStock,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock_quantity: updatedStock } : p))
      );
      showToast('success', `Updated "${product.name}" stock to ${updatedStock} units.`);
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to update stock.');
    }
  };

  // Soft-delete (hide) product
  const handleDeactivateProduct = async (product) => {
    if (!window.confirm(`Hide "${product.name}" from the public storefront?`)) return;
    try {
      await axiosClient.delete(`/products/${product.id}`);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: 0 } : p))
      );
      showToast('success', `"${product.name}" is now hidden from shoppers.`);
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to hide product.');
    }
  };

  // Restore hidden product
  const handleRestoreProduct = async (product) => {
    try {
      await axiosClient.put(`/products/${product.id}`, { is_active: true });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: 1 } : p))
      );
      showToast('success', `"${product.name}" is live on the storefront again.`);
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to restore product.');
    }
  };

  // Save edits from modal
  const openEditModal = (product) => {
    setEditingProduct({
      id: product.id,
      category_id: String(product.category_id),
      name: product.name || '',
      description: product.description || '',
      price: String(product.price),
      stock_quantity: String(product.stock_quantity),
      image_url: product.image_url || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingEdit(true);

    try {
      await axiosClient.put(`/products/${editingProduct.id}`, {
        category_id: Number(editingProduct.category_id),
        name: editingProduct.name.trim(),
        description: editingProduct.description.trim() || null,
        price: Number(editingProduct.price),
        stock_quantity: Number(editingProduct.stock_quantity),
        image_url: editingProduct.image_url.trim() || null,
      });

      await loadDashboardData();
      setEditingProduct(null);
      showToast('success', 'Product changes saved.');
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Could not save product edits.');
    } finally {
      setSavingEdit(false);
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

  // Derived KPI metrics
  const activeProducts = products.filter((p) => Boolean(p.is_active));
  const hiddenCount = products.length - activeProducts.length;
  const lowStockCount = activeProducts.filter((p) => Number(p.stock_quantity) <= 5).length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  // Filtered lists
  const filteredOrders =
    orderStatusFilter === 'all'
      ? orders
      : orders.filter((o) => (o.status || 'pending') === orderStatusFilter);

  const filteredProducts = products.filter((p) => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return true;
    return (
      (p.name || '').toLowerCase().includes(query) ||
      (p.category_name || '').toLowerCase().includes(query)
    );
  });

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

      {/* Toast Banner */}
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
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginTop: '0.35rem' }}>
            <span style={{ fontSize: '1.85rem', fontWeight: 800 }}>{activeProducts.length}</span>
            {hiddenCount > 0 && (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                ({hiddenCount} hidden)
              </span>
            )}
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
        <section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            {['all', 'pending', 'paid', 'shipped', 'delivered', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setOrderStatusFilter(status)}
                className="btn btn-outline"
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.82rem',
                  textTransform: 'capitalize',
                  borderColor: orderStatusFilter === status ? 'var(--primary)' : undefined,
                  background: orderStatusFilter === status ? '#eef2ff' : undefined,
                  color: orderStatusFilter === status ? 'var(--primary)' : undefined,
                }}
              >
                {status}
              </button>
            ))}
          </div>

          <div
            style={{
              background: '#ffffff',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-card)',
              overflowX: 'auto',
            }}
          >
            {filteredOrders.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No orders match the selected filter.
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
                  {filteredOrders.map((order) => {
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
          </div>
        </section>
      ) : activeTab === 'products' ? (
        /* TAB 2: INVENTORY, EDIT & VISIBILITY MANAGEMENT */
        <section>
          <div style={{ position: 'relative', maxWidth: '340px', marginBottom: '1rem' }}>
            <Search
              size={17}
              color="#64748b"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Search by product or category..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              style={{ paddingLeft: '2.35rem', borderRadius: '999px' }}
            />
          </div>

          <div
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
                  <th style={{ padding: '1rem' }}>Visibility</th>
                  <th style={{ padding: '1rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No matching products found.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((prod) => {
                    const isActive = Boolean(prod.is_active);
                    return (
                      <tr
                        key={prod.id}
                        style={{
                          borderBottom: '1px solid var(--border-light)',
                          opacity: isActive ? 1 : 0.65,
                        }}
                      >
                        <td style={{ padding: '1rem', fontWeight: 700 }}>{prod.name}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{prod.category_name}</td>
                        <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
                          ${Number(prod.price).toFixed(2)}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span
                            style={{
                              fontWeight: 800,
                              color: Number(prod.stock_quantity) <= 5 ? '#f97316' : '#10b981',
                            }}
                          >
                            {prod.stock_quantity} units
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span
                            style={{
                              padding: '0.25rem 0.65rem',
                              borderRadius: '999px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              background: isActive ? '#d1fae5' : '#e2e8f0',
                              color: isActive ? '#047857' : '#475569',
                            }}
                          >
                            {isActive ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => openEditModal(prod)}
                            className="btn btn-outline"
                            title="Edit product"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            onClick={() => handleRestock(prod, 5)}
                            className="btn btn-outline"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                          >
                            +5 Stock
                          </button>

                          {isActive ? (
                            <button
                              onClick={() => handleDeactivateProduct(prod)}
                              title="Hide product"
                              style={{
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: 'none',
                                padding: '0.42rem 0.65rem',
                                borderRadius: '8px',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRestoreProduct(prod)}
                              title="Restore product"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                background: '#ecfdf5',
                                color: '#047857',
                                border: 'none',
                                padding: '0.4rem 0.65rem',
                                borderRadius: '8px',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                              }}
                            >
                              <RotateCcw size={14} />
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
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

      {/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div
          onClick={() => setEditingProduct(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 200,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: 'var(--radius-lg)',
              padding: '1.75rem',
              boxShadow: 'var(--shadow-hover)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                Edit Product #{editingProduct.id}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-input"
                  value={editingProduct.category_id}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows="3"
                  className="form-input"
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-input"
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={editingProduct.stock_quantity}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock_quantity: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={editingProduct.image_url}
                  onChange={(e) => setEditingProduct({ ...editingProduct, image_url: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}