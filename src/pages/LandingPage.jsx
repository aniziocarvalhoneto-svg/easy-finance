import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft, ShieldCheck, LineChart, Target, Zap, BrainCircuit, Wallet, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const mockupImages = [
    'Int-Easy-1.png',
    'Int-Easy-2.png',
    'Int-Easy-3.png',
    'Int-Easy-4.png',
    'Int-Easy-5.png'
  ];

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % mockupImages.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + mockupImages.length) % mockupImages.length);

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-200 font-sans selection:bg-emerald-500/30">
      
      {/* NAVBAR */}
      <nav className="fixed top-0 inset-x-0 h-20 border-b border-white/5 bg-[#0a0f1c]/80 backdrop-blur-md z-50 flex items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
            <LineChart className="w-5 h-5 text-emerald-400" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-white">
            Easy<span className="text-emerald-500">Finance</span>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-slate-400 hover:text-white transition-colors hidden sm:block">
            Entrar
          </Link>
          <Link to="/register">
            <Button className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold px-6 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              Criar Conta
            </Button>
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-40 pb-20 px-6 overflow-hidden flex flex-col items-center text-center">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-emerald-500/10 blur-[130px] rounded-full pointer-events-none" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-4xl mx-auto space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-2">
            <Target className="w-4 h-4" /> Clareza, Estrutura e Previsibilidade
          </div>
          
          <h1 className="text-4xl md:text-6xl font-display font-black text-white tracking-tight leading-[1.15]">
            Retome o <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-600">Controle</span> da Sua Trajetória Financeira.
          </h1>
          
          <p className="text-base md:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
            Você trabalha duro, mas a sensação é de não sair do lugar. O EasyFinance mapeia os vazamentos invisíveis do seu capital, organiza seu orçamento e fornece a disciplina necessária para você deixar o modo de sobrevivência e começar a construir patrimônio real.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full h-14 px-8 text-base font-bold bg-emerald-500 hover:bg-emerald-400 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all gap-2">
                Acessar o Sistema <ChevronRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* CARROSSEL PREMIUM */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative mt-20 w-full max-w-5xl mx-auto"
        >
          <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 via-transparent to-emerald-600/10 blur-3xl rounded-full pointer-events-none" />
          
          <div className="relative z-10 w-full aspect-[4/3] md:aspect-video rounded-xl border border-white/10 bg-[#050810] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] group flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentImageIndex}
                src={`/${mockupImages[currentImageIndex]}`}
                alt={`Tela do sistema ${currentImageIndex + 1}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 w-full h-full object-contain p-2 sm:p-4 drop-shadow-2xl"
              />
            </AnimatePresence>

            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 pointer-events-none" />

            <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#0a0f1c]/80 border border-white/10 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-emerald-500 hover:border-emerald-400 hover:text-emerald-950 z-20">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#0a0f1c]/80 border border-white/10 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-emerald-500 hover:border-emerald-400 hover:text-emerald-950 z-20">
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20 bg-[#0a0f1c]/80 backdrop-blur-md px-3 py-2 rounded-full border border-white/10">
              {mockupImages.map((_, index) => (
                <button key={index} onClick={() => setCurrentImageIndex(index)} className={`transition-all duration-300 rounded-full ${index === currentImageIndex ? 'w-6 h-1.5 bg-emerald-500' : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'}`} />
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* SEÇÃO DA DOR TANGÍVEL */}
      <section className="py-24 px-6 bg-[#0f1524] border-y border-white/5 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">O Custo Invisível da Desorganização</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">O problema não é o quanto você ganha, mas como o sistema atual foi desenhado para fazer você perder o controle das suas alocações sem perceber.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl bg-[#0a0f1c] border border-white/5 hover:border-white/10 transition-colors">
              <div className="mb-6"><Zap className="w-8 h-8 text-slate-400" /></div>
              <h3 className="text-lg font-bold text-white mb-3">A Ilusão das Pequenas Cifras</h3>
              <p className="text-slate-400 text-sm leading-relaxed">Pequenas frações de capital gastas no impulso diário. Valores que parecem inofensivos isoladamente, mas que subtraem até um terço da sua capacidade financeira no final do mês.</p>
            </div>
            <div className="p-8 rounded-2xl bg-[#0a0f1c] border border-white/5 hover:border-white/10 transition-colors">
              <div className="mb-6"><ShieldCheck className="w-8 h-8 text-slate-400" /></div>
              <h3 className="text-lg font-bold text-white mb-3">A Falsa Sensação de Posse</h3>
              <p className="text-slate-400 text-sm leading-relaxed">A aquisição de bens através de financiamentos desestruturados. A falta de planejamento antecipado faz com que a carga de juros torne o passivo duas vezes mais caro do que ele realmente vale.</p>
            </div>
            <div className="p-8 rounded-2xl bg-[#0a0f1c] border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)] transition-colors relative overflow-hidden">
              <div className="absolute top-0 right-0 px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase rounded-bl-lg">O Sistema</div>
              <div className="mb-6"><Target className="w-8 h-8 text-emerald-400" /></div>
              <h3 className="text-lg font-bold text-white mb-3">O Ponto de Virada</h3>
              <p className="text-slate-400 text-sm leading-relaxed">Substituir a esperança por logística. O aplicativo atua como o seu centro de comando, mapeando desvios e organizando a sua estrutura para focar na geração de resultados tangíveis.</p>
            </div>
          </div>
        </div>
      </section>

      {/* SEÇÃO O ARSENAL (FEATURES) */}
      <section className="py-24 px-6 bg-[#0a0f1c] relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">Seu Novo Arsenal Estratégico</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Tudo o que você precisa para auditar, estruturar e blindar sua vida financeira em uma única plataforma.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                  <BrainCircuit className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Inteligência Comportamental</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">Descubra seu perfil de gasto real através de anamneses táticas. Compreenda suas vulnerabilidades emocionais com o dinheiro antes de tentar mudá-las.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                  <Wallet className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Engenharia de Passivos</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">Mapeie todas as suas dívidas em um único lugar. O sistema calcula o peso real dos juros e te ajuda a priorizar o que pagar primeiro (Método Avalanche).</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                  <LineChart className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white mb-2">Dashboard 360º</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">Diga adeus às planilhas confusas. Visualize suas receitas, despesas, cartões de crédito e evolução patrimonial em gráficos claros e atualizados em tempo real.</p>
                </div>
              </div>
            </div>
            
            <div className="relative rounded-2xl border border-white/10 bg-[#0f1524] p-8 shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 via-transparent to-transparent pointer-events-none rounded-2xl" />
              <h3 className="text-2xl font-bold text-white mb-6">Pronto para assumir o controle?</h3>
              <p className="text-slate-400 mb-8">Junte-se àqueles que pararam de contar os dias até o próximo salário e começaram a ditar as regras do próprio capital.</p>
              <Link to="/register">
                <Button className="w-full h-14 text-base font-bold bg-emerald-500 hover:bg-emerald-400 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                  Criar Conta e Começar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SEÇÃO DE FAQ */}
      <section className="py-24 px-6 bg-[#0f1524] border-t border-white/5">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-white mb-4">Perguntas Frequentes</h2>
          </div>
          
          <div className="space-y-4">
            <div className="p-6 rounded-xl border border-white/5 bg-[#0a0f1c]">
              <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" /> Meus dados financeiros estão seguros?
              </h4>
              <p className="text-slate-400 text-sm leading-relaxed">Absolutamente. O EasyFinance utiliza criptografia de ponta e infraestrutura em nuvem segura. Nós não conectamos diretamente com o seu banco, garantindo que o controle das informações permaneça exclusivamente nas suas mãos.</p>
            </div>
            
            <div className="p-6 rounded-xl border border-white/5 bg-[#0a0f1c]">
              <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                <Lock className="w-5 h-5 text-emerald-400" /> Preciso de cartão de crédito para criar a conta?
              </h4>
              <p className="text-slate-400 text-sm leading-relaxed">Não. A criação da conta inicial e a avaliação da plataforma são totalmente isentas de cartão de crédito. Você só insere dados de pagamento se decidir realizar o upgrade para o sistema completo no futuro.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA & FOOTER */}
      <footer className="bg-[#0a0f1c] pt-20 pb-10 px-6 border-t border-white/5 text-center">
        <div className="max-w-3xl mx-auto mb-20">
          <h2 className="text-4xl font-display font-bold text-white mb-6">A disciplina precede o resultado.</h2>
          <Link to="/register">
            <Button size="lg" className="h-14 px-10 text-base font-bold bg-white hover:bg-slate-200 text-[#0a0f1c] shadow-[0_0_20px_rgba(255,255,255,0.1)]">
              Iniciar Acesso Agora
            </Button>
          </Link>
        </div>
        
        <div className="flex flex-col md:flex-row items-center justify-between max-w-6xl mx-auto pt-8 border-t border-white/10 text-sm text-slate-500">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <LineChart className="w-5 h-5 text-emerald-500" />
            <span className="font-display font-bold text-white">EasyFinance</span>
            <span className="ml-2">© 2026. Todos os direitos reservados.</span>
          </div>
          <div className="flex gap-6">
            {/* Estes links precisarão de páginas ou rotas para aprovação do Mercado Pago e conformidade legal */}
            <Link to="/termos" className="hover:text-emerald-400 transition-colors">Termos de Serviço</Link>
            <Link to="/privacidade" className="hover:text-emerald-400 transition-colors">Política de Privacidade</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}