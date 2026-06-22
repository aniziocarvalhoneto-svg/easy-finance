import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { format, subMonths, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus, Trash2, Wallet, Lock, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import { CATEGORIES, formatCurrency, getCategoryInfo, getMonthTransactions } from '@/utils/finance';
import { cn } from '@/lib/utils';

export default function Budgets() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  
  // Controle de Navegação de Meses
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).toISOString().split('T')[0];
  const currentMonthFilter = format(currentMonth, 'yyyy-MM');
  const monthLabel = format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR });
  
  const [form, setForm] = useState({ category: '', limit_amount: '', month: startOfMonth });

  // Sincroniza a data do formulário sempre que o usuário trocar de mês na tela
  useEffect(() => {
    setForm(prev => ({ ...prev, month: startOfMonth }));
  }, [startOfMonth]);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  const monthBudgets = budgets.filter(b => b.month.substring(0, 7) === currentMonthFilter);
  const monthTx = getMonthTransactions(transactions, currentMonth);

  const isFree = profile?.plan_type === 'free';
  const hasReachedLimit = isFree && monthBudgets.length >= 1;

  const handleAddBudget = () => {
    if (hasReachedLimit) {
      setIsUpgradeOpen(true);
    } else {
      setShowForm(true);
    }
  };

  const createMutation = useMutation({
    mutationFn: async (budgetData) => {
      const { data, error } = await supabase
        .from('budgets')
        .insert([{ 
            user_id: user.id,
            category: budgetData.category,
            amount: budgetData.limit_amount,
            month: budgetData.month 
        }])
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setShowForm(false);
      setForm({ category: '', limit_amount: '', month: startOfMonth });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('budgets').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({ ...form, limit_amount: parseFloat(form.limit_amount) });
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <PageHeader title="Orçamentos" description="Defina limites de gastos por categoria">
        <Button 
          onClick={handleAddBudget} 
          variant={hasReachedLimit ? "outline" : "default"} 
          className={cn("gap-2 font-medium", !hasReachedLimit && "bg-primary hover:bg-primary/90 text-primary-foreground")}
        >
          {hasReachedLimit ? <Lock className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4" />} 
          {hasReachedLimit ? "Desbloquear Orçamentos Ilimitados" : "Novo Orçamento"}
        </Button>
      </PageHeader>

      {/* Navegação de Meses */}
      <div className="flex items-center justify-between bg-card border border-border rounded-xl p-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-lg font-semibold capitalize">{monthLabel}</h2>
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {monthBudgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {monthBudgets.map(budget => {
            const cat = getCategoryInfo(budget.category);
            const spent = monthTx
              .filter(t => t.type === 'expense' && t.category === budget.category)
              .reduce((s, t) => s + Math.abs(t.amount), 0);
            
            const limit = parseFloat(budget.amount);
            const pct = limit > 0 ? (spent / limit) * 100 : 0;
            const overBudget = pct > 100;

            return (
              <div key={budget.id} className="rounded-xl border border-border bg-card p-5 group hover:border-primary/20 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: cat.color + '20' }}>
                      <Wallet className="w-5 h-5" style={{ color: cat.color }} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{cat.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(spent)} de {formatCurrency(limit)}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
                    onClick={() => deleteMutation.mutate(budget.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700",
                        overBudget ? "bg-red-500" : pct > 80 ? "bg-yellow-500" : "bg-primary"
                      )}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className={cn(
                      overBudget ? "text-red-400 font-semibold" : "text-muted-foreground"
                    )}>
                      {pct.toFixed(0)}% utilizado
                    </span>
                    <span className="text-muted-foreground">
                      Restante: {formatCurrency(Math.max(limit - spent, 0))}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Wallet}
          title={`Nenhum orçamento para ${monthLabel.split(' ')[0]}`}
          description="Crie orçamentos mensais para controlar seus gastos por categoria neste mês."
          actionLabel="Criar Orçamento"
          onAction={handleAddBudget}
        />
      )}

      <UpgradeDialog 
        isOpen={isUpgradeOpen} 
        onClose={() => setIsUpgradeOpen(false)} 
        featureName="O planejamento de múltiplos orçamentos por categoria"
      />

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Novo Orçamento</DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
               Estabeleça um teto de gastos para evitar surpresas no fim do mês.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="bg-secondary border-border">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.expense.map(c => (
                    <SelectItem key={c.value} value={c.value}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Limite Mensal (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.limit_amount}
                onChange={(e) => setForm({ ...form, limit_amount: e.target.value })}
                placeholder="0,00"
                required
                className="bg-secondary border-border"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancelar</Button>
              <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground">Criar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}