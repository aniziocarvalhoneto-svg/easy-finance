import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// Resgata as chaves de segurança do ambiente do Supabase
const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Cria o cliente Admin para contornar travas de RLS e atualizar o plano do usuário
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req) => {
  try {
    const url = new URL(req.url);
    
    // Captura os parâmetros enviados pelo Mercado Pago (via query string ou rota)
    const type = url.searchParams.get("type") || url.searchParams.get("topic");
    const id = url.searchParams.get("data.id") || url.searchParams.get("id");

    // Se a notificação for de um pagamento recebido
    if (type === "payment" && id) {
      console.log(`Consultando o status do pagamento ${id} na API do Mercado Pago...`);
      
      // Valida o pagamento diretamente na API oficial do MP para evitar fraudes
      const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
        headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` }
      });
      
      if (!mpResponse.ok) throw new Error("Falha ao comunicar com a API do Mercado Pago.");
      const paymentData = await mpResponse.json();

      // Se o pagamento foi totalmente aprovado e compensado
      if (paymentData.status === "approved") {
        const payerEmail = paymentData.payer?.email;
        console.log(`Pagamento aprovado confirmado para o e-mail: ${payerEmail}`);

        if (payerEmail) {
          // 1. Busca a lista de usuários cadastrados no sistema de autenticação
          const { data: { users }, error: searchError } = await supabaseAdmin.auth.admin.listUsers();
          if (searchError) throw searchError;
          
          // Encontra o usuário que possui o mesmo e-mail do pagador
          const user = users.find(u => u.email === payerEmail);

          if (user) {
            // 2. Atualiza o status do plano para 'premium' na tabela 'profiles' usando a ID dele
            const { error: updateError } = await supabaseAdmin
              .from("profiles")
              .update({ plan_type: "premium" })
              .eq("id", user.id);

            if (updateError) throw updateError;
            console.log(`🟢 SUCESSO: Usuário ${payerEmail} atualizado para Premium com sucesso!`);
          } else {
            console.warn(`⚠️ ALERTA: Pagamento aprovado, mas o e-mail ${payerEmail} não foi localizado no sistema.`);
          }
        }
      }
    }

    // Retorna status 200 para o Mercado Pago saber que a notificação foi processada
    return new Response(JSON.stringify({ received: true }), { 
      status: 200, 
      headers: { "Content-Type": "application/json" } 
    });

  } catch (error) {
    console.error("Erro crítico no processamento do Webhook:", error);
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
});