import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import AppShell from './components/AppShell';
import LoadingState from './components/LoadingState';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/user/Dashboard';
import UserClaims from './pages/user/Claims';
import UserPlans from './pages/user/Plans';
import UserNotifications from './pages/user/Notifications';
import AdminDashboard from './pages/admin/Dashboard';
import ClaimsReview from './pages/admin/ClaimsReview';
import FraudAlerts from './pages/admin/FraudAlerts';
import AdminUsers from './pages/admin/Users';
import RiskMap from './pages/RiskMap';

function ProtectedRoute({ adminOnly = false, children }) {
  const { checking, isAuthenticated, isAdmin } = useAuth();

  if (checking) return <LoadingState />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { isAuthenticated, isAdmin, checking } = useAuth();

  if (checking) return <LoadingState />;

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace /> : <Login />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />} />

      <Route path="/" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="claims" element={<UserClaims />} />
        <Route path="plans" element={<UserPlans />} />
        <Route path="notifications" element={<UserNotifications />} />
        <Route path="risk-map" element={<RiskMap />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute adminOnly><AppShell /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="claims" element={<ClaimsReview />} />
        <Route path="fraud-alerts" element={<FraudAlerts />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="risk-map" element={<RiskMap />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
