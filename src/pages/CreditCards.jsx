import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { Plus, CreditCard, Trash2, Pencil, Lock, FileText, CalendarDays, RefreshCw, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import InvoiceModal from '@/components/transactions/InvoiceModal';
import { formatCurrency } from '@/utils/finance';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

// IMPORTAÇÕES DO SISTEMA DE ASSINATURA
import { useSubscription } from '@/hooks/useSubscription';
import PremiumWarningBanner from '@/components/PremiumWarningBanner';

const CARD_COLORS = [
  { label: 'Roxo', value: '#8b5cf6' },
  { label: 'Azul', value: '#3b82f6' },
  { label: 'Verde', value: '#10b981' },
  { label: 'Laranja', value: '#f97316' },
  { label: 'Rosa', value: '#ec4899' },
  { label: 'Cinza', value: '#6b7280' },
];

const emptyForm = { name: '', limit_amount: '', closing_day: '', due_day: '', last_four: '', color: '#8b5cf6' };

export default function CreditCards() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  
  // VIGILANTE DE ASSINATURA
  const { isPremium, showWarning, daysRemaining, loading: subLoading } = useSubscription(user?.id);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [selectedCardForInvoice, setSelectedCardForInvoice] = useState(null);

  // Busca Perfil
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  // Busca Cartões
  const { data: cards = [] } = useQuery({
    queryKey: ['credit-cards', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('credit_cards')
        .select('*')
        .eq('user_id', user.id)
        .order('created_date', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && isPremium, // Só busca se for Premium ativo
  });

  // Busca TODAS as transações de crédito para calcular limites e faturas
  const { data: allCreditTransactions = [] } = useQuery({
    queryKey: ['all-credit-transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('credit_card_id, amount, date')
        .eq('user_id', user.id)
        .eq('payment_method', 'credit_card')
        .eq('type', 'expense');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && isPremium, // Só busca se for Premium ativo
  });

  const handleAddCard = () => {
    setShowForm(true);
  };

  const createMutation = useMutation({
    mutationFn: async (cardData) => {
      const { data, error } = await supabase.from('credit_cards').insert([{ ...cardData, user_id: user.id }]).select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['credit-cards'] }); closeForm(); },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase.from('credit_cards').update(data).eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['credit-cards'] }); closeForm(); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('credit_cards').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['credit-cards'] }),
  });

  const openEdit = (card) => {
    setEditing(card);
    setForm({ ...card, limit_amount: card.limit_amount });
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...form,
      limit_amount: parseFloat(form.limit_amount),
      closing_day: parseInt(form.closing_day),
      due_day: parseInt(form.due_day),
    };
    if (editing) updateMutation.mutate({ id: editing.id, data });
    else createMutation.mutate(data);
  };

  // Prevenção de flash de conteúdo enquanto checa o plano
  if (subLoading) {
    return <div className="h-[50vh] flex items-center justify-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin" /></div>;
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader title="Cartões de Crédito" description="Gestão de limites e inteligência de faturas">
        {isPremium && (
          <Button onClick={handleAddCard} className="gap-2 font-medium bg-primary hover:bg-primary/90 text-primary-foreground">
            <Plus className="w-4 h-4" /> Novo Cartão
          </Button>
        )}
      </PageHeader>

      <PremiumWarningBanner daysRemaining={daysRemaining} />

      {/* DIVISÃO DE ÁGUAS DO PLANO PREMIUM */}
      {isPremium ? (
        cards.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card, i) => {
              const today = new Date();
              const currentMonth = today.getMonth();
              const currentYear = today.getFullYear();
              const currentDay = today.getDate();

              let targetMonth = currentMonth;
              let targetYear = currentYear;
              
              if (currentDay >= card.closing_day) {
                targetMonth += 1;
                if (targetMonth > 11) {
                  targetMonth = 0;
                  targetYear += 1;
                }
              }

              const thisCardTxs = allCreditTransactions.filter(t => t.credit_card_id === card.id);
              let currentInvoiceAmount = 0;
              let totalCompromised = 0;

              thisCardTxs.forEach(tx => {
                const txDate = new Date(tx.date);
                const txMonth = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset() * 60000)).getMonth();
                const txYear = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset() * 60000)).getFullYear();
                
                if (txMonth === targetMonth && txYear === targetYear) {
                  currentInvoiceAmount += tx.amount;
                }
                if (txYear > targetYear || (txYear === targetYear && txMonth >= targetMonth)) {
                  totalCompromised += tx.amount;
                }
              });

              const pct = card.limit_amount > 0 ? (totalCompromised / card.limit_amount) * 100 : 0;
              const isCritical = pct >= 95;
              const isWarning = pct >= 80 && !isCritical;
              const availableLimit = Math.max(card.limit_amount - totalCompromised, 0);
              
              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-xl border border-border bg-card overflow-hidden group hover:border-primary/20 transition-all flex flex-col"
                >
                  <div className="p-5 text-white relative overflow-hidden" style={{ backgroundColor: card.color || '#8b5cf6' }}>
                    <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10 -translate-y-8 translate-x-8" style={{ backgroundColor: 'white' }} />
                    <div className="flex items-start justify-between relative">
                      <div>
                        <p className="font-display font-bold text-lg">{card.name}</p>
                        {card.last_four && <p className="text-xs opacity-80 mt-0.5 tracking-wider">•••• {card.last_four}</p>}
                      </div>
                      <CreditCard className="w-6 h-6 opacity-80" />
                    </div>
                    <div className="mt-4 flex items-end justify-between relative">
                      <div>
                        <p className="text-sm opacity-80 mb-0.5">Fatura Atual</p>
                        <p className="text-2xl font-bold">{formatCurrency(currentInvoiceAmount)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs opacity-80 mb-0.5">Limite Disponível</p>
                        <p className="text-sm font-semibold">{formatCurrency(availableLimit)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary/50 p-2.5 rounded-lg border border-border">
                        <CalendarDays className="w-4 h-4 text-primary" />
                        <div className="flex-1 flex justify-between">
                          <span>Fecha dia <strong className="text-foreground">{card.closing_day}</strong></span>
                          <span>Vence dia <strong className="text-foreground">{card.due_day}</strong></span>
                        </div>
                      </div>
                      
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Comprometimento do Limite</span>
                          <span className={cn(isCritical ? 'text-red-400 font-semibold' : isWarning ? 'text-yellow-400' : '')}>
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500",
                              isCritical ? 'bg-red-500' : isWarning ? 'bg-yellow-500' : 'bg-primary'
                            )}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-border mt-auto">
                      <Button variant="default" className="flex-1 gap-2 bg-primary/10 text-primary hover:bg-primary/20" onClick={() => setSelectedCardForInvoice(card)}>
                        <FileText className="w-4 h-4" /> Ver Faturas
                      </Button>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-foreground" onClick={() => openEdit(card)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(card.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={CreditCard} title="Nenhum cartão cadastrado" description="Adicione seus cartões de crédito para iniciar a inteligência de faturas." actionLabel="Adicionar Cartão" onAction={handleAddCard} />
        )
      ) : (
        /* CARD DE VENDAS INTERNO (PLANO VENCIDO OU FREE) */
        <div className="mt-8 rounded-2xl border border-border bg-card p-8 md:p-16 text-center shadow-sm space-y-6 flex flex-col items-center">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
            <Crown className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl md:text-3xl font-display font-bold">Gestão Avançada de Cartões</h2>
            <p className="text-muted-foreground leading-relaxed">
              O monitoramento de comprometimento de limites, cálculo automático e inteligente de faturas (atuais e futuras) e o banco de cartões cadastrados estão protegidos. Faça o upgrade para retomar o controle integrado de crédito.
            </p>
          </div>
          <Button onClick={() => setIsUpgradeOpen(true)} size="lg" className="font-bold gap-2 text-base h-12 px-8">
            <Lock className="w-4 h-4" /> Desbloquear Gestão de Cartões
          </Button>
        </div>
      )}

      <UpgradeDialog isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} featureName="O gerenciamento de múltiplos cartões de crédito" />

      <Dialog open={showForm} onOpenChange={(v) => { if (!v) closeForm(); }}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? 'Editar Cartão' : 'Novo Cartão'}</DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
               Configure os dias exatos para o cálculo automático das faturas.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do Cartão</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex: Nubank, Itaú Visa..." required className="bg-secondary border-border" />
            </div>
            
            <div className="space-y-2">
              <Label>Limite Total (R$)</Label>
              <Input type="number" step="0.01" min="0" value={form.limit_amount} onChange={e => setForm({ ...form, limit_amount: e.target.value })} required className="bg-secondary border-border" />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Dia de Fechamento</Label>
                <Input type="number" min="1" max="31" value={form.closing_day} onChange={e => setForm({ ...form, closing_day: e.target.value })} required className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Dia de Vencimento</Label>
                <Input type="number" min="1" max="31" value={form.due_day} onChange={e => setForm({ ...form, due_day: e.target.value })} required className="bg-secondary border-border" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Últimos 4 dígitos (opcional)</Label>
              <Input maxLength={4} value={form.last_four} onChange={e => setForm({ ...form, last_four: e.target.value })} placeholder="1234" className="bg-secondary border-border" />
            </div>
            <div className="space-y-2">
              <Label>Cor de Identificação</Label>
              <div className="flex gap-2 flex-wrap">
                {CARD_COLORS.map(c => (
                  <button key={c.value} type="button" onClick={() => setForm({ ...form, color: c.value })} className={cn("w-8 h-8 rounded-full transition-all", form.color === c.value ? 'ring-2 ring-offset-2 ring-offset-card ring-white scale-110' : 'opacity-70 hover:opacity-100')} style={{ backgroundColor: c.value }} title={c.label} />
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={closeForm} className="flex-1">Cancelar</Button>
              <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground">
                {editing ? 'Salvar' : 'Adicionar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <InvoiceModal isOpen={!!selectedCardForInvoice} onClose={() => setSelectedCardForInvoice(null)} card={selectedCardForInvoice} />
    </div>
  );
}