import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { 
  Plus, Trash2, DollarSign, AlertTriangle, TrendingUp, 
  Layers, ShieldAlert, Calculator, Info, ArrowUpRight, 
  ChevronRight, Activity, Pencil, CheckCircle2, Lock, RefreshCw, CheckSquare, Crown 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import { formatCurrency } from '@/utils/finance';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { differenceInMonths, parseISO } from 'date-fns';

// NOVAS IMPORTAÇÕES DO SISTEMA DE ASSINATURA
import { useSubscription } from '@/hooks/useSubscription';
import PremiumWarningBanner from '@/components/PremiumWarningBanner';

// ============================================================================
// MOTOR MATEMÁTICO DE INFERÊNCIA FINANCEIRA ADVANCED
// ============================================================================

function findImplicitInterestRate(pv, pmt, n) {
  if (!pv || !pmt || !n || pv <= 0 || pmt <= 0 || n <= 0) return 0;
  let low = 0.0001, high = 1.0, tolerance = 0.00001;
  if (pmt * n <= pv) return 0;
  for (let i = 0; i < 100; i++) {
    let mid = (low + high) / 2;
    let pvCalc = pmt * (1 - Math.pow(1 + mid, -n)) / mid;
    if (Math.abs(pvCalc - pv) < tolerance) return mid * 100;
    if (pvCalc > pv) low = mid; else high = mid;
  }
  return low * 100;
}

function calculateRemainingMonths(balance, pmt, monthlyRatePct) {
  const r = (monthlyRatePct || 0) / 100;
  if (r <= 0) return pmt > 0 ? Math.ceil(balance / pmt) : 0;
  if (pmt <= balance * r) return Infinity; 
  const months = -Math.log(1 - (r * balance) / pmt) / Math.log(1 + r);
  return isNaN(months) ? 0 : Math.ceil(months);
}

const emptyForm = {
  creditor: '', title: '', total_amount: '', monthly_payment: '',
  interest_rate: '', cet: '', due_day: '10', total_installments: '',
  paid_installments: '', start_date: '', category: 'consumption', amortization_type: 'fixed',
  warranty: 'none', payment_method: 'boleto', iof_treatment: 'diluted', 
  is_inadimplente: false, is_auto_debit: true
};

export default function Debts() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  
  // VIGILANTE DE ASSINATURA
  const { isPremium, showWarning, daysRemaining, loading: subLoading } = useSubscription(user?.id);

  const [strategy, setStrategy] = useState('avalanche');
  const [showForm, setShowForm] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const [editingDebt, setEditingDebt] = useState(null);
  const [simulationDebt, setSimulationDebt] = useState(null);
  const [extraPayment, setExtraPayment] = useState('');
  const [form, setForm] = useState(emptyForm);
  
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  const { data: debts = [] } = useQuery({
    queryKey: ['debts', user?.id],
    queryFn: async () => (await supabase.from('debts').select('*').eq('user_id', user.id).order('created_at', { ascending: false })).data || [],
    enabled: !!user?.id && isPremium // Só gasta banda buscando os dados se for Premium ativo
  });

  const handleAddDebt = () => {
    closeForm(); 
    setShowForm(true);
  };

  const createMutation = useMutation({
    mutationFn: async (payload) => await supabase.from('debts').insert([payload]),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['debts'] }); closeForm(); }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => await supabase.from('debts').update(payload).eq('id', id).eq('user_id', user.id),
    onSuccess: () => { 
      queryClient.invalidateQueries({ queryKey: ['debts'] }); 
      closeForm(); 
      setSimulationDebt(null); 
      setExtraPayment(''); 
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => await supabase.from('debts').delete().eq('id', id).eq('user_id', user.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['debts'] })
  });

  const payInstallmentMutation = useMutation({
    mutationFn: async (debt) => {
      const currentPaid = debt.calculatedPaid || 0; 
      const newPaid = currentPaid + 1;

      const { error: debtError } = await supabase.from('debts').update({ paid_installments: newPaid }).eq('id', debt.id);
      if (debtError) throw debtError;

      const { error: txError } = await supabase.from('transactions').insert([{
        user_id: user.id,
        description: `Pgto Parcela: ${debt.title}`,
        amount: parseFloat(debt.monthly_payment),
        type: 'expense',
        category: debt.category === 'asset_finance' ? 'Financiamento' : 'Pagamento de Dívida',
        payment_method: debt.payment_method || 'pix',
        date: new Date().toISOString().split('T')[0],
        notes: 'Pagamento manual registrado pela matriz de passivos.'
      }]);
      if (txError) throw txError;

      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    }
  });

  const closeForm = () => {
    setShowForm(false);
    setFormStep(1);
    setEditingDebt(null);
    setForm(emptyForm);
  };

  const openEdit = (debt) => {
    setEditingDebt(debt);
    setForm({
      creditor: debt.creditor || '', title: debt.title || '', total_amount: debt.total_amount || '',
      monthly_payment: debt.monthly_payment || '', interest_rate: debt.interest_rate || '',
      cet: debt.cet || '', due_day: debt.due_day || '10', total_installments: debt.total_installments || '',
      paid_installments: debt.paid_installments ?? '', start_date: debt.start_date || '',
      category: debt.category || 'consumption', amortization_type: debt.amortization_type || 'fixed',
      warranty: debt.warranty || 'none', payment_method: debt.payment_method || 'boleto',
      iof_treatment: debt.iof_treatment || 'diluted', 
      is_inadimplente: debt.is_inadimplente || false,
      is_auto_debit: debt.is_auto_debit ?? true
    });
    setFormStep(1);
    setShowForm(true);
  };

  const handleRenegotiateClick = async (debt) => {
    if (window.confirm(`Deseja transformar a dívida atual de "${debt.title}" em um Novo Acordo/Reparcelamento? O histórico de pagamentos passado será guardado.`)) {
      await supabase.from('debts').update({ status: 'renegotiated' }).eq('id', debt.id);
      
      setForm({
        ...emptyForm,
        creditor: debt.creditor,
        title: `${debt.title} (Acordo)`,
        total_amount: debt.calculatedBalance.toFixed(2),
        category: debt.category,
        is_auto_debit: true
      });
      setFormStep(1);
      setShowForm(true);
      queryClient.invalidateQueries({ queryKey: ['debts'] });
    }
  };

  const processedDebts = debts.map(debt => {
    const pV = parseFloat(debt.total_amount) || 0;
    const pmt = parseFloat(debt.monthly_payment) || 0;
    let rate = parseFloat(debt.interest_rate) || 0;
    let totalInst = parseInt(debt.total_installments) || 0;

    let monthsElapsed = 0;
    if (debt.start_date) {
      monthsElapsed = Math.max(0, differenceInMonths(new Date(), parseISO(debt.start_date)));
    }

    let calculatedPaid = 0;

    if (debt.paid_installments !== null && debt.paid_installments !== undefined) {
      calculatedPaid = parseInt(debt.paid_installments) || 0;
    } else {
      if (debt.is_inadimplente) {
        calculatedPaid = 0; 
      } else if (debt.is_auto_debit !== false) {
        calculatedPaid = monthsElapsed;
      }
    }

    if (totalInst > 0 && calculatedPaid > totalInst) calculatedPaid = totalInst;
    
    if (rate === 0 && pV > 0 && pmt > 0 && totalInst > 0) rate = findImplicitInterestRate(pV, pmt, totalInst);

    let currentBalance = 0;
    if (totalInst > 0) {
      const remainingInst = Math.max(0, totalInst - calculatedPaid);
      if (rate > 0) {
        const r = rate / 100;
        currentBalance = pmt * (1 - Math.pow(1 + r, -remainingInst)) / r;
      } else {
        currentBalance = remainingInst * pmt;
      }
    } else {
      currentBalance = Math.max(0, pV - (calculatedPaid * pmt));
    }

    const advanced = debt.advanced_data || {};
    const extraAmortizations = parseFloat(advanced.extra_amortization) || 0;
    currentBalance = Math.max(0, currentBalance - extraAmortizations);
    if (currentBalance < 0 || debt.status === 'paid_off') currentBalance = 0;

    const totalPaidVal = (calculatedPaid * pmt) + extraAmortizations;
    const remainingMonths = calculateRemainingMonths(currentBalance, pmt, rate);

    return { 
      ...debt, inferredRate: rate, calculatedBalance: currentBalance, 
      remainingMonths, calculatedPaid, totalPaidVal, extraAmortizations 
    };
  });

  const activeDebts = processedDebts.filter(d => d.status !== 'paid_off' && d.status !== 'renegotiated');
  const sortedDebts = [...activeDebts].sort((a, b) => strategy === 'avalanche' ? (b.inferredRate || 0) - (a.inferredRate || 0) : a.calculatedBalance - b.calculatedBalance);

  const income = parseFloat(profile?.anamnesis?.monthlyIncome) || 0;
  const totalDebtBalance = activeDebts.reduce((sum, d) => sum + (d.calculatedBalance || 0), 0);
  const totalMonthlyCommitment = activeDebts.reduce((sum, d) => sum + (parseFloat(d.monthly_payment) || 0), 0);
  const commitmentPct = income > 0 ? (totalMonthlyCommitment / income) * 100 : 0;

  const handleSaveAmortization = () => {
    if (!simulationDebt || !extraPayment) return;
    const val = parseFloat(extraPayment);
    if (val <= 0) return;

    const advanced = simulationDebt.advanced_data || {};
    const newExtra = (parseFloat(advanced.extra_amortization) || 0) + val;
    
    updateMutation.mutate({
      id: simulationDebt.id,
      payload: { advanced_data: { ...advanced, extra_amortization: newExtra } }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const pV = parseFloat(form.total_amount) || 0;
    const pmt = parseFloat(form.monthly_payment) || 0;
    const totalInst = parseInt(form.total_installments) || 0;
    let rate = parseFloat(form.interest_rate) || 0;
    if (rate === 0 && totalInst > 0) rate = findImplicitInterestRate(pV, pmt, totalInst);

    const payload = {
      creditor: form.creditor,
      title: form.title || form.creditor,
      total_amount: pV,
      monthly_payment: pmt,
      interest_rate: rate,
      due_day: parseInt(form.due_day) || 10,
      total_installments: totalInst,
      paid_installments: form.paid_installments !== '' ? parseInt(form.paid_installments) : null,
      start_date: form.start_date || null,
      category: form.category,
      amortization_type: form.amortization_type,
      cet: parseFloat(form.cet) || 0,
      warranty: form.warranty,
      payment_method: form.payment_method,
      iof_treatment: form.iof_treatment,
      is_inadimplente: form.is_inadimplente,
      is_auto_debit: form.is_auto_debit
    };

    if (editingDebt) {
      updateMutation.mutate({ id: editingDebt.id, payload });
    } else {
      createMutation.mutate({ ...payload, user_id: user.id, status: 'active', advanced_data: {} });
    }
  };

  if (subLoading) {
    return <div className="h-[50vh] flex items-center justify-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin" /></div>;
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 bg-background text-foreground">
      <PageHeader title="Engenharia de Passivos" description="Mapeie, simule amortizações e destrua suas dívidas estrategicamente.">
        {/* Esconde o botão se o plano não for premium, pois o usuário não pode interagir */}
        {isPremium && (
          <Button onClick={handleAddDebt} className="gap-2 font-semibold bg-primary text-primary-foreground">
            <Plus className="w-4 h-4" /> Registrar Passivo
          </Button>
        )}
      </PageHeader>

      <PremiumWarningBanner daysRemaining={daysRemaining} />

      {/* DIVISÃO DE ÁGUAS DO PLANO */}
      {isPremium ? (
        <>
          {activeDebts.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5"><ShieldAlert className="w-4 h-4 text-red-500" /> Saldo Consolidado</p>
                  <p className="text-3xl lg:text-4xl font-display font-black text-red-400">{formatCurrency(totalDebtBalance)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Activity className="w-4 h-4 text-primary" /> Comprometimento</p>
                    <span className="text-sm font-semibold text-muted-foreground">{formatCurrency(totalMonthlyCommitment)}/mês</span>
                  </div>
                  <p className={cn("text-3xl lg:text-4xl font-display font-black", commitmentPct > 30 ? "text-red-500" : commitmentPct > 20 ? "text-yellow-500" : "text-emerald-500")}>
                    {commitmentPct.toFixed(1)}%
                  </p>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full", commitmentPct > 30 ? "bg-red-500" : "bg-primary")} style={{ width: `${Math.min(commitmentPct, 100)}%` }} />
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col justify-center">
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5"><Layers className="w-4 h-4 text-purple-500" /> Estratégia de Ataque</p>
                  <div className="grid grid-cols-2 gap-2 bg-secondary p-1 rounded-xl border border-border">
                    <button onClick={() => setStrategy('avalanche')} className={cn("text-sm py-2.5 font-semibold rounded-lg transition-all", strategy === 'avalanche' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>Avalanche (Juros)</button>
                    <button onClick={() => setStrategy('snowball')} className={cn("text-sm py-2.5 font-semibold rounded-lg transition-all", strategy === 'snowball' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>Bola de Neve</button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-base font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2"><Calculator className="w-5 h-5"/> Matriz de Execução Estratégica</h3>
                <div className="grid grid-cols-1 gap-4">
                  {sortedDebts.map((debt, i) => {
                    const progressPct = parseFloat(debt.total_amount) > 0 ? ((parseFloat(debt.total_amount) - debt.calculatedBalance) / parseFloat(debt.total_amount)) * 100 : 0;
                    const canPayInstallment = debt.calculatedPaid < (parseInt(debt.total_installments) || Infinity);

                    return (
                      <motion.div key={debt.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("rounded-xl border bg-card p-5 group hover:border-border transition-all", debt.is_inadimplente ? "border-red-500/30 shadow-sm" : "border-border")}>
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-display font-bold text-lg text-foreground">{debt.title}</h4>
                              
                              <Badge variant="secondary" className="text-xs font-bold uppercase tracking-wider">
                                {debt.category === 'consumption' ? 'Consumo' : debt.category === 'structured' ? 'Estruturado' : debt.category === 'asset_finance' ? 'Financiamento' : debt.category === 'informal' ? 'Amigos/Parentes' : debt.category === 'none' ? 'Nenhum' : 'Sobrevivência'}
                              </Badge>
                              {debt.is_inadimplente && <Badge className="bg-red-500/20 text-red-400 border-none text-xs font-bold">Inadimplente (Relógio Congelado)</Badge>}
                              {debt.is_auto_debit && !debt.is_inadimplente && <Badge className="bg-blue-500/10 text-blue-400 border-none text-xs font-bold">Débito Automático</Badge>}
                              
                              {debt.inferredRate > 7 && <Badge className="bg-red-500/10 text-red-400 border-none text-xs font-bold">Juros Altos</Badge>}
                              {debt.extraAmortizations > 0 && <Badge className="bg-emerald-500/10 text-emerald-400 border-none text-xs font-bold flex gap-1 items-center"><TrendingUp className="w-3.5 h-3.5"/> Amortizado</Badge>}
                              {i === 0 && <Badge className="bg-primary/20 text-primary border-none text-xs font-bold flex items-center gap-1"><ArrowUpRight className="w-3.5 h-3.5"/> Atacar Primeiro</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">Credor: <span className="text-foreground font-medium">{debt.creditor}</span> • Taxa: <span className="text-foreground font-semibold">{debt.inferredRate.toFixed(1)}% a.m.</span></p>
                            <p className="text-sm text-emerald-400 font-medium">✓ {debt.calculatedPaid} parcelas pagas {debt.extraAmortizations > 0 ? ` + ${formatCurrency(debt.extraAmortizations)} injetados.` : ''}</p>
                          </div>

                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="text-sm font-semibold text-muted-foreground uppercase">Saldo Devedor Atual</p>
                              <p className="text-xl md:text-2xl font-black text-foreground">{formatCurrency(debt.calculatedBalance)}</p>
                              <p className="text-xs md:text-sm text-muted-foreground mt-0.5">Parcela: {formatCurrency(debt.monthly_payment)} • Restam ~{debt.remainingMonths} meses</p>
                            </div>
                            
                            <div className="flex items-center gap-1">
                              {canPayInstallment && (
                                <Button size="icon" variant="ghost" onClick={() => payInstallmentMutation.mutate(debt)} disabled={payInstallmentMutation.isPending} className="h-10 w-10 text-blue-400 hover:text-blue-500 hover:bg-blue-500/10" title="Dar Baixa na Parcela (Manual)"><CheckSquare className="w-5 h-5" /></Button>
                              )}

                              <Button size="icon" variant="ghost" onClick={() => setSimulationDebt(debt)} className="h-10 w-10 text-emerald-400 hover:text-emerald-500 hover:bg-emerald-500/10" title="Amortizar Extra"><DollarSign className="w-5 h-5" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => handleRenegotiateClick(debt)} className="h-10 w-10 text-purple-400 hover:text-purple-500 hover:bg-purple-500/10" title="Fazer Acordo/Reparcelar"><RefreshCw className="w-5 h-5" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => openEdit(debt)} className="h-10 w-10 opacity-100 lg:opacity-0 group-hover:opacity-100 hover:text-primary transition-opacity"><Pencil className="w-4 h-4" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(debt.id)} className="h-10 w-10 opacity-100 lg:opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"><Trash2 className="w-4 h-4" /></Button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 pt-4 border-t border-border/40 space-y-2">
                          <div className="flex flex-col md:flex-row md:justify-between text-xs md:text-sm text-muted-foreground gap-1">
                            <span>Capital Desembolsado: <span className="text-foreground font-semibold">{formatCurrency(debt.totalPaidVal)}</span></span>
                            <span>Contrato Original: {formatCurrency(debt.total_amount)}</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${Math.min(Math.max(progressPct, 0), 100)}%` }} />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeDebts.length === 0 && <EmptyState icon={Calculator} title="Nenhum passivo financeiro registrado" description="Cadastre seus passivos para iniciar a inteligência de amortização." actionLabel="Registrar Passivo" onAction={handleAddDebt} />}
        </>
      ) : (
        /* CARD DE VENDAS INTERNO (PLANO VENCIDO OU FREE) */
        <div className="mt-8 rounded-2xl border border-border bg-card p-8 md:p-16 text-center shadow-sm space-y-6 flex flex-col items-center">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
            <Crown className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl md:text-3xl font-display font-bold">Engenharia de Passivos Premium</h2>
            <p className="text-muted-foreground leading-relaxed">
              O mapeamento estratégico, o simulador de amortizações extras baseados nas metodologias Avalanche e Bola de Neve, e todos os seus históricos de passivos estão guardados em segurança. Faça o upgrade para reativar o painel matemático.
            </p>
          </div>
          <Button onClick={() => setIsUpgradeOpen(true)} size="lg" className="font-bold gap-2 text-base h-12 px-8">
            <Lock className="w-4 h-4" /> Desbloquear Engenharia de Passivos
          </Button>
        </div>
      )}

      <UpgradeDialog isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} featureName="A Engenharia de Passivos Ilimitada" />

      {/* MODAL SIMULADOR E SALVAMENTO DE AMORTIZAÇÃO */}
      <Dialog open={!!simulationDebt} onOpenChange={() => { setSimulationDebt(null); setExtraPayment(''); }}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Central de Amortização Extra</DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">Aportes extras abatem 100% do saldo devedor principal de trás para frente, eliminando juros futuros.</DialogDescription>
          </DialogHeader>
          {simulationDebt && (
            <div className="space-y-5 pt-2">
              <div className="p-4 bg-secondary rounded-xl text-sm space-y-2 border border-border/60">
                <div className="flex justify-between"><span className="text-muted-foreground">Passivo:</span> <span className="font-semibold">{simulationDebt.title}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Saldo Devedor Atual:</span> <span className="font-semibold">{formatCurrency(simulationDebt.calculatedBalance)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Custo (Juros):</span> <span className="font-semibold text-red-400">{simulationDebt.inferredRate.toFixed(2)}% a.m.</span></div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm">Valor da Amortização (R$)</Label>
                <Input type="number" value={extraPayment} onChange={e => setExtraPayment(e.target.value)} placeholder="0,00" className="bg-secondary text-xl font-bold text-emerald-400 h-12" />
              </div>

              {parseFloat(extraPayment) > 0 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-4 border border-emerald-500/20 bg-emerald-500/5 rounded-xl text-sm text-emerald-400 space-y-2">
                  <p className="font-bold flex items-center gap-1.5"><Info className="w-4 h-4"/> Impacto Calculado (De trás pra frente):</p>
                  <p>• Meses eliminados do contrato: ~{Math.min(Math.ceil(parseFloat(extraPayment) / parseFloat(simulationDebt.monthly_payment)), simulationDebt.remainingMonths)} meses.</p>
                  <p>• Economia de juros futuros: {formatCurrency(parseFloat(extraPayment) * ((simulationDebt.inferredRate / 100) * simulationDebt.remainingMonths))}</p>
                </motion.div>
              )}
              <div className="flex gap-3 pt-3">
                <Button variant="outline" onClick={() => setSimulationDebt(null)} className="flex-1 h-11 text-base">Cancelar</Button>
                <Button onClick={handleSaveAmortization} disabled={updateMutation.isPending || !extraPayment} className="flex-1 h-11 text-base bg-emerald-500 hover:bg-emerald-600 text-white font-semibold">
                  {updateMutation.isPending ? 'Salvando...' : 'Amortizar'} <CheckCircle2 className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL FORMULÁRIO (CRIAR E EDITAR) */}
      <Dialog open={showForm} onOpenChange={closeForm}>
        <DialogContent className="sm:max-w-lg bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{editingDebt ? 'Editar Passivo' : `Mapeamento • Passo ${formStep} de 2`}</DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">Insira os dados conhecidos para estruturação matemática do Agente.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 mt-2">
            
            {formStep === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-sm">Credor / Instituição</Label><Input required value={form.creditor} onChange={e => setForm({...form, creditor: e.target.value})} placeholder="Ex: Nubank, Família" className="bg-secondary h-11 text-base" /></div>
                  <div className="space-y-2"><Label className="text-sm">Apelido da Dívida</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Ex: Empréstimo Pessoal" className="bg-secondary h-11 text-base" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-sm">Valor Total Original (R$)</Label><Input type="number" required value={form.total_amount} onChange={e => setForm({...form, total_amount: e.target.value})} className="bg-secondary h-11 text-base" /></div>
                  <div className="space-y-2"><Label className="text-sm">Valor da Parcela Mensal (R$)</Label><Input type="number" required value={form.monthly_payment} onChange={e => setForm({...form, monthly_payment: e.target.value})} className="bg-secondary h-11 text-base" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Classificação</Label>
                    <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                      <SelectTrigger className="bg-secondary h-11 text-base"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nenhum / Imprevisto Calculado</SelectItem>
                        <SelectItem value="consumption">Consumo</SelectItem>
                        <SelectItem value="structured">Estruturado</SelectItem>
                        <SelectItem value="asset_finance">Financiamento</SelectItem>
                        <SelectItem value="survival">Sobrevivência</SelectItem>
                        <SelectItem value="informal">Amigos e Parentes (Informal)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Dia de Vencimento</Label>
                    <Input type="number" min="1" max="31" value={form.due_day} onChange={e => setForm({...form, due_day: e.target.value})} className="bg-secondary h-11 text-base" />
                  </div>
                </div>
                <Button type="button" onClick={() => setFormStep(2)} className="w-full h-12 text-base font-semibold mt-2">Avançar Configurações <ChevronRight className="w-5 h-5 ml-2"/></Button>
              </motion.div>
            )}

            {formStep === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-sm">Data de Início (Contratação)</Label><Input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="bg-secondary h-11 text-base" /></div>
                  <div className="space-y-2"><Label className="text-sm">Nº Total de Parcelas</Label><Input type="number" value={form.total_installments} onChange={e => setForm({...form, total_installments: e.target.value})} className="bg-secondary h-11 text-base" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Taxa de Juros (% a.m.)</Label>
                    <Input type="number" step="0.01" value={form.interest_rate} onChange={e => setForm({...form, interest_rate: e.target.value})} className="bg-secondary h-11 text-base" placeholder="Deixe em branco p/ Automático" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Parcelas Pagas</Label>
                    <Input type="number" value={form.paid_installments} onChange={e => setForm({...form, paid_installments: e.target.value})} className="bg-secondary h-11 text-base" placeholder="Ex: 45" />
                  </div>
                </div>

                <div className="p-4 bg-secondary/40 border border-border rounded-xl space-y-4 mt-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-semibold cursor-pointer">Débito em Conta (Automático)</Label>
                      <p className="text-xs text-muted-foreground">Informativo visual (Requer lançamento manual).</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={form.is_auto_debit} 
                      onChange={e => setForm({...form, is_auto_debit: e.target.checked})}
                      className="w-5 h-5 rounded cursor-pointer accent-primary" 
                    />
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border/40">
                    <div className="space-y-1">
                      <Label className="text-sm font-semibold text-red-400 cursor-pointer">Marcar como Inadimplente</Label>
                      <p className="text-xs text-muted-foreground">Adiciona um rótulo visual de alerta na dívida.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={form.is_inadimplente} 
                      onChange={e => setForm({...form, is_inadimplente: e.target.checked})}
                      className="w-5 h-5 rounded cursor-pointer accent-red-500" 
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-3">
                  <Button type="button" variant="outline" onClick={() => setFormStep(1)} className="w-1/3 h-12 text-base font-semibold">Voltar</Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="flex-1 h-12 text-base bg-primary text-primary-foreground font-bold">
                    {(createMutation.isPending || updateMutation.isPending) ? 'Processando...' : (editingDebt ? 'Atualizar Dívida' : 'Concluir Mapeamento')}
                  </Button>
                </div>
              </motion.div>
            )}

          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}