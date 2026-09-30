import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../utils/navigation.js';

export const GuestRoute = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="spinner">Verifying session...</div>;
  }

  // If user is already logged in, redirect them to their dashboard
  if (user) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }

  // User is not logged in; allow access to login/register pages
  return <Outlet />;
};