import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Zap, BrainCircuit, ShieldAlert, BarChart3, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { useAuth } from '@/lib/AuthContext'; 

const PLANS = [
  { 
    id: 'monthly', 
    title: 'Mensal', 
    price: '19,90', 
    desc: 'Para quem quer testar as águas.', 
    sub: 'Cobrado mensalmente', 
    badge: null 
  },
  { 
    id: 'semiannual', 
    title: 'Semestral', 
    price: '14,98', 
    desc: 'Economia tática para o médio prazo.', 
    sub: 'R$ 89,90 a cada 6 meses', 
    badge: '25% de economia' 
  },
  { 
    id: 'annual', 
    title: 'Anual', 
    price: '9,99', 
    desc: 'Acesso total, pelo menor preço possível.', 
    sub: 'R$ 119,90 cobrados 1x ao ano', 
    badge: '50% de economia',
    highlight: 'OFERTA IRRECUSÁVEL'
  }
];

export default function UpgradeDialog({ isOpen, onClose }) {
  const [selectedPlan, setSelectedPlan] = useState('annual');
  const { user } = useAuth(); 

  const handleCheckout = () => {
    try {
      console.log(`Iniciando checkout via Mercado Pago para o plano: ${selectedPlan}`);
      
      // Bloqueia se o usuário não estiver logado
      if (!user) {
        alert("Por favor, faça login para prosseguir com a assinatura.");
        return;
      }

      // Mapeamento dos links oficiais do Mercado Pago
      const urlsMercadoPago = {
        monthly: 'https://mpago.la/1kVQFHC',
        semiannual: 'https://mpago.la/1sAXSUr',
        annual: 'https://mpago.la/2h34haN'
      };

      const urlSelecionada = urlsMercadoPago[selectedPlan];
      
      if (!urlSelecionada) {
        console.error("Erro: Link do Mercado Pago não encontrado para o plano", selectedPlan);
        alert("Erro ao recuperar o link de pagamento. Tente novamente.");
        return;
      }
      
      // Redirecionamento direto e limpo para o checkout estável do MP
      window.location.href = urlSelecionada;
      
    } catch (error) {
      console.error("Erro ao tentar redirecionar no Dialog:", error);
      alert("Ocorreu um erro inesperado ao abrir a tela de pagamento.");
    }
  };

  const activePlan = PLANS.find(p => p.id === selectedPlan);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl bg-[#0a0f1c] border-slate-800 p-0 overflow-hidden text-slate-200">
        
        <DialogTitle className="sr-only">Escolha seu Plano Premium</DialogTitle>
        <DialogDescription className="sr-only">Selecione entre os planos mensal, semestral ou anual para assinar o EasyFinance.</DialogDescription>
        
        <div className="pt-10 pb-6 px-6 text-center space-y-4 relative">
          <div className="absolute top-0 inset-x-0 h-32 bg-emerald-500/5 blur-3xl rounded-full" />
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center mx-auto relative z-10">
            <Crown className="w-8 h-8 text-amber-500" />
          </div>
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-3">
              Desbloqueie o <span className="text-emerald-400">Poder Total</span> do EasyFinance
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm md:text-base">
              Pare de apagar incêndios e comece a construir riqueza. O plano Premium entrega as ferramentas que você precisa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6 md:p-8 bg-[#0f1524]">
          
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-white mb-6">Tudo que você recebe:</h3>
            
            <div className="space-y-6">
              <div className="flex gap-4 items-start">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg shrink-0 mt-1"><Zap className="w-5 h-5 text-emerald-400" /></div>
                <div>
                  <h4 className="font-bold text-white text-base">Engenharia de Passivos Ilimitada</h4>
                  <p className="text-sm text-slate-400 mt-1 leading-relaxed">Cadastre e simule múltiplas dívidas com cálculos de amortização exatos.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg shrink-0 mt-1"><BrainCircuit className="w-5 h-5 text-emerald-400" /></div>
                <div>
                  <h4 className="font-bold text-white text-base">Dossiê Executivo</h4>
                  <p className="text-sm text-slate-400 mt-1 leading-relaxed">Relatórios comportamentais detalhados gerados por inteligência de dados.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg shrink-0 mt-1"><ShieldAlert className="w-5 h-5 text-emerald-400" /></div>
                <div>
                  <h4 className="font-bold text-white text-base">Múltiplos Cartões e Orçamentos</h4>
                  <p className="text-sm text-slate-400 mt-1 leading-relaxed">Planejamento sem barreiras para a sua vida financeira completa.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg shrink-0 mt-1"><BarChart3 className="w-5 h-5 text-emerald-400" /></div>
                <div>
                  <h4 className="font-bold text-white text-base">Evolução Histórica Total</h4>
                  <p className="text-sm text-slate-400 mt-1 leading-relaxed">Acesse 100% do seu histórico financeiro em gráficos interativos.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0a0f1c] border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4">Escolha seu plano:</h3>
            
            <div className="space-y-3 flex-1">
              {PLANS.map((plan) => {
                const isSelected = selectedPlan === plan.id;
                return (
                  <motion.div 
                    key={plan.id}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setSelectedPlan(plan.id)}
                    className={cn(
                      "relative p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between",
                      isSelected 
                        ? "border-emerald-500 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.1)]" 
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0",
                        isSelected ? "border-emerald-500 bg-emerald-500" : "border-slate-600"
                      )}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#0a0f1c]" />}
                      </div>
                      
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white">{plan.title}</h4>
                          {plan.highlight && (
                            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-sm">
                              {plan.highlight}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{plan.desc}</p>
                        {plan.badge && (
                          <div className="mt-2 inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase text-emerald-400 bg-emerald-500/10">
                            {plan.badge}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-400 font-medium">R$ <span className="text-xl md:text-2xl font-black text-white">{plan.price}</span><span className="text-xs font-normal">/mês</span></p>
                      <p className="text-[10px] text-slate-500 mt-1 max-w-[90px] ml-auto leading-tight">{plan.sub}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <Button 
              onClick={handleCheckout}
              className="w-full mt-6 h-12 text-base font-bold gap-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all"
            >
              <Zap className="w-5 h-5" /> Assinar Plano {activePlan.title}
            </Button>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}