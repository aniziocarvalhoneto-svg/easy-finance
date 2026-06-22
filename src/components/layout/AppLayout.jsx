import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext'; 
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';

export default function AppLayout() {
  const { user } = useAuth();

  // MOTOR DE PERSISTÊNCIA DO TEMA
  useEffect(() => {
    const savedTheme = localStorage.getItem('easyfinance-theme');
    
    // Se o usuário salvou explicitamente como 'light', removemos a classe dark.
    // Caso contrário (se for 'dark' ou se for o primeiro acesso), garantimos o dark ativado.
    if (savedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:block z-50">
        <Sidebar user={user} />
      </div>

      {/* Main content */}
      <main className="md:ml-[240px] pb-20 md:pb-0 min-h-screen flex flex-col">
        {/* O conteúdo do Dashboard agora carrega livremente */}
        <div className="flex-1">
          <Outlet context={{ user }} />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  );
}