import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase'; 
import { useOutletContext } from 'react-router-dom'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import PageHeader from '@/components/shared/PageHeader';
import UpgradeDialog from '@/components/shared/UpgradeDialog';
import { formatCurrency, getCategoryInfo } from '@/utils/finance';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} className="text-xs font-medium" style={{ color: p.color }}>
            {p.name}: {formatCurrency(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const { user } = useOutletContext();
  const [tab, setTab] = useState('overview');
  
  // Controle do Modal Premium
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [upgradeFeatureName, setUpgradeFeatureName] = useState('');

  // BUSCA DO PERFIL PARA VERIFICAR O PLANO
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('*').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  const isFree = profile?.plan_type === 'free';

  // BUSCA DE TRANSAÇÕES
  const { data: allTransactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // ============================================================================
  // FILTRAGEM INTELIGENTE (Prevenção de Contagem Dupla)
  // ============================================================================
  // Removemos "Pagamento de Fatura" (para não duplicar com os gastos do cartão)
  // Removemos "Investimentos" (dinheiro guardado em Metas não é despesa consumida)
  const transactions = allTransactions.filter(t => 
    t.category !== 'Pagamento de Fatura' && 
    t.category !== 'Investimentos'
  );

  const now = new Date();
  
  // Free: vê 3 meses | Premium: vê 12 meses
  const monthsCount = isFree ? 3 : 12; 
  const months = Array.from({ length: monthsCount }, (_, i) => subMonths(now, (monthsCount - 1) - i));
  
  const monthlyData = months.map(month => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    const monthTx = transactions.filter(t => {
      if (!t.date) return false;
      try {
        const d = parseISO(t.date);
        return isWithinInterval(d, { start, end });
      } catch (e) {
        return false;
      }
    });
    return {
      name: format(month, 'MMM yy', { locale: ptBR }),
      Receitas: monthTx.filter(t => t.type === 'income').reduce((s, t) => s + Math.abs(t.amount), 0),
      Despesas: monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0),
    };
  });

  // Processamento de despesas por categoria (Mês Atual)
  const currentMonthTx = transactions.filter(t => {
    if (!t.date) return false;
    try {
      const d = parseISO(t.date);
      return isWithinInterval(d, { start: startOfMonth(now), end: endOfMonth(now) });
    } catch (e) {
      return false;
    }
  });

  const categoryData = Object.entries(
    currentMonthTx
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        const cat = getCategoryInfo(t.category);
        acc[cat.label] = (acc[cat.label] || 0) + Math.abs(t.amount);
        return acc;
      }, {})
  ).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  // Evolução do Saldo Patrimonial (Considerando TUDO, inclusive o que foi investido)
  // Para a evolução do patrimônio, voltamos a usar allTransactions, pois o dinheiro da Meta 
  // continua sendo do usuário, apenas mudou de lugar. O pagamento da fatura também afeta o saldo.
  const balanceData = months.map(month => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    
    // Calculamos o saldo cumulativo até o final daquele mês específico
    const cumulativeTx = allTransactions.filter(t => {
        if(!t.date) return false;
        try{
            const d = parseISO(t.date);
            return d <= end;
        } catch(e){
            return false;
        }
    });

    const totalIncomes = cumulativeTx.filter(t => t.type === 'income').reduce((s,t) => s + Math.abs(t.amount), 0);
    const totalExpenses = cumulativeTx.filter(t => t.type === 'expense').reduce((s,t) => s + Math.abs(t.amount), 0);

    return {
      name: format(month, 'MMM yy', { locale: ptBR }),
      Saldo: totalIncomes - totalExpenses,
    };
  });

  // INTERCEPTADOR DE ABAS (Bloqueia o clique no Free)
  const handleTabChange = (value) => {
    if (isFree && value !== 'overview') {
      setUpgradeFeatureName(
        value === 'categories' 
          ? "O detalhamento avançado de despesas por categoria" 
          : "A evolução histórica do seu saldo patrimonial"
      );
      setIsUpgradeOpen(true);
      return;
    }
    setTab(value);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <PageHeader title="Relatórios Analíticos" description="Analise suas finanças com gráficos detalhados" />

      <Tabs value={tab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="categories" className={cn(isFree && "opacity-80")}>
            Categorias {isFree && <Lock className="w-3 h-3 ml-1.5 text-primary" />}
          </TabsTrigger>
          <TabsTrigger value="balance" className={cn(isFree && "opacity-80")}>
            Evolução de Saldo {isFree && <Lock className="w-3 h-3 ml-1.5 text-primary" />}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm relative overflow-hidden">
            {isFree && (
              <div className="absolute top-4 right-5 flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                <Lock className="w-3 h-3" /> Histórico limitado a 3 meses
              </div>
            )}
            <h3 className="text-sm font-display font-semibold mb-4 text-muted-foreground uppercase tracking-wider">
              Receitas vs Despesas ({isFree ? 'Últimos 3 meses' : '12 meses'})
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} width={60} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--secondary))', opacity: 0.4 }} />
                  <Bar dataKey="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="categories">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-display font-semibold mb-4 text-muted-foreground uppercase tracking-wider">Despesas por Categoria (Mês Atual)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `R$${v}`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--secondary))', opacity: 0.4 }} />
                  <Bar dataKey="value" name="Valor" fill="#8b5cf6" radius={[0, 4, 4, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="balance">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-display font-semibold mb-4 text-muted-foreground uppercase tracking-wider">Evolução do Saldo Líquido</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={balanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} width={60} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="Saldo" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 4, strokeWidth: 2, stroke: 'var(--background)' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <UpgradeDialog 
        isOpen={isUpgradeOpen} 
        onClose={() => setIsUpgradeOpen(false)} 
        featureName={upgradeFeatureName}
      />
    </div>
  );
}