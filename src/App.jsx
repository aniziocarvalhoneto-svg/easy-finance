import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';

import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import LandingPage from '@/pages/LandingPage'; // <-- IMPORTAÇÃO DA LANDING PAGE
import PrivacyPolicy from '@/pages/PrivacyPolicy'; // <-- ADICIONE AQUI
import TermsOfService from '@/pages/TermsOfService'; // <-- ADICIONE AQUI

import AppLayout from '@/components/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import Transactions from '@/pages/Transactions';
import Budgets from '@/pages/Budgets';
import Goals from '@/pages/Goals';
import Debts from '@/pages/Debts';
import Reports from '@/pages/Reports';
import SettingsPage from '@/pages/SettingsPage';
import CreditCards from '@/pages/CreditCards';
import BehavioralProfilePage from '@/pages/BehavioralProfile';
import Upgrade from '@/pages/Upgrade'; 

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0a0f1c]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400 font-medium">Carregando o EasyFinance...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    // Removemos o redirecionamento global do 'auth_required' aqui para que o 
    // React Router assuma o controle e exiba nossa Landing Page e Login livremente.
  }

  return (
    <Routes>
      {/* ROTAS PÚBLICAS */}
      <Route path="/inicio" element={<LandingPage />} />
      <Route path="/privacidade" element={<PrivacyPolicy />} />
      <Route path="/termos" element={<TermsOfService />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      
      {/* ROTAS PROTEGIDAS (O APLICATIVO EM SI) */}
      {/* Se o usuário não estiver logado, o ProtectedRoute agora o direciona para a Landing Page (/inicio) */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/inicio" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/debts" element={<Debts />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/credit-cards" element={<CreditCards />} />
          <Route path="/behavioral-profile" element={<BehavioralProfilePage />} />
          <Route path="/upgrade" element={<Upgrade />} /> 
        </Route>
      </Route>
      
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App;