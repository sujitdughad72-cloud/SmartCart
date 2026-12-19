import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Search, ShoppingCart, Sun, Moon, Heart, MapPin, LayoutDashboard, Sparkles, ClipboardList, LogIn, LogOut, UserRoundPlus } from 'lucide-react';
import logo from '../assets/logo.svg';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { count } = useCart();
  const wishlist = useWishlist();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [aiMode, setAiMode] = useState(params.get('mode') === 'ai');

  useEffect(() => {
    if (location.pathname === '/') {
      setQuery(params.get('q') || '');
      setAiMode(params.get('mode') === 'ai');
    }
  }, [params, location.pathname]);

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    const nextParams = new URLSearchParams();
    if (q) nextParams.set('q', q);
    if (aiMode) nextParams.set('mode', 'ai');
    const search = nextParams.toString();
    navigate(search ? `/?${search}` : '/');
  };

  const toggleAiMode = () => {
    const nextMode = !aiMode;
    setAiMode(nextMode);
    if (location.pathname === '/') {
      const nextParams = new URLSearchParams(params);
      if (nextMode) nextParams.set('mode', 'ai');
      else nextParams.delete('mode');
      setParams(nextParams);
    }
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" aria-label="SmartCart home">
          <img src={logo} alt="" width="34" height="34" />
          <span className="brand-name">SmartCart</span>
        </Link>

        <form className="nav-search" onSubmit={submit} role="search">
          <input
            type="search"
            placeholder={aiMode ? 'Describe what you’re looking for' : 'Search by product name or brand'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search products"
          />
          <button
            type="button"
            className={`nav-ai-toggle ${aiMode ? 'active' : ''}`}
            onClick={toggleAiMode}
            aria-pressed={aiMode}
            aria-label={aiMode ? 'Switch to normal search' : 'Switch to AI Search'}
            title={aiMode ? 'AI Search is on' : 'Turn on AI Search'}
          >
            <Sparkles size={17} /><span>AI Search</span>
          </button>
          <button type="submit" aria-label="Search"><Search size={20} /></button>
        </form>

        <nav className="nav-actions">
          {isAdmin && <NavLink to="/admin" className="nav-link">
            <LayoutDashboard size={20} /><span className="hide-sm">Admin</span>
          </NavLink>}
          <button className="nav-link" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {user?.role === 'CUSTOMER' ? (
            <>
              <NavLink to="/cart" className="nav-link cart-link" aria-label={`Cart, ${count} items`}>
                <ShoppingCart size={24} />
                <span className={`cart-badge ${count ? 'has' : ''}`} key={count}>{count}</span>
                <span className="hide-sm">Cart</span>
              </NavLink>
              <NavLink to="/wishlist" className="nav-link cart-link" aria-label={`Wishlist, ${wishlist.count} items`}>
                <Heart size={22} />
                <span className={`cart-badge wishlist-badge ${wishlist.count ? 'has' : ''}`}>{wishlist.count}</span>
                <span className="hide-sm">Wishlist</span>
              </NavLink>
              <NavLink to="/addresses" className="nav-link">
                <MapPin size={20} /><span className="hide-sm">Addresses</span>
              </NavLink>
              <NavLink to="/orders" className="nav-link">
                <ClipboardList size={20} /><span className="hide-sm">My Orders</span>
              </NavLink>
            </>
          ) : !user ? (
            <>
              <NavLink to="/login" className="nav-link"><LogIn size={19} /><span className="hide-sm">Sign in</span></NavLink>
              <NavLink to="/register" className="nav-link"><UserRoundPlus size={19} /><span className="hide-sm">Register</span></NavLink>
            </>
          ) : null}
          {user && (
            <>
              <span className="nav-user" title={`${user.username} (${user.role})`}>
                <strong>{user.username}</strong><small>{user.role}</small>
              </span>
              <button className="nav-link" onClick={logout} aria-label="Sign out">
                <LogOut size={19} /><span className="hide-sm">Sign out</span>
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
