import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { cn } from '@/lib/utils';

// ARMADILHA GLOBAL: Fica fora do componente para capturar o evento do Chrome
// imediatamente no carregamento do site, antes mesmo do usuário logar.
let globalPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  globalPrompt = e;
});

export default function InstallPWA({ collapsed }) {
  // Inicializa o estado já checando se a armadilha global pegou algo
  const [eventoInstalacao, setEventoInstalacao] = useState(globalPrompt);

  useEffect(() => {
    const prepararInstalacao = (e) => {
      e.preventDefault();
      globalPrompt = e;
      setEventoInstalacao(e);
    };

    // Prevenção extra: atualiza o estado se a variável global foi preenchida 
    // milissegundos antes do useEffect rodar.
    if (globalPrompt) {
      setEventoInstalacao(globalPrompt);
    }

    // Continua escutando caso o evento dispare atrasado por algum motivo
    window.addEventListener('beforeinstallprompt', prepararInstalacao);

    return () => {
      window.removeEventListener('beforeinstallprompt', prepararInstalacao);
    };
  }, []);

  const dispararInstalacao = async () => {
    if (!eventoInstalacao) return;
    
    // Mostra o pop-up nativo de instalação do Chrome
    eventoInstalacao.prompt();
    
    // Aguarda o usuário clicar em "Instalar" ou "Cancelar"
    const { outcome } = await eventoInstalacao.userChoice;
    
    // Se o usuário aceitar, limpamos o evento para esconder o botão
    if (outcome === 'accepted') {
      setEventoInstalacao(null);
      globalPrompt = null;
    }
  };

  // Se não tem evento salvo, o botão se esconde
  if (!eventoInstalacao) return null;

  return (
    <button 
      onClick={dispararInstalacao} 
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full mb-1",
        "text-slate-300 hover:text-white bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 hover:border-slate-600",
        collapsed && "justify-center px-0"
      )}
    >
      <Download className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span>Instalar App</span>}
    </button>
  );
}