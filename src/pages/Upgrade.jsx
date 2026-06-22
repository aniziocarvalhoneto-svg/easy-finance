import React, { useState } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { CheckCircle2, Crown, Zap, Shield, BarChart3, Brain, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const planos = [
  {
    id: 'mensal',
    nome: 'Mensal',
    parcela: '19,90',
    faturamento: 'Cobrado mensalmente',
    descricao: 'Para quem quer testar as águas.',
    destaque: false,
    url: 'https://mpago.la/1kVQFHC'
  },
  {
    id: 'semestral',
    nome: 'Semestral',
    parcela: '14,98',
    faturamento: 'R$ 89,90 a cada 6 meses',
    descricao: 'Economia tática para o médio prazo.',
    desconto: '25% de economia',
    destaque: false,
    url: 'https://mpago.la/1sAXSUr'
  },
  {
    id: 'anual',
    nome: 'Anual',
    parcela: '9,99',
    faturamento: 'R$ 119,90 cobrados 1x ao ano',
    descricao: 'Acesso total, pelo menor preço possível.',
    desconto: '50% de economia',
    destaque: true,
    tag: 'OFERTA IRRECUSÁVEL',
    url: 'https://mpago.la/2h34haN'
  }
];

const beneficios = [
  { titulo: 'Engenharia de Passivos Ilimitada', icone: Zap, desc: 'Cadastre e simule múltiplas dívidas com cálculos de amortização exatos.' },
  { titulo: 'Dossiê Executivo', icone: Brain, desc: 'Relatórios comportamentais detalhados gerados por inteligência de dados.' },
  { titulo: 'Múltiplos Cartões e Orçamentos', icone: Shield, desc: 'Planejamento sem barreiras para a sua vida financeira completa.' },
  { titulo: 'Evolução Histórica Total', icone: BarChart3, desc: 'Acesse 100% do seu histórico financeiro em gráficos interativos.' },
];

export default function Upgrade() {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const [planoSelecionado, setPlanoSelecionado] = useState('anual');
  const [isRedirecting, setIsRedirecting] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => (await supabase.from('behavioral_profiles').select('plan_type').eq('user_id', user?.id).maybeSingle()).data,
    enabled: !!user?.id
  });

  const isPremium = profile?.plan_type === 'premium';

  const handleCheckout = () => {
    setIsRedirecting(true);
    
    // Verifica se o usuário do contexto está válido
    if (!user || !user.id) {
      alert("Por favor, faça login ou crie uma conta para assinar.");
      setIsRedirecting(false);
      return;
    }

    // Identifica o link do plano escolhido
    const planoEscolhido = planos.find(p => p.id === planoSelecionado);

    // Redireciona o usuário para a tela oficial do Mercado Pago
    if (planoEscolhido && planoEscolhido.url) {
      window.location.href = planoEscolhido.url;
    } else {
      alert("Erro ao encontrar o link do plano. Tente novamente.");
      setIsRedirecting(false);
    }
  };

  if (isPremium) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center space-y-6">
        <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500" />
        </div>
        <h1 className="text-3xl font-display font-bold">Você já é Premium!</h1>
        <p className="text-muted-foreground max-w-md">
          Sua conta já possui acesso irrestrito a todas as funcionalidades avançadas e inteligência estratégica do EasyFinance.
        </p>
        <Button onClick={() => navigate('/')} className="mt-4">
          Voltar para o Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-in fade-in duration-500">
      
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center p-3 bg-yellow-500/10 rounded-full mb-4">
          <Crown className="w-8 h-8 text-yellow-500" />
        </div>
        <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
          Desbloqueie o <span className="text-primary">Poder Total</span> do EasyFinance
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Pare de apagar incêndios e comece a construir riqueza. O plano Premium entrega as ferramentas que você precisa.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 items-start">
        
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <h2 className="text-2xl font-semibold mb-6">Tudo que você recebe:</h2>
          <div className="grid gap-6">
            {beneficios.map((item, index) => (
              <div key={index} className="flex gap-4">
                <div className="flex-shrink-0 mt-1">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <item.icone className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="font-medium text-foreground">{item.titulo}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-xl relative"
        >
          <h3 className="font-medium text-lg mb-4">Escolha seu plano:</h3>
          
          <div className="space-y-3 mb-8">
            {planos.map((plano) => (
              <div 
                key={plano.id}
                onClick={() => setPlanoSelecionado(plano.id)}
                className={cn(
                  "relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center justify-between group",
                  planoSelecionado === plano.id 
                    ? "border-primary bg-primary/5" 
                    : "border-border hover:border-primary/50 hover:bg-secondary/30",
                  plano.destaque && planoSelecionado !== plano.id && "border-yellow-500/30 bg-yellow-500/5"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors",
                    planoSelecionado === plano.id ? "border-primary bg-primary" : "border-muted-foreground group-hover:border-primary"
                  )}>
                    {planoSelecionado === plano.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />}
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{plano.nome}</span>
                      {plano.tag && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-500 uppercase tracking-wider">
                          {plano.tag}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground block">{plano.descricao}</span>
                    {plano.desconto && (
                      <span className="inline-block mt-1.5 text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                        {plano.desconto}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right flex flex-col justify-center">
                  <div className="flex items-baseline justify-end gap-1">
                    <span className="text-sm font-semibold text-muted-foreground">R$</span>
                    <span className="block font-bold text-2xl text-foreground leading-none">{plano.parcela}</span>
                    <span className="text-sm text-muted-foreground font-medium">/mês</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground mt-1.5 font-medium">{plano.faturamento}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 pt-4 border-t border-border">
            <Button 
              onClick={handleCheckout} 
              disabled={isRedirecting}
              className="w-full h-14 text-lg font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform"
            >
              {isRedirecting ? (
                <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Gerando link seguro...</>
              ) : (
                <><Zap className="w-5 h-5 mr-2 fill-current" /> Assinar Plano {planos.find(p => p.id === planoSelecionado)?.nome}</>
              )}
            </Button>
            <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="w-3.5 h-3.5" />
              <span>Pagamento 100% seguro processado pelo Mercado Pago.</span>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}