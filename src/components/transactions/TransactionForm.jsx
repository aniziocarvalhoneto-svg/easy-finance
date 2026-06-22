import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CATEGORIES, PAYMENT_METHODS } from '@/utils/finance';
import { TrendingUp, TrendingDown } from 'lucide-react';
import TagInput from './TagInput';

export default function TransactionForm({ open, onClose, onSubmit, initialData }) {
  const { user } = useOutletContext();

  const [form, setForm] = useState(initialData || {
    description: '',
    amount: '',
    type: 'expense',
    category: '',
    date: new Date().toISOString().split('T')[0],
    payment_method: 'pix',
    credit_card_id: '',
    installments: 1,
    tags: [],
    notes: '',
  });

  // Busca os cartões do usuário para preencher a lista de seleção
  const { data: userCards = [] } = useQuery({
    queryKey: ['credit-cards-select', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('credit_cards')
        .select('id, name, last_four')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data || [];
    },
    enabled: open && !!user?.id,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    let cardId = form.credit_card_id;

    // BLINDAGEM: Verifica método de pagamento e ajusta o ID do cartão
    if (form.payment_method === 'credit_card') {
      if (!cardId || cardId === 'none') {
        alert("Por favor, selecione um cartão de crédito.");
        return;
      }
    } else {
      // Se não for crédito, força para nulo para não quebrar o banco de dados (erro UUID)
      cardId = null; 
    }

    onSubmit({
      ...form,
      credit_card_id: cardId, // Envia null ou o ID validado
      amount: parseFloat(form.amount),
      installments: parseInt(form.installments) || 1,
    });
  };

  const categories = CATEGORIES[form.type] || [];
  const isCreditCard = form.payment_method === 'credit_card';

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display">
            {initialData ? 'Editar Transação' : 'Nova Transação'}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm">
            Preencha os detalhes da sua movimentação financeira.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs value={form.type} onValueChange={(v) => setForm({ ...form, type: v, category: '' })}>
            <TabsList className="w-full bg-secondary">
              <TabsTrigger value="expense" className="flex-1 gap-2 data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400">
                <TrendingDown className="w-4 h-4" /> Despesa
              </TabsTrigger>
              <TabsTrigger value="income" className="flex-1 gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400">
                <TrendingUp className="w-4 h-4" /> Receita
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ex: Supermercado, Salário..."
              required
              className="bg-secondary border-border"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{isCreditCard ? 'Valor Total (R$)' : 'Valor (R$)'}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0,00"
                required
                className="bg-secondary border-border"
              />
            </div>
            <div className="space-y-2">
              <Label>Data da Compra</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
                className="bg-secondary border-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="bg-secondary border-border">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => (
                    <SelectItem key={c.value} value={c.value}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Pagamento</Label>
              <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
                <SelectTrigger className="bg-secondary border-border">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* NOVOS CAMPOS: Aparecem apenas se for Cartão de Crédito e for uma Despesa */}
          {isCreditCard && form.type === 'expense' && (
            <div className="grid grid-cols-3 gap-3 p-3 bg-secondary/30 rounded-lg border border-border">
              <div className="col-span-2 space-y-2">
                <Label>Qual Cartão?</Label>
                <Select value={form.credit_card_id} onValueChange={(v) => setForm({ ...form, credit_card_id: v })}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Selecione o cartão" />
                  </SelectTrigger>
                  <SelectContent>
                    {userCards.length > 0 ? (
                      userCards.map(card => (
                        <SelectItem key={card.id} value={card.id}>
                          {card.name} {card.last_four && `(•••• ${card.last_four})`}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>Nenhum cartão cadastrado</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1 space-y-2">
                <Label>Parcelas</Label>
                <Input
                  type="number"
                  min="1"
                  max="48"
                  value={form.installments}
                  onChange={(e) => setForm({ ...form, installments: e.target.value })}
                  required
                  className="bg-background border-border"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Tags</Label>
            <TagInput tags={form.tags || []} onChange={(tags) => setForm({ ...form, tags })} />
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Notas adicionais..."
              className="bg-secondary border-border h-20"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground">
              {initialData ? 'Salvar Edição' : 'Adicionar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}