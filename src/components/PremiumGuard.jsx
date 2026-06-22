import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { Lock, Loader2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export default function PremiumGuard({ children, featureName = "Esta funcionalidade" }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    async function checkPlan() {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('behavioral_profiles')
          .select('plan_type')
          .eq('user_id', user.id)
          .maybeSingle();
        
        if (data?.plan_type === 'premium') {
          setIsPremium(true);
        }
      } catch (err) {
        console.error("Erro ao verificar plano:", err);
      } finally {
        setLoading(false);
      }
    }
    
    checkPlan();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // SE FOR FREE, MOSTRA O PAYWALL (TELA DE BLOQUEIO E VENDA)
  if (!isPremium) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center space-y-6 bg-card border border-border rounded-3xl mx-auto max-w-lg mt-10 shadow-sm relative overflow-hidden">
        
        {/* Efeito visual de fundo */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="w-20 h-20 bg-primary/10 flex items-center justify-center rounded-2xl border border-primary/20 relative z-10">
          <Lock className="w-10 h-10 text-primary" />
        </div>
        
        <div className="relative z-10 space-y-2">
          <h2 className="text-2xl font-display font-bold">Recurso Premium</h2>
          <p className="text-muted-foreground text-sm leading-relaxed px-4">
            {featureName} é exclusiva para assinantes. Faça o upgrade para desbloquear inteligência avançada, limites ilimitados e o Dossiê Tático completo.
          </p>
        </div>

        <div className="w-full space-y-3 relative z-10 pt-4">
          <Button 
            className="w-full h-12 text-md font-bold shadow-lg shadow-primary/20" 
            onClick={() => navigate('/upgrade')} // Rota futura para a tela de pagamento
          >
            <Zap className="w-4 h-4 mr-2 fill-current" />
            Conhecer Plano Premium
          </Button>
          <Button variant="ghost" className="w-full h-12 text-muted-foreground hover:text-foreground" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>
      </div>
    );
  }

  // SE FOR PREMIUM, RENDERIZA A PÁGINA NORMALMENTE
  return children;
}