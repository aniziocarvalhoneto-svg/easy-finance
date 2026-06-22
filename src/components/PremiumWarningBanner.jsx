import React from 'react';

export default function PremiumWarningBanner({ daysRemaining }) {
  // Se não tem dias definidos, ou faltam mais de 3 dias, ou já venceu (negativo), esconde o banner
  if (daysRemaining === null || daysRemaining > 3 || daysRemaining < 0) return null;

  // Textos inteligentes baseados na quantidade exata de dias
  let dayText = `em ${daysRemaining} dias`;
  if (daysRemaining === 0) dayText = 'HOJE';
  if (daysRemaining === 1) dayText = 'AMANHÃ';

  return (
    <div className="bg-amber-500/10 border border-amber-500/50 text-amber-500 px-4 py-3 rounded-lg mb-6 flex items-center justify-between shadow-sm animate-pulse gap-3">
      <div className="flex items-center gap-3">
        {/* Ícone de Alerta */}
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <p className="text-sm font-medium">
          Atenção: A renovação do seu plano Premium ocorre <span className="font-bold uppercase">{dayText}</span>.
        </p>
      </div>
    </div>
  );
}