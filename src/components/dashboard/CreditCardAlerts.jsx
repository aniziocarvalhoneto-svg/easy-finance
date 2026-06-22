    import React from 'react';
import { AlertTriangle, CreditCard, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/utils/finance';
import { cn } from '@/lib/utils';

export default function CreditCardAlerts({ cards }) {
  // Cards with usage >= 80%
  const alerts = cards
    .map(card => ({
      ...card,
      pct: card.limit_amount > 0 ? ((card.used_amount || 0) / card.limit_amount) * 100 : 0,
    }))
    .filter(c => c.pct >= 80)
    .sort((a, b) => b.pct - a.pct);

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {alerts.map(card => {
        const isCritical = card.pct >= 95;
        return (
          <div
            key={card.id}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl border text-sm",
              isCritical
                ? "bg-red-500/10 border-red-500/30 text-red-400"
                : "bg-yellow-500/10 border-yellow-500/30 text-yellow-400"
            )}
          >
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-medium">{card.name}</span>
              <span className="text-xs opacity-80 ml-2">
                {formatCurrency(card.used_amount || 0)} / {formatCurrency(card.limit_amount)}
                {' '}({card.pct.toFixed(0)}%)
              </span>
            </div>
            <Link to="/credit-cards" className="flex items-center gap-1 text-xs hover:underline opacity-70 flex-shrink-0">
              Ver <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}