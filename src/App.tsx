import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { PosScreen } from './screens/PosScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { AlertsScreen } from './screens/AlertsScreen';
import { SyncScreen } from './screens/SyncScreen';

const MainRouter: React.FC = () => {
  const { isAuthenticated, activeScreen } = useStore();

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <AppShell>
      {activeScreen === 'dashboard' && <DashboardScreen />}
      {activeScreen === 'pos' && <PosScreen />}
      {activeScreen === 'inventory' && <InventoryScreen />}
      {activeScreen === 'alerts' && <AlertsScreen />}
      {activeScreen === 'sync' && <SyncScreen />}
    </AppShell>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MainRouter />
      <ToastContainer />
    </StoreProvider>
  );
}
