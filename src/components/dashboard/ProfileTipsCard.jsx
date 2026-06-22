import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lightbulb, ChevronRight, RefreshCw, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PROFILES } from '@/hooks/useBehavioralProfile';

export default function ProfileTipsCard({ profile, profileData, isLoading }) {
  const [tipIndex, setTipIndex] = useState(0);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 animate-pulse">
        <div className="h-4 bg-secondary rounded w-1/2 mb-3" />
        <div className="h-3 bg-secondary rounded w-full mb-2" />
        <div className="h-3 bg-secondary rounded w-3/4" />
      </div>
    );
  }

  // CORREÇÃO: Adicionado o || !profile para proteger a renderização
  // Se não tem dados no banco OU se o perfil é 'indefinido', mostra o botão de Fazer Anamnese
  if (!profileData || !profile) {
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-display font-semibold">Perfil Comportamental</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Descubra seu perfil financeiro e receba dicas personalizadas para melhorar seus hábitos.
        </p>
        <Link
          to="/behavioral-profile"
          className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
        >
          Fazer anamnese <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
    );
  }

  const tips = profile?.tips || [];
  
  // Trava de segurança extra: se o perfil existir mas não tiver dicas cadastradas
  if (tips.length === 0) return null;

  const currentTip = tips[tipIndex % tips.length];

  const nextTip = () => setTipIndex(i => (i + 1) % tips.length);

  return (
    <div className={cn("rounded-xl border bg-card p-5 space-y-3", profile.borderColor)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{profile.emoji}</span>
          <div>
            <h3 className="text-sm font-display font-semibold leading-none">Dica para você</h3>
            <p className={cn("text-xs mt-0.5", profile.color)}>{profile.label}</p>
          </div>
        </div>
        <button
          onClick={nextTip}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          title="Próxima dica"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className={cn("rounded-lg p-3 border", profile.bgColor, profile.borderColor)}>
        <div className="flex gap-2.5">
          <span className="text-base flex-shrink-0 mt-0.5">{currentTip.icon}</span>
          <div>
            <p className={cn("text-xs font-semibold mb-0.5", profile.color)}>{currentTip.title}</p>
            <p className="text-xs text-muted-foreground leading-relaxed">{currentTip.text}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {tips.map((_, i) => (
            <button
              key={i}
              onClick={() => setTipIndex(i)}
              className={cn(
                "w-1.5 h-1.5 rounded-full transition-all",
                i === tipIndex % tips.length ? 'bg-primary scale-125' : 'bg-secondary hover:bg-muted-foreground/30'
              )}
            />
          ))}
        </div>
        <Link
          to="/behavioral-profile"
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5"
        >
          Refazer <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}