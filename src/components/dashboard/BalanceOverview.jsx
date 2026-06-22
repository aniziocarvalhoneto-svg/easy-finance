import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { formatCurrency } from '@/utils/finance';
import StatCard from '@/components/shared/StatCard';

export default function BalanceOverview({ income, expenses, balance }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard
        title="Receitas"
        value={formatCurrency(income)}
        icon={TrendingUp}
        iconClassName="bg-emerald-500/10"
        className="border-emerald-500/20"
      />
      <StatCard
        title="Despesas"
        value={formatCurrency(expenses)}
        icon={TrendingDown}
        iconClassName="bg-red-500/10"
        className="border-red-500/20"
      />
      <StatCard
        title="Saldo"
        value={formatCurrency(balance)}
        icon={Scale}
        className={balance >= 0 ? "border-emerald-500/20" : "border-red-500/20"}
      />
    </div>
  );
}