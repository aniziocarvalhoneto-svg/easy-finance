import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { 
  BrainCircuit, ShieldAlert, Activity, Target, PieChart, Briefcase, 
  LineChart, Globe, User, Zap, AlertTriangle, CheckCircle2, 
  Lock, Scale, ChevronRight, Compass, Crosshair, TrendingUp, 
  ShoppingCart, FileText, CheckCircle, Info, Crown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import { formatCurrency, getMonthTransactions } from '@/utils/finance';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// IMPORTAÇÕES DO SISTEMA DE ASSINATURA
import { useSubscription } from '@/hooks/useSubscription';
import PremiumWarningBanner from '@/components/PremiumWarningBanner';

// ============================================================================
// DADOS ESTÁTICOS DO QUIZ COMPORTAMENTAL
// ============================================================================
const LOCAL_PROFILES = {
  impulsive_spender: { label: 'Gastador Impulsivo', icon: ShoppingCart, color: 'text-red-500', bgColor: 'bg-red-500/10', borderColor: 'border-red-500/20' },
  anxious_saver: { label: 'Poupador Ansioso', icon: Lock, color: 'text-blue-500', bgColor: 'bg-blue-500/10', borderColor: 'border-blue-500/20' },
  strategic_investor: { label: 'Investidor Estratégico', icon: LineChart, color: 'text-purple-500', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/20' },
  balanced: { label: 'Equilibrado', icon: Scale, color: 'text-emerald-500', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/20' }
};

const QUIZ_QUESTIONS = [
  { text: 'O que você faz primeiro ao receber sua renda mensal?', options: [{ label: 'Já penso no que comprar ou sair para comemorar', scores: { impulsive: 3, anxious: 0, investor: 0, balanced: 1 } }, { label: 'Guardo na poupança antes de qualquer gasto por segurança', scores: { impulsive: 0, anxious: 3, investor: 1, balanced: 1 } }, { label: 'Faço os aportes nos investimentos conforme planejado', scores: { impulsive: 0, anxious: 0, investor: 3, balanced: 1 } }, { label: 'Pago as contas, guardo o básico e vejo o que sobra', scores: { impulsive: 0, anxious: 1, investor: 1, balanced: 3 } }] },
  { text: 'Como você reage diante de uma promoção de alto valor?', options: [{ label: 'Compro logo, a oportunidade pode acabar!', scores: { impulsive: 3, anxious: 0, investor: 0, balanced: 0 } }, { label: 'Fico tentado, mas espero para ver se realmente preciso', scores: { impulsive: 0, anxious: 1, investor: 1, balanced: 3 } }, { label: 'Analiso o ROI e se faz sentido no meu orçamento', scores: { impulsive: 0, anxious: 0, investor: 3, balanced: 2 } }, { label: 'Raramente compro, prefiro ter o dinheiro guardado', scores: { impulsive: 0, anxious: 3, investor: 1, balanced: 0 } }] },
  { text: 'Como você lida com linhas de crédito e dívidas?', options: [{ label: 'Tenho faturas altas e não me preocupo muito', scores: { impulsive: 3, anxious: 0, investor: 0, balanced: 0 } }, { label: 'Evito a qualquer custo, dinheiro na mão sempre', scores: { impulsive: 0, anxious: 3, investor: 0, balanced: 0 } }, { label: 'Uso crédito estrategicamente como alavancagem', scores: { impulsive: 0, anxious: 0, investor: 3, balanced: 1 } }, { label: 'Uso para conveniência, mas aceito parcelar sem juros', scores: { impulsive: 0, anxious: 1, investor: 1, balanced: 3 } }] },
  { text: 'O que você faria se recebesse R$ 10.000 extraordinários hoje?', options: [{ label: 'Usaria para uma viagem, presentes ou luxos', scores: { impulsive: 3, anxious: 0, investor: 0, balanced: 0 } }, { label: 'Deixaria na poupança ou CDB por total segurança', scores: { impulsive: 0, anxious: 3, investor: 0, balanced: 1 } }, { label: 'Aportaria em ativos com potencial de crescimento', scores: { impulsive: 0, anxious: 0, investor: 3, balanced: 1 } }, { label: 'Dividiria entre reserva, investimentos e algo de lazer', scores: { impulsive: 0, anxious: 0, investor: 1, balanced: 3 } }] },
];

// ============================================================================
// MOTOR MACROECONÔMICO E BIOPSICOFINANCEIRO
// ============================================================================
function runEngine(profile, liveData) {
  const { debts = [], goals = [], transactions = [] } = liveData;
  const anamnesis = profile?.anamnesis || {};

  const income = parseFloat(anamnesis.monthlyIncome) || 0;
  
  const isFixedEstimated = !anamnesis.fixedCosts || parseFloat(anamnesis.fixedCosts) === 0;
  const fixedCosts = isFixedEstimated ? (income * 0.5) : parseFloat(anamnesis.fixedCosts);
  const currentWealth = parseFloat(anamnesis.currentWealth) || 0;

  const activeDebts = debts.filter(d => d.status !== 'paid_off');
  const totalDebtBalance = activeDebts.reduce((sum, d) => sum + (parseFloat(d.remaining_amount) || parseFloat(d.total_amount) || 0), 0);
  const totalDebtMonthly = activeDebts.reduce((sum, d) => sum + (parseFloat(d.monthly_payment) || 0), 0);
  
  const totalGoalsSaved = goals.reduce((sum, g) => sum + (parseFloat(g.current_amount) || 0), 0);
  
  const commitmentIndex = income > 0 ? ((totalDebtMonthly + fixedCosts) / income) * 100 : 0;
  
  const currentMonthTx = getMonthTransactions(transactions, new Date());
  const monthExpenses = currentMonthTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const savingsRate = income > 0 ? Math.max(0, ((income - monthExpenses) / income) * 100) : 0;
  
  const netWorth = (currentWealth + totalGoalsSaved) - totalDebtBalance;

  let healthScore = 100;
  if (netWorth < 0) healthScore -= 50; 
  else if (currentWealth === 0 && totalGoalsSaved === 0) healthScore -= 15;

  if (commitmentIndex > 60) healthScore -= 25;
  else if (commitmentIndex > 40) healthScore -= 10;

  if (activeDebts.some(d => d.is_inadimplente)) healthScore -= 30;
  if (savingsRate < 0) healthScore -= 20;
  else if (savingsRate < 5) healthScore -= 10;
  
  if (healthScore < 0) healthScore = 0;

  const insights = { alerts: [], optimizations: [], praises: [] };
  const safeMonths = fixedCosts > 0 ? (currentWealth / fixedCosts) : 0;
  const targetMonths = anamnesis.dependents !== '0' ? 6 : 3;

  if (netWorth < 0) insights.alerts.push({ text: `Estado de Insolvência: Seu patrimônio líquido está negativo em ${formatCurrency(netWorth)}. A estratégia agora é sobrevivência: estancar novos gastos e renegociar passivos.` });
  if (currentWealth === 0) insights.alerts.push({ text: "Caixa Zerado: Você não possui reserva de emergência declarada. Qualquer imprevisto exigirá tomada de novos empréstimos com juros." });
  else if (safeMonths < targetMonths) insights.optimizations.push({ text: `Reserva em construção. Sua liquidez cobre ${safeMonths.toFixed(1)} meses. Alvo recomendado para o seu perfil é de ${targetMonths} meses.` });
  else insights.praises.push({ text: `Liquidez Otimizada. Cobertura de ${safeMonths.toFixed(1)} meses atende aos parâmetros de risco contra crises.` });

  const debtRatio = income > 0 ? (totalDebtMonthly / income) * 100 : 0;
  if (debtRatio > 30) insights.alerts.push({ text: `Alavancagem Crítica: As parcelas de dívida estão engolindo ${debtRatio.toFixed(1)}% da sua renda (Teto seguro: 30%). Pare de usar crédito.` });
  else if (activeDebts.length > 0 && netWorth >= 0) insights.optimizations.push({ text: `Você possui passivos ativos controlados. Avalie se o rendimento das reservas supera a taxa de juros que paga aos credores.` });

  if (savingsRate >= 20) insights.praises.push({ text: `Excelente fluxo de caixa! Você reteve ${savingsRate.toFixed(1)}% da sua renda no mês atual.` });
  else if (savingsRate < 5) insights.alerts.push({ text: `Taxa de Poupança preocupante (${savingsRate.toFixed(1)}%). O dinheiro que sobra no mês é insuficiente para construção de riqueza.` });

  if (isFixedEstimated) insights.optimizations.push({ text: `Como os custos fixos não foram declarados, estimamos que 50% da renda vai para sobrevivência. Atualize o Perfil com valores reais para precisão.` });

  const macro = {
    context: 'Taxa Selic sustentada em patamares restritivos. Mercado ajustando as expectativas de inflação.',
    action: anamnesis.riskTolerance === 'conservative' 
      ? 'Cenário favorável para travar prêmios em Tesouro IPCA+ ou pré-fixados. Garanta ganho real acima da inflação.'
      : 'Para perfil arrojado, o momento pede cautela tática. Mantenha caixa na Renda Fixa de liquidez, mas busque oportunidades na Bolsa e Dólar.'
  };

  // ==========================================
  // ALOCAÇÃO DE RENDA & TRACKER DE TRANSAÇÕES
  // ==========================================
  let essentialPct = 50, investPct = 30, lifestylePct = 20;
  
  if (anamnesis.dependents !== '0' || anamnesis.housingStatus === 'rent') { essentialPct = 60; investPct = 20; lifestylePct = 20; }
  if (commitmentIndex > 40) { essentialPct += 10; lifestylePct -= 10; } 

  let spentEssential = 0, spentLifestyle = 0, spentInvestDebt = 0;

  currentMonthTx.forEach(tx => {
    if(tx.type === 'expense') {
      const cat = (tx.category || '').toLowerCase();
      if (['lazer', 'entretenimento', 'compras', 'shopping', 'restaurante', 'ifood', 'delivery', 'viagem', 'assinaturas'].some(c => cat.includes(c))) {
        spentLifestyle += Math.abs(tx.amount);
      } else if (['dívida', 'emprestimo', 'financiamento', 'fatura', 'investimento', 'reserva', 'cdb', 'tesouro'].some(c => cat.includes(c))) {
        spentInvestDebt += Math.abs(tx.amount);
      } else {
        spentEssential += Math.abs(tx.amount);
      }
    }
  });

  const allocation = {
    essential: { pct: essentialPct, target: income * (essentialPct / 100), spent: spentEssential },
    invest: { pct: investPct, target: income * (investPct / 100), spent: spentInvestDebt },
    lifestyle: { pct: lifestylePct, target: income * (lifestylePct / 100), spent: spentLifestyle }
  };

  return { income, fixedCosts, currentWealth, commitmentIndex, savingsRate, netWorth, healthScore, insights, macro, allocation, isFixedEstimated };
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function AdvancedProfile() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  
  // VIGILANTE DE ASSINATURA
  const { isPremium, showWarning, daysRemaining, loading: subLoading } = useSubscription(user?.id);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('panorama');
  const [isEditing, setIsEditing] = useState(false);
  const [step, setStep] = useState(0); 
  const [quizAnswers, setQuizAnswers] = useState({});

  const [form, setForm] = useState({
    dependents: '0', housingStatus: 'own', fixedCosts: '', incomeStability: 'clt', monthlyIncome: '', currentWealth: '',
    spendingTriggers: 'none', riskTolerance: 'moderate', lifeGoal: 'house', agentTone: 'analytical'
  });

  // Otimização das Consultas: Só disparam se o usuário for Premium ativo
  const { data: profile, isLoading: loadingProfile } = useQuery({ 
    queryKey: ['profile', user?.id], 
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data, 
    enabled: !!user?.id && isPremium 
  });
  
  const { data: debts = [] } = useQuery({ 
    queryKey: ['debts', user?.id], 
    queryFn: async () => (await supabase.from('debts').select('*').eq('user_id', user.id)).data, 
    enabled: !!user?.id && isPremium 
  });
  
  const { data: goals = [] } = useQuery({ 
    queryKey: ['goals', user?.id], 
    queryFn: async () => (await supabase.from('goals').select('*').eq('user_id', user.id)).data, 
    enabled: !!user?.id && isPremium 
  });
  
  const { data: transactions = [] } = useQuery({ 
    queryKey: ['transactions', user?.id], 
    queryFn: async () => (await supabase.from('transactions').select('*').eq('user_id', user.id)).data, 
    enabled: !!user?.id && isPremium 
  });

  useEffect(() => {
    if (profile?.anamnesis && Object.keys(profile.anamnesis).length > 0) {
      setForm({ ...form, ...profile.anamnesis });
      if (!isEditing && step === 0) setActiveTab('panorama');
    } else {
      if (isPremium) setActiveTab('anamnese');
    }
  }, [profile, isEditing, isPremium]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      let computedProfileType = 'balanced';
      let totals = { impulsive: 0, anxious: 0, investor: 0, balanced: 0 };
      
      if (Object.keys(quizAnswers).length === QUIZ_QUESTIONS.length) {
        Object.keys(quizAnswers).forEach(qIdx => {
          const scores = QUIZ_QUESTIONS[qIdx].options[quizAnswers[qIdx]].scores;
          Object.keys(scores).forEach(k => totals[k] += scores[k]);
        });
        const max = Math.max(...Object.values(totals));
        const winner = Object.entries(totals).find(([, v]) => v === max)[0];
        const map = { impulsive: 'impulsive_spender', anxious: 'anxious_saver', investor: 'strategic_investor', balanced: 'balanced' };
        computedProfileType = map[winner];
      } else if (profile?.profile_type) {
        computedProfileType = profile.profile_type;
        totals = { impulsive: profile.score_impulsive, anxious: profile.score_anxious, investor: profile.score_investor, balanced: profile.score_balanced };
      }

      const payload = {
        user_id: user.id,
        anamnesis: form,
        profile_type: computedProfileType,
        score_impulsive: totals.impulsive, score_anxious: totals.anxious, score_investor: totals.investor, score_balanced: totals.balanced,
        agent_feedback: form.agentTone,
        completed_at: new Date().toISOString().split('T')[0],
      };

      if (profile?.id) return await supabase.from('behavioral_profiles').update(payload).eq('id', profile.id);
      return await supabase.from('behavioral_profiles').insert([payload]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setIsEditing(false);
      setStep(0);
      setActiveTab('panorama');
    }
  });

  const handleNextStep = (e) => {
    e.preventDefault();
    if (step === 5) saveMutation.mutate();
    else setStep(step + 1);
  };

  const engine = profile ? runEngine(profile, { debts, goals, transactions }) : null;
  const activeProfileIcon = profile?.profile_type ? LOCAL_PROFILES[profile.profile_type] : null;

  // Correção do estado de carregamento: se for Free, ignora o carregamento de dados desabilitados
  if (subLoading || (isPremium && loadingProfile)) {
    return <div className="p-12 text-center text-muted-foreground animate-pulse">Iniciando Agente Especialista...</div>;
  }

  const STEPS_TOTAL = 5;
  const anamnesisProgress = (step / STEPS_TOTAL) * 100;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 bg-background text-foreground">
      <PageHeader title="Centro de Inteligência 360º" description="Análise comportamental, diagnóstico de saúde financeira e relatórios táticos." />

      <PremiumWarningBanner daysRemaining={daysRemaining} />

      {/* DIVISÃO DE ÁGUAS DO PLANO */}
      {isPremium ? (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-card border border-border w-full md:w-auto flex flex-col md:flex-row h-auto p-1">
            <TabsTrigger value="panorama" disabled={!profile?.anamnesis} className="py-2.5 px-4 font-semibold w-full md:w-auto"><Globe className="w-4 h-4 mr-2"/> Panorama Integrado</TabsTrigger>
            <TabsTrigger value="dossie" disabled={!profile?.anamnesis} className="py-2.5 px-4 font-semibold w-full md:w-auto"><FileText className="w-4 h-4 mr-2"/> Dossiê Especialista</TabsTrigger>
            <TabsTrigger value="anamnese" className="py-2.5 px-4 font-semibold w-full md:w-auto"><Crosshair className="w-4 h-4 mr-2"/> Anamnese & Perfil</TabsTrigger>
          </TabsList>

          {/* =========================================================
              ABA 1: PANORAMA INTEGRADO
          ========================================================= */}
          <TabsContent value="panorama" className="space-y-6">
            {engine && activeProfileIcon && (
              <AnimatePresence>
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className={cn("md:col-span-2 rounded-2xl border p-6 flex items-center gap-5 shadow-sm", activeProfileIcon.bgColor, activeProfileIcon.borderColor)}>
                      <div className={cn("p-4 rounded-xl border bg-background", activeProfileIcon.borderColor)}>
                        <activeProfileIcon.icon className={cn("w-10 h-10", activeProfileIcon.color)} />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Arquétipo Financeiro</p>
                        <h2 className={cn("text-3xl font-display font-bold", activeProfileIcon.color)}>{activeProfileIcon.label}</h2>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-center items-center text-center shadow-sm relative overflow-hidden">
                      <div className={cn("absolute inset-0 opacity-10", engine.healthScore >= 80 ? "bg-emerald-500" : engine.healthScore >= 50 ? "bg-yellow-500" : "bg-red-500")} />
                      <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-1 relative z-10">Health Score Geral</p>
                      <p className={cn("text-5xl font-display font-black relative z-10", engine.healthScore >= 80 ? 'text-emerald-500' : engine.healthScore >= 50 ? 'text-yellow-500' : 'text-red-500')}>
                        {engine.healthScore}<span className="text-2xl text-muted-foreground">/100</span>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-purple-400"/> Patrimônio Líquido</p>
                        <Info className="w-3.5 h-3.5 text-muted-foreground opacity-50" />
                      </div>
                      <p className={cn("text-3xl font-display font-black", engine.netWorth >= 0 ? "text-foreground" : "text-red-400")}>{formatCurrency(engine.netWorth)}</p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">A soma de tudo que você tem (ativos/caixa) subtraindo todas as suas dívidas ativas.</p>
                    </div>

                    <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-yellow-400"/> Comprometimento</p>
                        <Info className="w-3.5 h-3.5 text-muted-foreground opacity-50" />
                      </div>
                      <p className={cn("text-3xl font-display font-black", engine.commitmentIndex > 50 ? "text-red-500" : engine.commitmentIndex > 30 ? "text-yellow-500" : "text-emerald-500")}>{engine.commitmentIndex.toFixed(1)}%</p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">Qual porcentagem da sua renda já está engolida por dívidas e custos {engine.isFixedEstimated ? '(Estimados)' : '(Declarados)'}.</p>
                    </div>

                    <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-emerald-400"/> Taxa de Poupança</p>
                        <Info className="w-3.5 h-3.5 text-muted-foreground opacity-50" />
                      </div>
                      <p className={cn("text-3xl font-display font-black", engine.savingsRate >= 20 ? "text-emerald-500" : engine.savingsRate >= 10 ? "text-yellow-500" : "text-red-500")}>{engine.savingsRate.toFixed(1)}%</p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">Mede quanto dinheiro livre (não gasto) sobrou da sua renda com base nas transações deste mês.</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                    <h3 className="font-semibold font-display tracking-wide mb-4 flex items-center gap-2"><BrainCircuit className="w-5 h-5 text-primary"/> Traços Psicográficos</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                      {[
                        { label: 'Nível de Impulsividade (Consumo)', score: profile.score_impulsive, color: 'bg-red-500' },
                        { label: 'Nível de Ansiedade (Defesa)', score: profile.score_anxious, color: 'bg-blue-500' },
                        { label: 'Foco Estratégico (Crescimento)', score: profile.score_investor, color: 'bg-purple-500' },
                        { label: 'Equilíbrio Racional', score: profile.score_balanced, color: 'bg-emerald-500' },
                      ].map((s, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-medium"><span>{s.label}</span><span>{s.score} pts</span></div>
                          <div className="h-2 rounded-full bg-secondary overflow-hidden">
                            <div className={cn("h-full rounded-full", s.color)} style={{ width: `${(s.score / 12) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PAINEL DE METAS E TRACKER DINÂMICO */}
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-6 shadow-sm">
                    <div>
                      <h3 className="font-semibold font-display flex items-center gap-2 tracking-wide"><Target className="w-5 h-5 text-primary"/> Painel Executivo de Alocação de Renda</h3>
                      <p className="text-xs text-muted-foreground mt-1">Este painel monitora <strong>em tempo real</strong> seus gastos deste mês contra a Meta Ideal sugerida pelo motor para o seu perfil.</p>
                    </div>
                    <div className="space-y-6">
                      
                      {/* LINHA 1: Essencial */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-medium text-foreground block">Sobrevivência Essencial</span>
                            <span className="text-[10px] text-muted-foreground">Teto recomendado: {engine.allocation.essential.pct}%</span>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-baseline mb-2">
                          <div className="h-2.5 flex-1 rounded-full bg-secondary overflow-hidden border border-border/50 mr-4">
                            <div className={cn("h-full rounded-full transition-all duration-500", engine.allocation.essential.spent > engine.allocation.essential.target ? "bg-red-500" : "bg-primary")} style={{ width: `${Math.min((engine.allocation.essential.spent / engine.allocation.essential.target) * 100, 100)}%` }} />
                          </div>
                          
                          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                            <span className={cn("text-base font-semibold", engine.allocation.essential.spent > engine.allocation.essential.target ? "text-red-500" : "text-foreground")}>
                              {formatCurrency(engine.allocation.essential.spent)}
                            </span>
                            <span className="text-base text-muted-foreground font-medium">/</span>
                            <span className="text-lg font-black text-primary" style={{ textShadow: '0 0 12px hsl(var(--primary) / 0.6)' }}>
                              {formatCurrency(engine.allocation.essential.target)} <span className="text-[10px] font-bold uppercase tracking-wider ml-0.5">alvo</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* LINHA 2: Investir/Dívidas */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-medium text-foreground block">Investir ou Quitar Dívidas</span>
                            <span className="text-[10px] text-muted-foreground">Aporte sugerido: {engine.allocation.invest.pct}%</span>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-baseline mb-2">
                          <div className="h-2.5 flex-1 rounded-full bg-secondary overflow-hidden border border-border/50 mr-4">
                            <div className={cn("h-full rounded-full transition-all duration-500 bg-emerald-500")} style={{ width: `${Math.min((engine.allocation.invest.spent / engine.allocation.invest.target) * 100, 100)}%` }} />
                          </div>
                          
                          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                            <span className={cn("text-base font-semibold", engine.allocation.invest.spent >= engine.allocation.invest.target ? "text-emerald-500" : "text-foreground")}>
                              {formatCurrency(engine.allocation.invest.spent)}
                            </span>
                            <span className="text-base text-muted-foreground font-medium">/</span>
                            <span className="text-lg font-black text-emerald-500" style={{ textShadow: '0 0 12px rgba(16, 185, 129, 0.6)' }}>
                              {formatCurrency(engine.allocation.invest.target)} <span className="text-[10px] font-bold uppercase tracking-wider ml-0.5">alvo</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* LINHA 3: Lazer */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-medium text-foreground block">Estilo de Vida / Lazer</span>
                            <span className="text-[10px] text-muted-foreground">Teto de gastos: {engine.allocation.lifestyle.pct}%</span>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-baseline mb-2">
                          <div className="h-2.5 flex-1 rounded-full bg-secondary overflow-hidden border border-border/50 mr-4">
                            <div className={cn("h-full rounded-full transition-all duration-500", engine.allocation.lifestyle.spent > engine.allocation.lifestyle.target ? "bg-red-500" : "bg-purple-500")} style={{ width: `${Math.min((engine.allocation.lifestyle.spent / engine.allocation.lifestyle.target) * 100, 100)}%` }} />
                          </div>
                          
                          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                            <span className={cn("text-base font-semibold", engine.allocation.lifestyle.spent > engine.allocation.lifestyle.target ? "text-red-500" : "text-foreground")}>
                              {formatCurrency(engine.allocation.lifestyle.spent)}
                            </span>
                            <span className="text-base text-muted-foreground font-medium">/</span>
                            <span className="text-lg font-black text-purple-500" style={{ textShadow: '0 0 12px rgba(168, 85, 247, 0.6)' }}>
                              {formatCurrency(engine.allocation.lifestyle.target)} <span className="text-[10px] font-bold uppercase tracking-wider ml-0.5">alvo</span>
                            </span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                </motion.div>
              </AnimatePresence>
            )}
          </TabsContent>

          {/* =========================================================
              ABA 2: DOSSIÊ TÁTICO EXECUTIVO
          ========================================================= */}
          <TabsContent value="dossie" className="space-y-6">
            {engine && (
              <div className="rounded-2xl border border-border bg-[#0a0a0a] shadow-inner text-white overflow-hidden flex flex-col relative">
                
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                  <FileText className="w-64 h-64" />
                </div>

                <div className="p-6 border-b border-white/10 bg-black/40 flex items-center gap-4 relative z-10">
                  <div className="p-3 bg-primary/20 rounded-xl border border-primary/30">
                    <Zap className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-display font-bold tracking-tight">Relatório Executivo de Inteligência</h3>
                    <p className="text-[11px] text-white/50 uppercase tracking-widest font-semibold mt-1 flex items-center gap-1.5">
                      Data de Emissão: {new Date().toLocaleDateString('pt-BR')} • Status Geral: {engine.healthScore >= 70 ? 'Saudável' : engine.healthScore >= 40 ? 'Atenção' : 'Crítico'}
                    </p>
                  </div>
                </div>

                <div className="p-6 space-y-6 relative z-10">
                  
                  {engine.insights.alerts.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-red-400 uppercase tracking-wider flex items-center gap-2"><ShieldAlert className="w-4 h-4"/> Alertas Vermelhos (Risco Imediato)</h4>
                      {engine.insights.alerts.map((alert, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-xl bg-red-950/30 border border-red-500/30 items-start">
                          <p className="text-sm text-white/90 leading-relaxed">{alert.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {engine.insights.optimizations.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-yellow-400 uppercase tracking-wider flex items-center gap-2"><Activity className="w-4 h-4"/> Oportunidades e Correções de Rota</h4>
                      {engine.insights.optimizations.map((opt, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-xl bg-yellow-950/30 border border-yellow-500/30 items-start">
                          <p className="text-sm text-white/90 leading-relaxed">{opt.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {engine.insights.praises.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2"><CheckCircle className="w-4 h-4"/> Pontos Fortes Consolidados</h4>
                      {engine.insights.praises.map((praise, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 items-start">
                          <p className="text-sm text-white/90 leading-relaxed">{praise.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-8 space-y-3">
                    <h4 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2"><Compass className="w-4 h-4"/> Leitura Geopolítica e Macro</h4>
                    <div className="p-5 rounded-xl border border-primary/30 bg-primary/5">
                      <div className="space-y-4 text-sm text-white/80 leading-relaxed">
                        <div>
                          <strong className="text-white/50 uppercase text-[10px] tracking-widest block mb-1">Cenário Global:</strong>
                          <p>{engine.macro.context}</p>
                        </div>
                        <div>
                          <strong className="text-white/50 uppercase text-[10px] tracking-widest block mb-1">Recomendação Tática para o seu perfil:</strong>
                          <p>{engine.macro.action}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}
          </TabsContent>

          {/* =========================================================
              ABA 3: ANAMNESE COMPLETA
          ========================================================= */}
          <TabsContent value="anamnese">
            <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
                <div>
                  <h2 className="text-xl font-display font-semibold flex items-center gap-2"><Target className="w-5 h-5 text-primary"/> DNA Financeiro</h2>
                  <p className="text-xs text-muted-foreground mt-1">Sintetize sua realidade para gerar seus Relatórios Executivos.</p>
                </div>
                {profile?.anamnesis && !isEditing && step === 0 && (
                  <Button variant="outline" onClick={() => { setIsEditing(true); setStep(1); }}>Atualizar Mapeamento</Button>
                )}
              </div>

              {(!profile?.anamnesis || isEditing || step > 0) ? (
                <div className="space-y-6">
                  
                  {step > 0 && (
                    <div className="space-y-2 mb-6">
                      <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        <span>Mapeamento em Andamento</span>
                        <span>Passo {step} de {STEPS_TOTAL}</span>
                      </div>
                      <div className="h-1.5 bg-secondary overflow-hidden rounded-full">
                        <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: `${anamnesisProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <AnimatePresence mode="wait">
                    {step === 0 && (
                      <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-10">
                        <Button onClick={() => setStep(1)} size="lg" className="px-10 h-12">Iniciar Anamnese Completa <ChevronRight className="w-5 h-5 ml-2" /></Button>
                      </motion.div>
                    )}

                    {step === 1 && (
                      <motion.form key="step1" onSubmit={handleNextStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                        <h3 className="text-sm font-bold flex items-center gap-2 mb-4"><Briefcase className="w-4 h-4 text-primary"/> Renda e Custos Base</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Renda Líquida Mensal (R$)</Label>
                            <Input type="number" required value={form.monthlyIncome} onChange={e => setForm({...form, monthlyIncome: e.target.value})} className="bg-secondary" placeholder="O que cai na conta" />
                          </div>
                          <div className="space-y-2">
                            <Label>Custo de Sobrevivência (Moradia, Contas) <span className="text-muted-foreground font-normal">- Opcional</span></Label>
                            <Input type="number" value={form.fixedCosts} onChange={e => setForm({...form, fixedCosts: e.target.value})} className="bg-secondary" placeholder="Deixe em branco se não souber" />
                            <p className="text-[10px] text-muted-foreground">O sistema estimará automaticamente se vazio.</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Soma do Patrimônio Guardado <span className="text-muted-foreground font-normal">- Opcional</span></Label>
                            <Input type="number" value={form.currentWealth} onChange={e => setForm({...form, currentWealth: e.target.value})} className="bg-secondary" placeholder="Soma de contas, corretoras..." />
                            <p className="text-[10px] text-muted-foreground">Deixe em branco se for zero.</p>
                          </div>
                          <div className="space-y-2">
                            <Label>Moradia Atual</Label>
                            <Select value={form.housingStatus} onValueChange={v => setForm({...form, housingStatus: v})}><SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="own">Quitada</SelectItem><SelectItem value="rent">Aluguel</SelectItem><SelectItem value="financed">Financiada</SelectItem></SelectContent></Select>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setStep(0)} className="w-1/3">Voltar</Button><Button type="submit" className="flex-1">Avançar <ChevronRight className="w-4 h-4 ml-2" /></Button></div>
                      </motion.form>
                    )}

                    {step === 2 && (
                      <motion.form key="step2" onSubmit={handleNextStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                        <h3 className="text-sm font-bold flex items-center gap-2 mb-4"><User className="w-4 h-4 text-primary"/> Estrutura de Vida</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Natureza da Renda</Label>
                            <Select value={form.incomeStability} onValueChange={v => setForm({...form, incomeStability: v})}><SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="clt">Estável (CLT/Servidor)</SelectItem><SelectItem value="business">Variável (Autônomo)</SelectItem></SelectContent></Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Dependentes</Label>
                            <Select value={form.dependents} onValueChange={v => setForm({...form, dependents: v})}><SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="0">Nenhum</SelectItem><SelectItem value="1">1 a 2</SelectItem><SelectItem value="3">3 ou mais</SelectItem></SelectContent></Select>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Maior Gatilho de Descontrole</Label>
                            <Select value={form.spendingTriggers} onValueChange={v => setForm({...form, spendingTriggers: v})}>
                              <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Não possuo / Controlado</SelectItem>
                                <SelectItem value="delivery">Gastronomia / iFood</SelectItem>
                                <SelectItem value="tech">Tecnologia</SelectItem>
                                <SelectItem value="shopping">Roupas / Estética</SelectItem>
                                <SelectItem value="status">Status Social</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Tolerância ao Risco</Label>
                            <Select value={form.riskTolerance} onValueChange={v => setForm({...form, riskTolerance: v})}><SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="conservative">Conservador</SelectItem><SelectItem value="moderate">Moderado</SelectItem><SelectItem value="aggressive">Arrojado</SelectItem></SelectContent></Select>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setStep(step-1)} className="w-1/3">Voltar</Button><Button type="submit" className="flex-1">Avançar <ChevronRight className="w-4 h-4 ml-2" /></Button></div>
                      </motion.form>
                    )}

                    {step === 3 && (
                      <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                        <h3 className="text-sm font-bold flex items-center gap-2 mb-4"><BrainCircuit className="w-4 h-4 text-primary"/> Teste Comportamental (1/2)</h3>
                        {QUIZ_QUESTIONS.slice(0, 2).map((q, qIdx) => (
                          <div key={qIdx} className="space-y-3">
                            <Label className="text-sm">{qIdx + 1}. {q.text}</Label>
                            <div className="space-y-2">
                              {q.options.map((opt, oIdx) => (
                                <button key={oIdx} type="button" onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: oIdx })} className={cn("w-full text-left p-3 rounded-xl border text-sm transition-all", quizAnswers[qIdx] === oIdx ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:border-primary/50 text-foreground/80")}>
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-4 border-t border-border">
                          <Button type="button" variant="outline" onClick={() => setStep(step-1)} className="w-1/3">Voltar</Button>
                          <Button type="button" onClick={() => setStep(step+1)} disabled={quizAnswers[0] === undefined || quizAnswers[1] === undefined} className="flex-1">Avançar <ChevronRight className="w-4 h-4 ml-2" /></Button>
                        </div>
                      </motion.div>
                    )}

                    {step === 4 && (
                      <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                        <h3 className="text-sm font-bold flex items-center gap-2 mb-4"><BrainCircuit className="w-4 h-4 text-primary"/> Teste Comportamental (2/2)</h3>
                        {QUIZ_QUESTIONS.slice(2, 4).map((q, qIdx) => {
                          const realIdx = qIdx + 2;
                          return (
                            <div key={realIdx} className="space-y-3">
                              <Label className="text-sm">{realIdx + 1}. {q.text}</Label>
                              <div className="space-y-2">
                                {q.options.map((opt, oIdx) => (
                                  <button key={oIdx} type="button" onClick={() => setQuizAnswers({ ...quizAnswers, [realIdx]: oIdx })} className={cn("w-full text-left p-3 rounded-xl border text-sm transition-all", quizAnswers[realIdx] === oIdx ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:border-primary/50 text-foreground/80")}>
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                        <div className="flex gap-2 pt-4 border-t border-border">
                          <Button type="button" variant="outline" onClick={() => setStep(step-1)} className="w-1/3">Voltar</Button>
                          <Button type="button" onClick={() => setStep(step+1)} disabled={quizAnswers[2] === undefined || quizAnswers[3] === undefined} className="flex-1">Avançar Configurações <ChevronRight className="w-4 h-4 ml-2" /></Button>
                        </div>
                      </motion.div>
                    )}

                    {step === 5 && (
                      <motion.form key="step5" onSubmit={handleNextStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                        <h3 className="text-sm font-bold flex items-center gap-2 mb-4"><FileText className="w-4 h-4 text-primary"/> Finalização do Dossiê</h3>
                        <p className="text-sm text-muted-foreground">Você concluiu o mapeamento de DNA Financeiro. O sistema processará suas informações em conjunto com os passivos e transações lançadas para gerar seus Relatórios.</p>
                        
                        <div className="flex gap-2 pt-6">
                          <Button type="button" variant="outline" onClick={() => setStep(step-1)} className="w-1/3">Voltar</Button>
                          <Button type="submit" disabled={saveMutation.isPending} className="flex-1 gap-2 font-bold bg-primary text-primary-foreground">
                            {saveMutation.isPending ? 'Sintetizando Dados...' : 'Processar DNA Tático'} <CheckCircle2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </motion.form>
                    )}

                  </AnimatePresence>
                </div>
              ) : (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 className="w-8 h-8"/></div>
                  <h3 className="text-xl font-display font-semibold">DNA Financeiro Mapeado</h3>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">Seus dados e traços psicológicos alimentam o Panorama Integrado e o Dossiê Especialista automaticamente.</p>
                </div>
              )}
            </div>
          </TabsContent>

        </Tabs>
      ) : (
        /* CARD DE VENDAS PARA USUÁRIOS FREE OU COM PLANO VENCIDO */
        <div className="mt-8 rounded-2xl border border-border bg-card p-8 md:p-16 text-center shadow-sm space-y-6 flex flex-col items-center">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
            <Crown className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl md:text-3xl font-display font-bold">Inteligência Comportamental Premium</h2>
            <p className="text-muted-foreground leading-relaxed">
              O seu Perfil Psicográfico, Health Score Financeiro e as metas de alocação estão salvos com segurança em nosso banco de dados. Faça o upgrade para voltar a acessar a leitura tática e as recomendações do Agente.
            </p>
          </div>
          <Button onClick={() => setIsUpgradeOpen(true)} size="lg" className="font-bold gap-2 text-base h-12 px-8">
            <Lock className="w-4 h-4" /> Desbloquear Inteligência 360º
          </Button>
        </div>
      )}

      <UpgradeDialog isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} featureName="Centro de Inteligência 360º" />
    </div>
  );
}