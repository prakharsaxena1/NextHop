import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar.jsx';
import Dashboard from './components/dashboard/Dashboard.jsx';
import ActionCentre from './components/action-centre/ActionCentre.jsx';
import TargetsPage from './components/targets/TargetsPage.jsx';
import SettingsPage from './components/settings/SettingsPage.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-area">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/actions" element={<ActionCentre />} />
          <Route path="/targets" element={<TargetsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}