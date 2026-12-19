import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user, isAdmin } = useAuth();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <strong>SmartCart</strong>
          <span>Shop Smarter with AI</span>
          <small>Designed &amp; Developed by Sujit Dughad</small>
        </div>
        <div className="footer-links">
          <p>© {new Date().getFullYear()} SmartCart. Prices in Indian Rupees (₹).</p>
          <p>
            <Link to="/">Shop</Link>
            {isAdmin && <> · <Link to="/admin">Admin</Link></>}
            {user?.role === 'CUSTOMER' && <> · <Link to="/cart">Cart</Link></>}
          </p>
        </div>
      </div>
    </footer>
  );
}
