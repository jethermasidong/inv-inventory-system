import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getToken, subscribeAuthChange } from '../api/http';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const location = useLocation();
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getToken()));

  useEffect(() => {
    setHasToken(Boolean(getToken()));
    return subscribeAuthChange(() => {
      setHasToken(Boolean(getToken()));
    });
  }, []);

  if (!hasToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}