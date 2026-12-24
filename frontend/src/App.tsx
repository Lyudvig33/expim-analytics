import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { OperationsPage } from './pages/operations/OperationsPage';
import { InventoryPage } from './pages/inventory/InventoryPage';
import { IntegrationsPage } from './pages/integrations/IntegrationsPage';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/operations" element={<OperationsPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/integrations" element={<IntegrationsPage />} />
      </Route>
    </Routes>
  );
}
