import { AuthProvider, useAuth } from '@/context/AuthContext';
import LoginPage from '@/pages/LoginPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import AdminDashboard from '@/pages/AdminDashboard';
import SalonDashboard from '@/pages/SalonDashboard';
import InstallPrompt from '@/components/InstallPrompt';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { session, profile, loading, passwordRecovery } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (passwordRecovery && session) {
    return <ResetPasswordPage />;
  }

  if (!session || !profile) {
    return <LoginPage />;
  }

  if (profile.role === 'admin') {
    return <AdminDashboard />;
  }

  return <SalonDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <InstallPrompt />
    </AuthProvider>
  );
}
