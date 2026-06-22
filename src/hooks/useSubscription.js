import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export function useSubscription(userId) {
  const [subscription, setSubscription] = useState({
    planType: 'free',
    daysRemaining: null,
    isPremium: false,
    showWarning: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("1. Hook useSubscription chamado para o ID do usuário:", userId);

    if (!userId) {
      console.log("⚠️ ID do usuário não foi fornecido ainda (pode estar carregando a sessão).");
      setLoading(false);
      return;
    }

    async function fetchSubscription() {
      console.log("2. Buscando dados na tabela para o ID:", userId);
      
      // Busca os dados da assinatura
      const { data, error } = await supabase
        .from('profiles') // ATENÇÃO: Se o seu webhook atualiza a tabela 'behavioral_profiles', mude este nome aqui!
        .select('plan_type, expires_at')
        .eq('id', userId)
        .single();

      if (error) {
        console.error("❌ Erro ao buscar assinatura no Supabase:", error);
      }

      if (data) {
        console.log("3. Dados brutos recebidos do Supabase:", data);
        
        const now = new Date();
        let isPremium = data.plan_type !== 'free' && data.plan_type !== null;
        let daysRemaining = null;
        let showWarning = false;

        // Só faz a checagem de tempo se for Premium E tiver uma data de validade definida
        if (isPremium) {
          if (data.expires_at) {
            const expirationDate = new Date(data.expires_at);
            console.log("4. Horário de expiração convertido:", expirationDate.toString());

            if (isNaN(expirationDate.getTime())) {
              console.log("⚠️ Trava disparada: Data inválida/indecifrável. Bloqueando Premium.");
              isPremium = false;
            } 
            else if (expirationDate.getTime() < now.getTime()) {
              console.log("➡️ Trava disparada: A data de expiração está no PASSADO. Usuário rebaixado para FREE.");
              isPremium = false;
            } 
            else {
              const diffTime = expirationDate.getTime() - now.getTime();
              daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              console.log(`➡️ Plano ativo no FUTURO. Restam ${daysRemaining} dias.`);

              if (daysRemaining <= 3) {
                showWarning = true;
              }
            }
          } else {
            console.log("➡️ Plano ativo por tempo ILIMITADO (Renovação Automática MP).");
          }
        }

        const finalPlanType = isPremium ? data.plan_type : 'free';
        console.log("5. Estado final enviado para a interface:", { planType: finalPlanType, daysRemaining, isPremium, showWarning });

        setSubscription({
          planType: finalPlanType,
          daysRemaining,
          isPremium,
          showWarning,
        });
      } else {
        console.log("⚠️ Nenhum dado retornado para este ID na tabela.");
      }
      setLoading(false);
    }

    fetchSubscription();
  }, [userId]);

  return { ...subscription, loading };
}