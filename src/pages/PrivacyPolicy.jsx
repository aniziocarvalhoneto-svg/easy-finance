import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-300 font-sans selection:bg-emerald-500/30">
      <nav className="fixed top-0 inset-x-0 h-20 border-b border-white/5 bg-[#0a0f1c]/80 backdrop-blur-md z-50 flex items-center px-6 md:px-12">
        <Link to="/inicio" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Voltar para a página inicial
        </Link>
      </nav>

      <main className="pt-32 pb-24 px-6 max-w-3xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 mb-6">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
        </div>
        <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Política de Privacidade</h1>
        <p className="text-slate-500 mb-12">Última atualização: Junho de 2026</p>

        <div className="space-y-8 text-sm md:text-base leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-3">1. Informações que Coletamos</h2>
            <p>O EasyFinance coleta informações essenciais para o funcionamento da plataforma e para proporcionar a melhor experiência de gestão financeira. Isso inclui:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1 text-slate-400">
              <li><strong>Dados de Conta:</strong> Nome, endereço de e-mail e credenciais de acesso.</li>
              <li><strong>Dados Financeiros:</strong> Informações de transações, orçamentos e metas que você insere manualmente no sistema.</li>
              <li><strong>Dados de Pagamento:</strong> Processados exclusivamente por parceiros certificados (como o Mercado Pago). Não armazenamos os números do seu cartão de crédito em nossos servidores.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">2. Como Usamos suas Informações</h2>
            <p>Utilizamos seus dados estritamente para:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1 text-slate-400">
              <li>Fornecer, operar e manter os serviços do aplicativo;</li>
              <li>Gerar seus relatórios financeiros e gráficos do Dashboard;</li>
              <li>Processar transações e enviar avisos sobre sua assinatura;</li>
              <li>Melhorar a segurança da plataforma e prevenir fraudes.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">3. Compartilhamento de Dados</h2>
            <p><strong>Nós não vendemos, alugamos ou negociamos seus dados pessoais.</strong> O compartilhamento ocorre apenas com serviços de terceiros estritamente necessários para a operação do sistema, como servidores de hospedagem em nuvem e gateways de pagamento processando transações sob rigorosos padrões de segurança.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">4. Segurança</h2>
            <p>Empregamos medidas de segurança de nível industrial para proteger suas informações. Seus dados são criptografados em trânsito e em repouso. Ressaltamos que o EasyFinance funciona como um diário de registros e não possui acesso direto de leitura ou movimentação à sua conta bancária real.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">5. Seus Direitos (LGPD)</h2>
            <p>Em conformidade com a Lei Geral de Proteção de Dados, você tem o direito de acessar, corrigir, exportar ou solicitar a exclusão total e permanente da sua conta e de todos os dados associados a qualquer momento através das configurações do aplicativo.</p>
          </section>
        </div>
      </main>
    </div>
  );
}