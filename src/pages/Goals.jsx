import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { Plus, Target, Trash2, TrendingUp, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import { formatCurrency } from '@/utils/finance';
import { differenceInDays, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const timeframeLabels = { short: 'Curto Prazo', medium: 'Médio Prazo', long: 'Longo Prazo' };

export default function Goals() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  
  const [showForm, setShowForm] = useState(false);
  const [showDeposit, setShowDeposit] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [isExternalDeposit, setIsExternalDeposit] = useState(false); // NOVO ESTADO: Controle de Aporte Externo

  const [form, setForm] = useState({
    title: '', target_amount: '', deadline: '', timeframe: 'short', current_amount: 0
  });

  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  const isFree = profile?.plan_type === 'free';
  const hasReachedLimit = isFree && goals.length >= 1;

  const handleAddGoal = () => {
    if (hasReachedLimit) {
      setIsUpgradeOpen(true);
    } else {
      setShowForm(true);
    }
  };

  const createMutation = useMutation({
    mutationFn: async (goalData) => {
      const { data, error } = await supabase
        .from('goals')
        .insert([{ ...goalData, user_id: user.id, status: 'active' }])
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowForm(false);
      setForm({ title: '', target_amount: '', deadline: '', timeframe: 'short', current_amount: 0 });
    },
  });

  // MUTAÇÃO ATUALIZADA: Controle Dinâmico do Fluxo de Caixa
  const depositMutation = useMutation({
    mutationFn: async ({ goalId, newAmount, status, depositValue, goalTitle, isExternal }) => {
      // 1. Atualiza o saldo da meta (Isso sempre acontece)
      const { error: goalError } = await supabase
        .from('goals')
        .update({ current_amount: newAmount, status })
        .eq('id', goalId)
        .eq('user_id', user.id);
      if (goalError) throw goalError;

      // 2. Condicional: Se NÃO for um aporte externo, debita do caixa.
      if (!isExternal) {
        const { error: txError } = await supabase
          .from('transactions')
          .insert([{
            user_id: user.id,
            description: `Depósito na meta: ${goalTitle}`,
            amount: depositValue,
            type: 'expense',
            category: 'Investimentos', 
            payment_method: 'pix', 
            date: new Date().toISOString().split('T')[0],
            notes: 'Valor separado para meta financeira.'
          }]);
        if (txError) throw txError;
      }

      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] }); // Atualiza o Dashboard
      setShowDeposit(null);
      setDepositAmount('');
      setIsExternalDeposit(false); // Reseta o checkbox para a próxima vez
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('goals').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({ ...form, target_amount: parseFloat(form.target_amount) });
  };

  const handleDeposit = () => {
    if (!showDeposit || !depositAmount) return;
    const depositValue = parseFloat(depositAmount);
    const newAmount = (showDeposit.current_amount || 0) + depositValue;
    const status = newAmount >= showDeposit.target_amount ? 'completed' : 'active';
    
    depositMutation.mutate({ 
      goalId: showDeposit.id, 
      newAmount, 
      status, 
      depositValue, 
      goalTitle: showDeposit.title,
      isExternal: isExternalDeposit // Passa a decisão do usuário para a mutação
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <PageHeader title="Metas Financeiras" description="Planeje e acompanhe seus objetivos">
        <Button 
          onClick={handleAddGoal} 
          variant={hasReachedLimit ? "outline" : "default"} 
          className={cn("gap-2 font-medium", !hasReachedLimit && "bg-primary hover:bg-primary/90 text-primary-foreground")}
        >
          {hasReachedLimit ? <Lock className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4" />} 
          {hasReachedLimit ? "Desbloquear Metas Ilimitadas" : "Nova Meta"}
        </Button>
      </PageHeader>

      {goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((goal, i) => {
            const pct = goal.target_amount > 0 ? ((goal.current_amount || 0) / goal.target_amount) * 100 : 0;
            const daysLeft = goal.deadline ? differenceInDays(parseISO(goal.deadline), new Date()) : null;
            const isCompleted = goal.status === 'completed';

            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  "rounded-xl border bg-card p-5 group hover:border-primary/20 transition-all flex flex-col",
                  isCompleted ? "border-emerald-500/30" : "border-border"
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-display font-semibold">{goal.title}</p>
                    <span className="text-xs text-muted-foreground px-2 py-0.5 rounded bg-secondary inline-block mt-1">
                      {timeframeLabels[goal.timeframe]}
                    </span>
                  </div>
                  <Button
                    size="icon" variant="ghost"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 hover:text-destructive"
                    onClick={() => { if(window.confirm('Excluir esta meta? (O dinheiro depositado não será devolvido ao saldo do Dashboard)')) deleteMutation.mutate(goal.id) }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="space-y-2 mb-4 flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{formatCurrency(goal.current_amount || 0)}</span>
                    <span className="font-medium">{formatCurrency(goal.target_amount)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700",
                        isCompleted ? "bg-emerald-500" : "bg-primary"
                      )}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{pct.toFixed(0)}%</span>
                    {daysLeft !== null && (
                      <span className={daysLeft < 0 ? "text-red-400 font-medium" : ""}>
                        {daysLeft < 0 ? "Atrasada" : `${daysLeft} dias restantes`}
                      </span>
                    )}
                  </div>
                </div>

                {!isCompleted && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2 mt-auto hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                    onClick={() => setShowDeposit(goal)}
                  >
                    <TrendingUp className="w-3.5 h-3.5" /> Depositar
                  </Button>
                )}
                {isCompleted && (
                  <div className="text-center text-xs text-emerald-400 font-medium py-1.5 mt-auto">
                    ✓ Meta alcançada!
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Target}
          title="Nenhuma meta definida"
          description="Crie metas financeiras para alcançar seus objetivos."
          actionLabel="Criar Meta"
          onAction={handleAddGoal}
        />
      )}

      <UpgradeDialog 
        isOpen={isUpgradeOpen} 
        onClose={() => setIsUpgradeOpen(false)} 
        featureName="O acompanhamento de múltiplas metas financeiras"
      />

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Nova Meta</DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
               Estabeleça seu objetivo e acompanhe sua evolução.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Título</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Viagem, Emergência..." required className="bg-secondary border-border" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Valor Alvo (R$)</Label>
                <Input type="number" step="0.01" min="0" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} required className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Prazo</Label>
                <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} required className="bg-secondary border-border" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tipo de Meta</Label>
              <Select value={form.timeframe} onValueChange={(v) => setForm({ ...form, timeframe: v })}>
                <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Curto Prazo (até 1 ano)</SelectItem>
                  <SelectItem value="medium">Médio Prazo (1-3 anos)</SelectItem>
                  <SelectItem value="long">Longo Prazo (3+ anos)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancelar</Button>
              <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground">Criar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showDeposit} onOpenChange={(v) => { if(!v) { setShowDeposit(null); setIsExternalDeposit(false); } }}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Depositar em "{showDeposit?.title}"</DialogTitle>
             <DialogDescription className="text-muted-foreground text-sm">
               Adicione fundos para acelerar o progresso da sua meta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Valor a Guardar (R$)</Label>
              <Input 
                type="number" 
                step="0.01" 
                min="0" 
                value={depositAmount} 
                onChange={(e) => setDepositAmount(e.target.value)} 
                className="bg-secondary border-border text-lg font-medium" 
                autoFocus
              />
            </div>
            
            {/* CAIXA DE CONTROLE: APORTE EXTERNO */}
            <div className="p-3 bg-secondary/40 border border-border rounded-xl flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold cursor-pointer">Aporte Externo</Label>
                <p className="text-xs text-muted-foreground leading-tight">
                  Marque se este valor veio de fora e <span className="text-foreground font-medium">NÃO</span> deve ser descontado do seu Saldo Atual.
                </p>
              </div>
              <input 
                type="checkbox" 
                checked={isExternalDeposit} 
                onChange={e => setIsExternalDeposit(e.target.checked)}
                className="w-5 h-5 rounded cursor-pointer accent-primary ml-3" 
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => { setShowDeposit(null); setIsExternalDeposit(false); }} className="flex-1">Cancelar</Button>
              <Button onClick={handleDeposit} disabled={depositMutation.isPending} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground">
                {depositMutation.isPending ? 'Processando...' : 'Depositar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}