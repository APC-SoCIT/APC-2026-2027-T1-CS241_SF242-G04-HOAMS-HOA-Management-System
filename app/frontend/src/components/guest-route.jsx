import { Navigate, Outlet } from 'react-router-dom';
import LoadingScreen from "#components/ui/loading-screen";
import { useAuth } from '#contexts/AuthContext';
import { getDashboardPath } from '#utils/navigation';

export const GuestRoute = () => {
  const { user, isLoading } = useAuth();

  // Session confirmed and the user is already logged in: send them to their dashboard
  if (!isLoading && user) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }

  // Guest pages don't need any user data, so the requested page renders right away.
  // While the session check runs, a blocking overlay sits on top of it.
  return (
    <>
      <Outlet />
      {isLoading && <LoadingScreen />}
    </>
  );
};