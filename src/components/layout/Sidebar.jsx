import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, ArrowRightLeft, Target,
  BarChart3, CreditCard, Settings, ChevronLeft, ChevronRight,
  LogOut, Crown, Wallet, Brain
} from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { cn } from '@/lib/utils';
import InstallPWA from '@/components/InstallPWA';

// IMPORTAÇÕES DO SISTEMA DE VENDAS E ASSINATURA
import { useSubscription } from '@/hooks/useSubscription';
import UpgradeDialog from '@/components/shared/UpgradeDialog';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/transactions', icon: ArrowRightLeft, label: 'Transações' },
  { path: '/budgets', icon: Wallet, label: 'Orçamentos' },
  { path: '/goals', icon: Target, label: 'Metas' },
  { path: '/credit-cards', icon: CreditCard, label: 'Cartões', premium: true },
  { path: '/debts', icon: CreditCard, label: 'Dívidas', premium: true },
  { path: '/behavioral-profile', icon: Brain, label: 'Meu Perfil', premium: true },
  { path: '/reports', icon: BarChart3, label: 'Relatórios' },
  { path: '/settings', icon: Settings, label: 'Configurações' },
];

export default function Sidebar({ user }) {
  const [collapsed, setCollapsed] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false); // Estado para controlar o modal flutuante
  const location = useLocation();
  const { logout } = useAuth();
  
  // A MÁGICA ACONTECE AQUI: Usando o nosso hook blindado
  const { isPremium } = useSubscription(user?.id);

  return (
    <aside className={cn(
      "fixed left-0 top-0 h-full z-40 flex flex-col border-r border-border bg-card transition-all duration-300",
      collapsed ? "w-[72px]" : "w-[240px]"
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-border">
        <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
          <img
            src="https://media.base44.com/images/public/6a246a3bbac8189db477c532/0cc997952_generated_image.png"
            alt="EasyFinance"
            className="w-full h-full object-contain"
          />
        </div>
        {!collapsed && (
          <span className="font-display font-bold text-lg tracking-tight">
            Easy<span className="text-primary">Finance</span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          const isLocked = item.premium && !isPremium;
          
          const itemContent = (
            <>
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "text-primary")} />
              {!collapsed && (
                <>
                  <span>{item.label}</span>
                  {isLocked && (
                    <Crown className="w-3.5 h-3.5 text-yellow-500 ml-auto" />
                  )}
                </>
              )}
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-primary rounded-r-full" />
              )}
            </>
          );

          const className = cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative w-full text-left",
            isActive 
              ? "bg-primary/10 text-primary" 
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
            isLocked && "opacity-60",
            // MAPEAMENTO DOS SELETORES DO TOUR GUIADO:
            item.path === '/transactions' && "tour-menu-transactions",
            item.path === '/budgets' && "tour-menu-budgets",
            item.path === '/goals' && "tour-menu-goals",
            item.path === '/credit-cards' && "tour-menu-cards",
            item.path === '/debts' && "tour-menu-debts",
            item.path === '/behavioral-profile' && "tour-menu-profile"
          );

          // Se for premium, vira um botão que abre o modal
          if (isLocked) {
            return (
              <button
                key={item.path}
                onClick={() => setIsUpgradeOpen(true)}
                className={className}
              >
                {itemContent}
              </button>
            );
          }

          // Caso contrário, age como um link normal
          return (
            <Link
              key={item.path}
              to={item.path}
              className={className}
            >
              {itemContent}
            </Link>
          );
        })}
      </nav>

      {/* Plan badge */}
      {!collapsed && (
        <div className="mx-3 mb-3 p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="flex items-center gap-2 mb-2">
            {isPremium ? (
              <Crown className="w-4 h-4 text-yellow-500" />
            ) : (
              <div className="w-4 h-4 rounded-full bg-muted-foreground/30" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isPremium ? 'Premium' : 'Free'}
            </span>
          </div>
          {!isPremium && (
            <button 
              onClick={() => setIsUpgradeOpen(true)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-600 transition-colors hover:bg-yellow-500/20"
            >
              Fazer upgrade →
            </button>
          )}
        </div>
      )}

      {/* Collapse, Install & Logout */}
      <div className="border-t border-border p-3 space-y-1">
        
        <InstallPWA collapsed={collapsed} />

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 w-full transition-colors"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          {!collapsed && <span>Recolher</span>}
        </button>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 w-full transition-colors"
        >
          <LogOut className="w-5 h-5" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>

      {/* MODAL DE VENDAS FLUTUANTE */}
      <UpgradeDialog isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} />
    </aside>
  );
}