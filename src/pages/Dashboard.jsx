import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase'; 
import { useOutletContext } from 'react-router-dom';
import { format, subMonths, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus, ChevronLeft, ChevronRight, Lock } from 'lucide-react'; // <-- Importei o ícone de cadeado
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/shared/PageHeader';
import BalanceOverview from '@/components/dashboard/BalanceOverview';
import ExpenseChart from '@/components/dashboard/ExpenseChart';
import MonthlyTrend from '@/components/dashboard/MonthlyTrend';
import Rule503020 from '@/components/dashboard/Rule503020';
import TransactionList from '@/components/transactions/TransactionList';
import TransactionForm from '@/components/transactions/TransactionForm';
import { getMonthTransactions, calculateTotals } from '@/utils/finance';
import CreditCardAlerts from '@/components/dashboard/CreditCardAlerts';
import ProfileTipsCard from '@/components/dashboard/ProfileTipsCard';
import useBehavioralProfile from '@/hooks/useBehavioralProfile';
import TourGuide from '@/components/shared/TourGuide';

export default function Dashboard() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showForm, setShowForm] = useState(false);

  // A MÁGICA AQUI: Verifica se o usuário tem um plano ativo
  const isPremium = user?.plan_type && user?.plan_type !== 'free';

  const { data: allTransactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(500);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id, 
  });

  const { data: creditCards = [] } = useQuery({
    queryKey: ['credit-cards', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('credit_cards')
        .select('*')
        .eq('user_id', user.id)
        .order('created_date', { ascending: false })
        .limit(50);
        
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { profile, profileData, isLoading: profileLoading } = useBehavioralProfile(user?.id);

  const monthTransactions = getMonthTransactions(allTransactions, currentMonth);
  const { income: totalIncome, expenses: totalExpenses } = calculateTotals(monthTransactions);

  const caixaTransactions = monthTransactions.filter(
    (t) => !(t.type === 'expense' && t.payment_method === 'credit_card')
  );
  const { income: caixaIncome, expenses: caixaExpenses, balance: caixaBalance } = calculateTotals(caixaTransactions);

  const createMutation = useMutation({
    mutationFn: async (transactionData) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...transactionData, user_id: user.id }])
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setShowForm(false);
    }
  });

  const monthLabel = format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR });
  const displayName = user?.user_metadata?.name?.split(' ')[0] || user?.full_name?.split(' ')[0] || 'usuário';

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      <TourGuide />

      <PageHeader
        title={`Olá, ${displayName} `}
        description="Aqui está o resumo das suas finanças"
      >
        <Button onClick={() => setShowForm(true)} className="tour-new-transaction bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
          <Plus className="w-4 h-4" /> Nova Transação
        </Button>
      </PageHeader>

      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm font-medium capitalize min-w-[160px] text-center">{monthLabel}</span>
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <CreditCardAlerts cards={creditCards} />

      <div className="tour-balance">
        <BalanceOverview income={caixaIncome} expenses={caixaExpenses} balance={caixaBalance} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
        <ExpenseChart transactions={monthTransactions} />
        <MonthlyTrend transactions={allTransactions} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-display font-semibold mb-4">Últimas Transações</h3>
            <TransactionList transactions={monthTransactions.slice(0, 8)} />
          </div>
        </div>
        
        <div className="space-y-4">
          {/* Decisão Estratégica: Você pode manter a Regra 50/30/20 Free ou bloquear também */}
          <Rule503020 income={totalIncome} expenses={totalExpenses} transactions={monthTransactions} />
          
          {/* O BLOQUEIO DO PAYWALL APLICADO AO DOSSIÊ */}
          {isPremium ? (
            <ProfileTipsCard profile={profile} profileData={profileData} isLoading={profileLoading} />
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#0f1524] p-6 text-center shadow-lg flex flex-col items-center justify-center relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500/0 via-amber-500/50 to-emerald-500/0" />
              <Lock className="w-8 h-8 text-amber-500/80 mb-3" />
              <h3 className="text-base font-bold text-white mb-2">Dossiê Executivo Bloqueado</h3>
              <p className="text-xs text-slate-400 mb-5 leading-relaxed">
                Relatórios comportamentais detalhados são exclusivos para membros.
              </p>
              {/* Aqui você pode chamar a função que abre o seu UpgradeDialog */}
              <Button className="w-full bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm h-10">
                Desbloquear Premium
              </Button>
            </div>
          )}
        </div>
      </div>

      <TransactionForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={(data) => createMutation.mutate(data)}
      />
    </div>
  );
}