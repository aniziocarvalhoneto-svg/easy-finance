import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Pencil, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, getCategoryInfo } from '@/utils/finance';
import { cn } from '@/lib/utils';

export default function TransactionList({ transactions, onEdit, onDelete }) {
  if (!transactions?.length) return null;

  // Group by date
  const grouped = transactions.reduce((acc, t) => {
    const key = t.date;
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {sortedDates.map(date => (
          <motion.div
            key={date}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 px-1">
              {formatDate(date)}
            </p>
            <div className="space-y-2">
              {grouped[date].map(transaction => {
                const cat = getCategoryInfo(transaction.category);
                const isIncome = transaction.type === 'income';

                return (
                  <div
                    key={transaction.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/20 transition-all group"
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: cat.color + '20' }}
                    >
                      {isIncome ? (
                        <TrendingUp className="w-4 h-4" style={{ color: cat.color }} />
                      ) : (
                        <TrendingDown className="w-4 h-4" style={{ color: cat.color }} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{transaction.description}</p>
                      <p className="text-xs text-muted-foreground">{cat.label}</p>
                    </div>
                    <div className="text-right">
                      <p className={cn(
                        "text-sm font-semibold tabular-nums",
                        isIncome ? "text-emerald-400" : "text-foreground"
                      )}>
                        {isIncome ? '+' : '-'} {formatCurrency(Math.abs(transaction.amount))}
                      </p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {onEdit && (
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onEdit(transaction)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {onDelete && (
                        <Button size="icon" variant="ghost" className="h-8 w-8 hover:text-destructive" onClick={() => onDelete(transaction)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}