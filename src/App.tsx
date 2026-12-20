/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { LanguageProvider } from './context/LanguageContext';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { OrdersScreen } from './components/orders/OrdersScreen';
import { NewOrderScreen } from './components/new-order/NewOrderScreen';
import { KitchenScreen } from './components/kitchen/KitchenScreen';
import { ReservationsScreen } from './components/reservations/ReservationsScreen';
import { StatisticsScreen } from './components/statistics/StatisticsScreen';
import { StockScreen } from './components/stock/StockScreen';
import { UsersScreen } from './components/users/UsersScreen';
import { Toast } from './components/common/Toast';
import { OfflineIndicator } from './components/common/OfflineIndicator';

const MainContent: React.FC = () => {
  const { activeTab } = useRestaurant();

  return (
    <main className="min-h-[calc(100vh-4rem)]">
      {activeTab === 'orders' && <OrdersScreen />}
      {activeTab === 'new-order' && <NewOrderScreen />}
      {activeTab === 'kitchen' && <KitchenScreen />}
      {activeTab === 'reservations' && <ReservationsScreen />}
      {activeTab === 'statistics' && <StatisticsScreen />}
      {activeTab === 'stock' && <StockScreen />}
      {activeTab === 'users' && <UsersScreen />}
    </main>
  );
};

const ProtectedApp: React.FC = () => {
  const { session, profile, role, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-[#5A2E0B]">Loading ALTİNÖRE…</div>;
  if (!session || !profile || !role || profile.must_change_password) return <AuthScreen />;
  return <RestaurantProvider><div className="min-h-screen bg-[#FAF7F2] text-[#381907] font-sans selection:bg-[#D99A2B]/20 selection:text-[#381907]"><Header /><MainContent /><BottomNav /><Toast /><OfflineIndicator /></div></RestaurantProvider>;
};

export default function App() {
 return <LanguageProvider><AuthProvider><ProtectedApp /></AuthProvider></LanguageProvider>;
}
