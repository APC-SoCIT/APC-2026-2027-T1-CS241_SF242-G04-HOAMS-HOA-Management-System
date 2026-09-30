import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const GuestRoute = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="spinner">Verifying session...</div>;
  }

  // If user is already logged in, redirect them to their dashboard
  if (user) {
    const isStaffOrBoard = user.roles?.some((role) =>
      ['administrative_staff', 'board_member'].includes(role)
    );

    return <Navigate to={isStaffOrBoard ? '/admin-dashboard' : '/resident-dashboard'} replace />;
  }

  // User is not logged in; allow access to login/register pages
  return <Outlet />;
};