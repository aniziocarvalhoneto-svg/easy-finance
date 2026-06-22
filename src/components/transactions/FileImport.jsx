import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, X, Check, AlertCircle, Loader2 } from 'lucide-react';
import { parseCSV, parseOFX } from '@/utils/fileParser';
import { formatCurrency } from '@/utils/finance';
import { cn } from '@/lib/utils';

export default function FileImport({ 
  onImport, 
  cardId, // <-- Nova prop para inteligência de cartões
  buttonText = "Importar arquivo", // <-- Nova prop para flexibilidade visual
  buttonVariant = "outline",
  buttonClassName 
}) {
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState([]);
  const inputRef = useRef();

  const reset = () => {
    setParsed(null);
    setError('');
    setSelected([]);
  };

  const handleFile = async (file) => {
    setLoading(true);
    setError('');
    setParsed(null);
    try {
      const name = file.name.toLowerCase();
      let transactions;
      if (name.endsWith('.csv')) {
        transactions = await parseCSV(file);
      } else if (name.endsWith('.ofx') || name.endsWith('.ofc')) {
        transactions = await parseOFX(file);
      } else {
        setError('Formato não suportado. Use CSV ou OFX.');
        setLoading(false);
        return;
      }
      setParsed(transactions);
      setSelected(transactions.map((_, i) => i));
    } catch (e) {
      setError('Erro ao processar arquivo: ' + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleImport = () => {
    let toImport = parsed.filter((_, i) => selected.includes(i));
    
    // INTELIGÊNCIA: Se o componente recebeu o ID de um cartão,
    // ele injeta os dados automaticamente em todas as linhas
    if (cardId) {
      toImport = toImport.map(t => ({
        ...t,
        payment_method: 'credit_card',
        credit_card_id: cardId,
        type: 'expense' // Garante que compras de fatura entrem como despesa
      }));
    }

    onImport(toImport);
    setOpen(false);
    reset();
  };

  const toggleRow = (i) =>
    setSelected(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);

  const toggleAll = () =>
    setSelected(selected.length === parsed.length ? [] : parsed.map((_, i) => i));

  return (
    <>
      {/* Botão Gatilho Dinâmico */}
      <Button
        variant={buttonVariant}
        className={cn("gap-2", buttonClassName || "border-dashed border-primary/40 text-primary hover:bg-primary/5")}
        onClick={() => { setOpen(true); reset(); }}
      >
        <Upload className="w-4 h-4" /> {buttonText}
      </Button>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
        <DialogContent className="sm:max-w-2xl bg-card border-border max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" /> Importar Transações
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4">
            {!parsed && !loading && (
              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer",
                  dragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50 hover:bg-primary/5"
                )}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.ofx,.ofc"
                  className="hidden"
                  onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
                />
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium mb-1">Arraste seu arquivo aqui</p>
                <p className="text-sm text-muted-foreground mb-3">ou clique para selecionar</p>
                <div className="flex justify-center gap-2">
                  <Badge variant="secondary">CSV</Badge>
                  <Badge variant="secondary">OFX</Badge>
                  <Badge variant="secondary">OFC</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Processamento 100% local — seus dados não saem do dispositivo
                </p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">Processando arquivo...</p>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {parsed && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{parsed.length}</span> transações encontradas
                  </p>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={toggleAll} className="text-xs">
                      {selected.length === parsed.length ? 'Desmarcar tudo' : 'Selecionar tudo'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setParsed(null); setError(''); }} className="text-xs gap-1">
                      <X className="w-3 h-3" /> Trocar arquivo
                    </Button>
                  </div>
                </div>

                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="max-h-72 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-secondary text-muted-foreground">
                        <tr>
                          <th className="w-10 p-3 text-left"><input type="checkbox" checked={selected.length === parsed.length} onChange={toggleAll} className="accent-primary" /></th>
                          <th className="p-3 text-left font-medium">Descrição</th>
                          <th className="p-3 text-left font-medium">Data</th>
                          <th className="p-3 text-left font-medium">Tipo</th>
                          <th className="p-3 text-right font-medium">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsed.map((t, i) => (
                          <tr
                            key={i}
                            onClick={() => toggleRow(i)}
                            className={cn(
                              "border-t border-border cursor-pointer transition-colors",
                              selected.includes(i) ? "bg-primary/5" : "hover:bg-secondary/50 opacity-50"
                            )}
                          >
                            <td className="p-3">
                              <div className="w-4 h-4 rounded border border-border flex items-center justify-center bg-card">
                                {selected.includes(i) && <Check className="w-3 h-3 text-primary" />}
                              </div>
                            </td>
                            <td className="p-3 max-w-[200px] truncate">{t.description}</td>
                            <td className="p-3 text-muted-foreground whitespace-nowrap">{t.date}</td>
                            <td className="p-3">
                              <Badge variant="secondary" className={cn("text-xs", t.type === 'income' ? 'text-emerald-400' : 'text-red-400')}>
                                {t.type === 'income' ? 'Receita' : 'Despesa'}
                              </Badge>
                            </td>
                            <td className={cn("p-3 text-right font-medium tabular-nums", t.type === 'income' ? 'text-emerald-400' : '')}>
                              {formatCurrency(t.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          {parsed && (
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => { setOpen(false); reset(); }} className="flex-1">
                Cancelar
              </Button>
              <Button
                onClick={handleImport}
                disabled={selected.length === 0}
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
              >
                <Upload className="w-4 h-4" />
                Importar {selected.length} transaç{selected.length === 1 ? 'ão' : 'ões'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}