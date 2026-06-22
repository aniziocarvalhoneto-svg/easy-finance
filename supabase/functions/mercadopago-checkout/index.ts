import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Tratamento de CORS para o navegador não bloquear a requisição
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Pega os dados que o front-end vai enviar
    const { userId, userEmail } = await req.json()
    const MP_TOKEN = Deno.env.get('MERCADO_PAGO_ACCESS_TOKEN')

    // Monta o pedido de cobrança para o Mercado Pago
    const body = {
      items: [
        {
          id: 'premium_annual',
          title: 'EasyFinance Premium - Anual',
          quantity: 1,
          currency_id: 'BRL',
          unit_price: 119.90 // Valor do seu plano
        }
      ],
      payer: {
        email: userEmail
      },
      external_reference: userId, // É AQUI QUE A MÁGICA ACONTECE! Guardamos o ID do usuário
      back_urls: {
        success: "https://easy-finance-eta.vercel.app/dashboard",
        failure: "https://easy-finance-eta.vercel.app/pricing",
        pending: "https://easy-finance-eta.vercel.app/dashboard"
      },
      auto_return: "approved"
    }

    // Chama a API do Mercado Pago
    const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${MP_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    })

    const data = await response.json()

    // Devolve o link de pagamento gerado para o Front-end
    return new Response(
      JSON.stringify({ url: data.init_point }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    )
  }
})