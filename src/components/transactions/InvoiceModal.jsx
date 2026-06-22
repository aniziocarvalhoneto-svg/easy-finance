import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronLeft, ChevronRight, FileText, CheckCircle2, AlertCircle, Clock, Receipt, Plus, Trash2, Pencil } from 'lucide-react';
import { formatCurrency } from '@/utils/finance';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import FileImport from '@/components/transactions/FileImport';

export default function InvoiceModal({ isOpen, onClose, card }) {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  const [monthOffset, setMonthOffset] = useState(0);
  
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState('');

  // Estados para a edição in-line de lançamentos
  const [editingTx, setEditingTx] = useState(null);
  const [editForm, setEditForm] = useState({ amount: '', description: '' });

  const { data: cardTransactions = [], isLoading } = useQuery({
    queryKey: ['invoice-transactions', card?.id],
    queryFn: async () => {
      if (!card?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('credit_card_id', card.id)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: isOpen && !!card?.id,
  });

  const today = new Date();
  const viewDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const monthName = viewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  // 1. Mutação para lançar o saldo manual
  const adjustMutation = useMutation({
    mutationFn: async (amount) => {
      const targetDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, card.due_day);
      const { data, error } = await supabase.from('transactions').insert([{
        user_id: user.id,
        description: 'Ajuste de Saldo Anterior',
        amount: parseFloat(amount),
        type: 'expense',
        category: 'outros',
        payment_method: 'credit_card',
        credit_card_id: card.id,
        date: targetDate.toISOString().split('T')[0],
        notes: 'Lançamento manual para ajuste de limite.'
      }]).select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['all-credit-transactions'] });
      setIsAdjusting(false);
      setAdjustAmount('');
    }
  });

  // 2. Mutação para Editar Lançamento Específico
  const updateTxMutation = useMutation({
    mutationFn: async ({ id, amount, description }) => {
      const { error } = await supabase.from('transactions').update({ amount, description }).eq('id', id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['all-credit-transactions'] });
      setEditingTx(null);
    }
  });

  // 3. Mutação para Excluir Lançamento Específico
  const deleteTxMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['all-credit-transactions'] });
    }
  });

  // 4. Mutação para salvar arquivo CSV
  const importFileMutation = useMutation({
    mutationFn: async (transactions) => {
      const txsToInsert = transactions.map(t => ({ ...t, user_id: user.id }));
      const { data, error } = await supabase.from('transactions').insert(txsToInsert);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['all-credit-transactions'] });
    }
  });

  // 5. Mutação para EFETUAR OU ADIANTAR O PAGAMENTO da Fatura
  const payInvoiceMutation = useMutation({
    mutationFn: async (amountToPay) => {
      const { data, error } = await supabase.from('transactions').insert([{
        user_id: user.id,
        description: `Pgto Fatura: ${card.name} (${capitalizedMonth})`,
        amount: amountToPay,
        type: 'expense',
        category: 'Pagamento de Fatura', 
        payment_method: 'pix', 
        date: today.toISOString().split('T')[0],
        notes: 'Pagamento gerado pela tela de faturas.'
      }]);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-data'] });
      alert('Fatura paga/adiantada com sucesso! O valor foi debitado do seu saldo principal.');
      onClose(); 
    }
  });

  if (!card) return null;

  const currentDay = today.getDate();
  const isCurrentMonth = monthOffset === 0;
  
  let invoiceStatus = 'Futura';
  let statusColor = 'text-muted-foreground';
  let bgColor = 'bg-secondary';
  let StatusIcon = Clock;

  if (monthOffset < 0) {
    invoiceStatus = 'Fechada / Paga';
    statusColor = 'text-emerald-500';
    bgColor = 'bg-emerald-500/10';
    StatusIcon = CheckCircle2;
  } else if (isCurrentMonth) {
    if (currentDay >= card.closing_day) {
      invoiceStatus = 'Fechada';
      statusColor = 'text-red-500';
      bgColor = 'bg-red-500/10';
      StatusIcon = AlertCircle;
    } else {
      invoiceStatus = 'Aberta';
      statusColor = 'text-blue-500';
      bgColor = 'bg-blue-500/10';
      StatusIcon = FileText;
    }
  }

  const targetMonth = viewDate.getMonth();
  const targetYear = viewDate.getFullYear();

  const currentInvoiceTransactions = cardTransactions.filter(t => {
    const txDate = new Date(t.date);
    const txMonth = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset() * 60000)).getMonth();
    const txYear = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset() * 60000)).getFullYear();
    return txMonth === targetMonth && txYear === targetYear;
  });

  const totalInvoice = currentInvoiceTransactions.reduce((acc, curr) => acc + curr.amount, 0);

  const handleManualAdjust = (e) => {
    e.preventDefault();
    if (!adjustAmount || isNaN(adjustAmount) || Number(adjustAmount) <= 0) return;
    adjustMutation.mutate(adjustAmount);
  };

  const handleSaveEdit = (txId) => {
    const amt = parseFloat(editForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert('Por favor, insira um valor válido maior que zero.');
      return;
    }
    updateTxMutation.mutate({ id: txId, amount: amt, description: editForm.description });
  };

  const handlePayInvoice = () => {
    const isAdvancing = invoiceStatus === 'Aberta' || invoiceStatus === 'Futura';
    const actionText = isAdvancing ? 'adiantar' : 'pagar';
    const confirmMessage = `Você está prestes a debitar ${formatCurrency(totalInvoice)} da sua conta para ${actionText} a fatura do cartão ${card.name}.\n\nDeseja confirmar?`;
    
    if (window.confirm(confirmMessage)) {
      payInvoiceMutation.mutate(totalInvoice);
    }
  };

  const isAdvancingInvoice = invoiceStatus === 'Aberta' || invoiceStatus === 'Futura';

  return (
    <Dialog open={isOpen} onOpenChange={(v) => { 
      if (!v) { 
        onClose(); 
        setMonthOffset(0); 
        setIsAdjusting(false); 
        setEditingTx(null);
      } 
    }}>
      <DialogContent className="sm:max-w-2xl bg-card border-border p-0 overflow-hidden flex flex-col max-h-[85vh]">
        
        <div className="p-6 text-white relative" style={{ backgroundColor: card.color || '#8b5cf6' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-10 -translate-y-10 translate-x-10 bg-white" />
          <DialogHeader className="relative z-10">
            <DialogTitle className="font-display text-2xl text-white flex items-center gap-2">
              <Receipt className="w-6 h-6" />
              Faturas: {card.name}
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-secondary/30">
          <Button variant="ghost" size="icon" onClick={() => { setMonthOffset(prev => prev - 1); setIsAdjusting(false); setEditingTx(null); }}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
          
          <div className="text-center">
            <h3 className="font-semibold text-lg">{capitalizedMonth}</h3>
            <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium mt-1", bgColor, statusColor)}>
              <StatusIcon className="w-3.5 h-3.5" />
              {invoiceStatus}
            </div>
          </div>

          <Button variant="ghost" size="icon" onClick={() => { setMonthOffset(prev => prev + 1); setIsAdjusting(false); setEditingTx(null); }}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>

        <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
          <div className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Valor da Fatura</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalInvoice)}</p>
          </div>
          <div className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Vencimento</p>
            <p className="text-2xl font-semibold text-foreground">
              {card.due_day}/{String(viewDate.getMonth() + 1).padStart(2, '0')}
            </p>
          </div>
        </div>

        <div className="overflow-y-auto p-6 space-y-4 flex-1">
          <h4 className="font-medium text-sm text-muted-foreground">Lançamentos desta fatura</h4>
          
          {isLoading ? (
             <div className="text-center py-8 text-muted-foreground text-sm">Carregando lançamentos...</div>
          ) : currentInvoiceTransactions.length > 0 ? (
            <div className="space-y-3">
              {currentInvoiceTransactions.map((tx, i) => {
                const txDate = new Date(tx.date);
                const displayDate = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset() * 60000)).toLocaleDateString('pt-BR');

                // MODO DE EDIÇÃO IN-LINE
                if (editingTx === tx.id) {
                  return (
                    <motion.div 
                      key={tx.id}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="p-3 rounded-lg border border-primary/50 bg-secondary/50 space-y-3"
                    >
                      <div className="space-y-1">
                        <Input 
                          value={editForm.description} 
                          onChange={e => setEditForm({...editForm, description: e.target.value})} 
                          placeholder="Descrição da compra" 
                          className="bg-card h-9 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Input 
                          type="number" step="0.01" min="0" 
                          value={editForm.amount} 
                          onChange={e => setEditForm({...editForm, amount: e.target.value})} 
                          placeholder="Valor (R$)" 
                          className="bg-card h-9 text-sm flex-1"
                        />
                        <Button size="sm" variant="outline" onClick={() => setEditingTx(null)}>Cancelar</Button>
                        <Button size="sm" className="bg-primary text-primary-foreground" disabled={updateTxMutation.isPending} onClick={() => handleSaveEdit(tx.id)}>
                          {updateTxMutation.isPending ? '...' : 'Salvar'}
                        </Button>
                      </div>
                    </motion.div>
                  )
                }

                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    key={tx.id} 
                    className="group flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{tx.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{displayDate}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {/* Botoes de Ação (Aparecem no Hover) */}
                      <div className="flex gap-1 opacity-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                        <Button 
                          size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" 
                          onClick={() => { setEditingTx(tx.id); setEditForm({ amount: tx.amount, description: tx.description }); }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button 
                          size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" 
                          onClick={() => { if(window.confirm('Excluir este lançamento permanentemente?')) deleteTxMutation.mutate(tx.id); }}
                          disabled={deleteTxMutation.isPending}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold text-sm">{formatCurrency(tx.amount)}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider">{tx.category}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10">
              <Receipt className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground text-sm mb-6">Nenhum lançamento encontrado para este mês.</p>
              
              {isAdjusting ? (
                <form onSubmit={handleManualAdjust} className="max-w-xs mx-auto space-y-3 animate-in fade-in slide-in-from-bottom-2">
                  <Input 
                    type="number" 
                    step="0.01" 
                    min="0"
                    placeholder="Valor total da fatura (R$)" 
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    autoFocus
                    className="text-center bg-secondary border-border"
                  />
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setIsAdjusting(false)}>Cancelar</Button>
                    <Button type="submit" className="flex-1" disabled={adjustMutation.isPending}>Salvar</Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Button variant="outline" className="w-full sm:w-auto gap-2" onClick={() => setIsAdjusting(true)}>
                    <Plus className="w-4 h-4" /> Lançar Saldo Manual
                  </Button>
                  
                  <FileImport 
                    onImport={(txs) => importFileMutation.mutate(txs)}
                    cardId={card.id}
                    buttonText="Importar Fatura (CSV)"
                    buttonVariant="secondary"
                    buttonClassName="w-full sm:w-auto"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border bg-secondary/30 flex justify-end">
          <Button 
            className={cn("w-full sm:w-auto text-white", isAdvancingInvoice ? "bg-blue-600 hover:bg-blue-700" : "bg-emerald-600 hover:bg-emerald-700")}
            disabled={totalInvoice === 0 || payInvoiceMutation.isPending}
            onClick={handlePayInvoice}
          >
            {payInvoiceMutation.isPending ? 'Processando...' : (isAdvancingInvoice ? 'Adiantar Fatura' : 'Pagar Fatura')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}