import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext } from 'react-router-dom';
import { Plus, Search, Tag, ArrowRightLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PageHeader from '@/components/shared/PageHeader';
import TransactionList from '@/components/transactions/TransactionList';
import TransactionForm from '@/components/transactions/TransactionForm';
import EmptyState from '@/components/shared/EmptyState';
import { ALL_CATEGORIES } from '@/utils/finance';
import FileImport from '@/components/transactions/FileImport';

export default function Transactions() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  
  // Filtros
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  
  // Controle de Mês e Ano (Esconde as parcelas futuras)
  const [currentDate, setCurrentDate] = useState(new Date());

  // LER DADOS DO SUPABASE
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // CRIAR DADO COM MOTOR DE FECHAMENTO E REGIME DE CAIXA
  const createMutation = useMutation({
    mutationFn: async (transactionData) => {
      const { installments, ...baseData } = transactionData;
      
      // BLINDAGEM DO BANCO DE DADOS: Transforma string vazia do form em null oficial
      baseData.credit_card_id = baseData.credit_card_id || null;
      
      // Se for Cartão de Crédito e for Despesa, aplicamos a inteligência de Faturas
      if (baseData.type === 'expense' && baseData.payment_method === 'credit_card') {
        
        // 1. Busca os dados do cartão
        const { data: card, error: cardErr } = await supabase
          .from('credit_cards')
          .select('closing_day, due_day')
          .eq('id', baseData.credit_card_id)
          .single();
          
        if (cardErr) throw cardErr;

        const purchaseDate = new Date(baseData.date);
        const purchaseDay = purchaseDate.getDate();
        
        // 2. Calcula o deslocamento da primeira fatura (Matemática Brasileira de Cartões)
        let firstInvoiceMonthOffset = 0;

        // Regra A: Se o dia de vencimento for numericamente menor ou igual ao fechamento (Ex: Fecha 25, Vence 05),
        // o vencimento obrigatoriamente já pertence ao mês calendário seguinte.
        if (card.due_day <= card.closing_day) {
          firstInvoiceMonthOffset += 1;
        }

        // Regra B: Se o usuário comprou no dia do fechamento ou depois, a compra perdeu a fatura atual
        // e pula para a próxima.
        if (purchaseDay >= card.closing_day) {
          firstInvoiceMonthOffset += 1;
        }

        const partialAmount = Number((baseData.amount / installments).toFixed(2));
        const transactionsToInsert = [];
        
        // Formatador para salvar a data original na observação
        const originalDateFormatted = purchaseDate.toLocaleDateString('pt-BR');

        // 3. Gera as linhas travadas no dia do vencimento da fatura
        for (let i = 0; i < installments; i++) {
          // A data de impacto no caixa será o dia de vencimento
          let instDate = new Date(
            purchaseDate.getFullYear(), 
            purchaseDate.getMonth() + firstInvoiceMonthOffset + i, 
            card.due_day
          );
          
          transactionsToInsert.push({
            ...baseData,
            user_id: user.id,
            amount: partialAmount,
            // Adiciona o marcador de parcela se houver mais de uma
            description: installments > 1 ? `${baseData.description} (${i + 1}/${installments})` : baseData.description, 
            // Salva a data original nas anotações para o usuário não se perder
            notes: baseData.notes ? `${baseData.notes}\n[Compra original: ${originalDateFormatted}]` : `Compra original: ${originalDateFormatted}`,
            // A data oficial do banco de dados passa a ser o Vencimento (Regime de Caixa)
            date: instDate.toISOString().split('T')[0] 
          });
        }

        // Ajuste fino de centavos na última parcela (evita erros como 100/3 = 33.33)
        if (installments > 1) {
            const totalPartial = partialAmount * installments;
            const diff = baseData.amount - totalPartial;
            if (diff !== 0) {
                transactionsToInsert[installments - 1].amount += Number(diff.toFixed(2));
            }
        }

        const { data, error } = await supabase.from('transactions').insert(transactionsToInsert).select();
        if (error) throw error;
        return data;
      }
      
      // Se não for crédito (Pix, Dinheiro, Débito), o impacto no caixa é imediato
      const { data, error } = await supabase.from('transactions').insert([{ ...baseData, user_id: user.id }]).select();
      if (error) throw error;
      return data;
    },
   onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setShowForm(false);
      
      // Verifica se a transação recém-criada foi no crédito
      if (variables.type === 'expense' && variables.payment_method === 'credit_card') {
        alert(`Sucesso! Como foi uma compra no crédito, as parcelas foram lançadas diretamente nos meses de vencimento da fatura.`);
      } else {
        alert('Transação adicionada com sucesso!');
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { installments, ...baseData } = data;
      
      // BLINDAGEM DO BANCO DE DADOS NA EDIÇÃO
      baseData.credit_card_id = baseData.credit_card_id || null;

      const { error } = await supabase.from('transactions').update(baseData).eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setEditingTx(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  });

  const handleImport = async (importedTransactions) => {
    const transactionsWithUser = importedTransactions.map(t => ({ ...t, user_id: user.id }));
    const { error } = await supabase.from('transactions').insert(transactionsWithUser);
    if (!error) queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const allTags = [...new Set(transactions.flatMap(t => t.tags || []))].sort();

  // Aplicação dos Filtros de Tela (Incluindo o Mês/Ano atual)
  const targetMonth = currentDate.getMonth();
  const targetYear = currentDate.getFullYear();

  const filtered = transactions.filter(t => {
    // Filtro de Data
    const txDate = new Date(t.date);
    // Para garantir fuso horário correto da string YYYY-MM-DD
    const txMonth = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset()*60000)).getMonth();
    const txYear = new Date(txDate.getTime() + Math.abs(txDate.getTimezoneOffset()*60000)).getFullYear();
    
    const matchMonth = txMonth === targetMonth && txYear === targetYear;

    const matchSearch = !search || t.description?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || t.type === typeFilter;
    const matchCategory = categoryFilter === 'all' || t.category === categoryFilter;
    const matchTag = !tagFilter || (t.tags || []).includes(tagFilter);
    
    return matchMonth && matchSearch && matchType && matchCategory && matchTag;
  });

  // Funções de Navegação de Mês
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const monthName = currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <PageHeader title="Transações" description="Gerencie suas receitas e despesas">
        <FileImport onImport={handleImport} />
        <Button onClick={() => setShowForm(true)} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
          <Plus className="w-4 h-4" /> Nova Transação
        </Button>
      </PageHeader>

      {/* Navegador de Meses */}
      <div className="flex items-center justify-between bg-card border border-border rounded-xl p-3 mb-6">
        <Button variant="ghost" size="icon" onClick={prevMonth}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-lg font-semibold capitalize">{monthName}</h2>
        <Button variant="ghost" size="icon" onClick={nextMonth}>
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar transações..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36 bg-card border-border">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="income">Receitas</SelectItem>
            <SelectItem value="expense">Despesas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-40 bg-card border-border">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {ALL_CATEGORIES.map(c => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {allTags.length > 0 && (
          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="w-44 bg-card border-border">
              <Tag className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as tags</SelectItem>
              {allTags.map(tag => (
                <SelectItem key={tag} value={tag}>{tag}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {filtered.length > 0 ? (
        <TransactionList
          transactions={filtered}
          onEdit={(t) => setEditingTx(t)}
          onDelete={(t) => deleteMutation.mutate(t.id)}
        />
      ) : (
        <EmptyState
          icon={ArrowRightLeft}
          title="Nenhuma transação neste mês"
          description="Avance os meses ou adicione um novo lançamento."
          actionLabel="Adicionar Transação"
          onAction={() => setShowForm(true)}
        />
      )}

      <TransactionForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={(data) => createMutation.mutate(data)}
      />

      {editingTx && (
        <TransactionForm
          open={!!editingTx}
          onClose={() => setEditingTx(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editingTx.id, data })}
          initialData={editingTx}
        />
      )}
    </div>
  );
}