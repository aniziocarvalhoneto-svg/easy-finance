import React from 'react';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, getRule503020 } from '@/utils/finance';
import { cn } from '@/lib/utils';

export default function Rule503020({ income, expenses, transactions }) {
  const rule = getRule503020(income);

  // Categorize expenses
  const needsCategories = ['housing', 'food', 'transport', 'health', 'bills'];
  const savingsCategories = ['investments'];

  const needs = transactions
    .filter(t => t.type === 'expense' && needsCategories.includes(t.category))
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const savings = transactions
    .filter(t => t.type === 'income' && savingsCategories.includes(t.category))
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const wants = expenses - needs;

  const items = [
    { label: 'Necessidades', target: rule.needs, actual: needs, percent: 50, color: 'bg-blue-500' },
    { label: 'Desejos', target: rule.wants, actual: wants, percent: 30, color: 'bg-purple-500' },
    { label: 'Poupança', target: rule.savings, actual: savings, percent: 20, color: 'bg-emerald-500' },
  ];

  if (income === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="text-sm font-display font-semibold mb-1">Regra 50/30/20</h3>
      <p className="text-xs text-muted-foreground mb-4">Baseado na sua receita mensal</p>
      <div className="space-y-4">
        {items.map(item => {
          const pct = income > 0 ? (item.actual / income) * 100 : 0;
          const overBudget = pct > item.percent;
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{item.label} ({item.percent}%)</span>
                <span className={cn(
                  "tabular-nums",
                  overBudget ? "text-red-400" : "text-muted-foreground"
                )}>
                  {formatCurrency(item.actual)} / {formatCurrency(item.target)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", item.color, overBudget && "bg-red-500")}
                  style={{ width: `${Math.min(pct / item.percent * 100, 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}