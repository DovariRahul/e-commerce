import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Sparkles, User, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, cartCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo">
          <span className="brand-icon-box">
            <Sparkles size={20} />
          </span>
          <span>NovaMart</span>
        </Link>

        <nav className="nav-actions">
          <Link to="/" className="nav-link">
            Explore
          </Link>

          <Link to="/cart" className="cart-pill">
            <ShoppingBag size={18} />
            <span>Cart</span>
            <span className="cart-badge">{cartCount}</span>
          </Link>

          {user ? (
            <>
              <span className="nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#0f172a' }}>
                <User size={17} color="#4f46e5" />
                Hi, {user.full_name.split(' ')[0]}
              </span>
              <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.45rem 0.9rem' }}>
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.5rem 1.1rem' }}>
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}