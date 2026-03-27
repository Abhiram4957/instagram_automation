import { Routes, Route, Navigate } from 'react-router-dom';

import { AppShell } from './components/AppShell';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { StudioPage } from './pages/StudioPage';
import { ActivityPage } from './pages/ActivityPage';
import { AuthGate } from './providers/AuthProvider';
import { useAppAuth } from './providers/auth-context';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="rounded-shell border border-slate/10 bg-white/80 px-8 py-6 text-center shadow-float">
        <p className="font-display text-2xl text-ink">Loading InstaFlow AI</p>
        <p className="mt-2 text-sm text-slate/70">Preparing your content workspace.</p>
      </div>
    </div>
  );
}

export default function App() {
  const auth = useAppAuth();

  if (!auth.isLoaded) {
    return <LoadingScreen />;
  }

  return (
    <AuthGate>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/activity" element={<ActivityPage />} />
        </Route>
      </Routes>
    </AuthGate>
  );
}
