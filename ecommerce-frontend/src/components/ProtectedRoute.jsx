import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, adminOnly = false, customerOnly = false }) {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if ((adminOnly && !isAdmin) || (customerOnly && user?.role !== 'CUSTOMER')) {
    return <Navigate to="/" replace />;
  }
  return children;
}
