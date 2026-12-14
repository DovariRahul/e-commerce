import { useState, useEffect } from 'react';
import { Search, Sparkles } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Load categories once on page mount
  useEffect(() => {
    async function loadCategories() {
      try {
        const { data } = await axiosClient.get('/categories');
        setCategories(data.categories || []);
      } catch (error) {
        console.error('Failed to load categories:', error);
      }
    }
    loadCategories();
  }, []);

  // Re-fetch products whenever category or search changes
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = {};
        if (selectedCategory) params.category = selectedCategory;
        if (searchTerm.trim()) params.search = searchTerm.trim();

        const { data } = await axiosClient.get('/products', { params });
        setProducts(data.items || []);
      } catch (error) {
        console.error('Failed to load products:', error);
      } finally {
        setLoading(false);
      }
    }, 250); // 250ms debounce prevents excessive API calls while typing

    return () => clearTimeout(timer);
  }, [selectedCategory, searchTerm]);

  return (
    <main className="container">
      {/* Vibrant Hero Section */}
      <section className="hero-banner">
        <span className="hero-tag">
          <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
          New Season Arrivals
        </span>
        <h1 className="hero-title">Upgrade Your Setup With Bold, Everyday Gear.</h1>
        <p className="hero-subtitle">
          Curated tech, workspace essentials, and lifestyle picks—backed by live inventory and instant checkout.
        </p>
      </section>

      {/* Category Pills & Search Input */}
      <section className="filter-bar">
        <div className="category-pills">
          <button
            className={`pill-btn ${selectedCategory === '' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('')}
          >
            All Products
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`pill-btn ${selectedCategory === String(cat.id) ? 'active' : ''}`}
              onClick={() => setSelectedCategory(String(cat.id))}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '270px', flex: '0 1 320px' }}>
          <Search
            size={18}
            color="#64748b"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.4rem', borderRadius: '999px' }}
          />
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)', fontWeight: 600 }}>
          Loading storefront catalog...
        </div>
      ) : products.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '4rem 1.5rem',
            background: '#ffffff',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            marginBottom: '4rem',
          }}
        >
          <h3 style={{ marginBottom: '0.5rem' }}>No matching products found</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            Try clearing your search filter or add products via POST /api/products.
          </p>
        </div>
      ) : (
        <section className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </section>
      )}
    </main>
  );
}