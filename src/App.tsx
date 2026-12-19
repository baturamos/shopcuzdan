import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BRAND_NAME } from './config/brand';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/HomePage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { CartPage } from './pages/CartPage';
import { ProfilePage } from './pages/ProfilePage';
import { BankBindPage } from './pages/BankBindPage';
import { DepositPage } from './pages/DepositPage';
import { DepositRecordsPage } from './pages/DepositRecordsPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { WithdrawRecordsPage } from './pages/WithdrawRecordsPage';
import { FundLogsPage } from './pages/FundLogsPage';
import { HelpPage } from './pages/HelpPage';
import { AddressesPage } from './pages/AddressesPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { ChangePayPasswordPage } from './pages/ChangePayPasswordPage';
import { InvitePage } from './pages/InvitePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AdminPage } from './pages/AdminPage';

export const App: React.FC = () => {
  useEffect(() => {
    document.title = `${BRAND_NAME} - E-Ticaret, Sipariş & Cüzdan Platformu`;
  }, []);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Herkese Açık Rotalar */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/admin" element={<AdminPage />} />

            {/* Oturum Gerektiren Kullanıcı Rotaları */}
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <ProtectedRoute>
                  <OrderDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cart"
              element={
                <ProtectedRoute>
                  <CartPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bank-bind"
              element={
                <ProtectedRoute>
                  <BankBindPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/deposit"
              element={
                <ProtectedRoute>
                  <DepositPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/deposit-records"
              element={
                <ProtectedRoute>
                  <DepositRecordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/withdraw"
              element={
                <ProtectedRoute>
                  <WithdrawPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/withdraw-records"
              element={
                <ProtectedRoute>
                  <WithdrawRecordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fund-logs"
              element={
                <ProtectedRoute>
                  <FundLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addresses"
              element={
                <ProtectedRoute>
                  <AddressesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/change-password"
              element={
                <ProtectedRoute>
                  <ChangePasswordPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/change-pay-password"
              element={
                <ProtectedRoute>
                  <ChangePayPasswordPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/invite"
              element={
                <ProtectedRoute>
                  <InvitePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
