import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-300 font-sans selection:bg-emerald-500/30">
      <nav className="fixed top-0 inset-x-0 h-20 border-b border-white/5 bg-[#0a0f1c]/80 backdrop-blur-md z-50 flex items-center px-6 md:px-12">
        <Link to="/inicio" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Voltar para a página inicial
        </Link>
      </nav>

      <main className="pt-32 pb-24 px-6 max-w-3xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 mb-6">
          <FileText className="w-6 h-6 text-emerald-400" />
        </div>
        <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Termos de Serviço</h1>
        <p className="text-slate-500 mb-12">Última atualização: Junho de 2026</p>

        <div className="space-y-8 text-sm md:text-base leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-3">1. Aceitação dos Termos</h2>
            <p>Ao acessar e criar uma conta no EasyFinance, você concorda em cumprir e ficar vinculado a estes Termos de Serviço. Se você não concorda com qualquer parte destes termos, não deve utilizar nossos serviços.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">2. Descrição do Serviço</h2>
            <p>O EasyFinance é um Software como Serviço (SaaS) projetado para auxiliar os usuários no controle de suas finanças pessoais. <strong>Atenção:</strong> O EasyFinance não fornece aconselhamento financeiro, jurídico ou fiscal. As decisões financeiras tomadas com base nas informações do aplicativo são de sua exclusiva responsabilidade.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">3. Cadastro e Segurança da Conta</h2>
            <p>Você é responsável por manter a confidencialidade de suas credenciais de login e por todas as atividades que ocorrem sob sua conta. Você concorda em nos notificar imediatamente sobre qualquer uso não autorizado de sua conta.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">4. Assinaturas, Pagamentos e Cancelamento</h2>
            <ul className="list-disc pl-5 space-y-2 text-slate-400">
              <li><strong>Faturamento:</strong> O acesso aos recursos Premium exige uma assinatura ativa, faturada de forma recorrente (mensal, semestral ou anual) através de nossos parceiros de pagamento.</li>
              <li><strong>Renovação Automática:</strong> As assinaturas são renovadas automaticamente, a menos que canceladas antes do fim do ciclo de faturamento atual.</li>
              <li><strong>Cancelamento:</strong> Você pode cancelar a renovação automática a qualquer momento. O acesso Premium permanecerá ativo até o final do período já pago. Não oferecemos reembolsos proporcionais para ciclos de faturamento parcialmente utilizados.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">5. Propriedade Intelectual</h2>
            <p>Todo o código, design, arquitetura do software, textos e logotipos são de propriedade exclusiva do EasyFinance. É expressamente proibida a cópia, modificação, distribuição ou engenharia reversa de qualquer parte da plataforma sem autorização prévia.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">6. Limitação de Responsabilidade</h2>
            <p>O EasyFinance é fornecido "como está". Na máxima extensão permitida por lei, não seremos responsáveis por quaisquer danos indiretos, incidentais ou lucros cessantes resultantes do uso ou da incapacidade de usar o serviço.</p>
          </section>
        </div>
      </main>
    </div>
  );
}