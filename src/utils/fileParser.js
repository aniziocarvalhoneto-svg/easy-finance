import Papa from 'papaparse';

/**
 * Parse a CSV file client-side using PapaParse.
 * Returns an array of transaction-like objects.
 */
export function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const transactions = results.data.map((row) => {
          // Normalize common CSV column names (PT and EN)
          const description =
            row['Descrição'] || row['Descricao'] || row['Description'] || row['Histórico'] || row['Historico'] || Object.values(row)[0] || '';
          const rawAmount =
            row['Valor'] || row['Value'] || row['Amount'] || row['Crédito'] || row['Credito'] || row['Débito'] || row['Debito'] || '0';
          const rawDate =
            row['Data'] || row['Date'] || row['Dt.Lançamento'] || row['Dt.Lancamento'] || '';

          // Parse amount: handle Brazilian format (1.234,56) and standard (1234.56)
          const cleanAmount = String(rawAmount)
            .replace(/\./g, '')
            .replace(',', '.')
            .replace(/[^0-9.\-]/g, '');
          const amount = parseFloat(cleanAmount) || 0;

          // Parse date
          let date = '';
          if (rawDate) {
            // Try DD/MM/YYYY
            const dmyMatch = rawDate.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
            if (dmyMatch) {
              date = `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
            } else {
              // Try YYYY-MM-DD or other ISO-like
              const isoDate = new Date(rawDate);
              if (!isNaN(isoDate)) {
                date = isoDate.toISOString().split('T')[0];
              }
            }
          }
          if (!date) date = new Date().toISOString().split('T')[0];

          return {
            description: description.trim(),
            amount: Math.abs(amount),
            type: amount >= 0 ? 'income' : 'expense',
            category: amount >= 0 ? 'other_income' : 'other_expense',
            date,
            payment_method: 'other',
            _raw: row,
          };
        }).filter(t => t.description);

        resolve(transactions);
      },
      error: (err) => reject(err),
    });
  });
}

/**
 * Parse an OFX/OFC file client-side (no server needed).
 * OFX is a tagged text format — we parse it with regex.
 */
export function parseOFX(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const transactions = [];

      // Extract STMTTRN blocks
      const txBlocks = text.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) || [];

      // Also handle SGML-style OFX (no closing tags)
      if (txBlocks.length === 0) {
        const lines = text.split('\n').map(l => l.trim());
        let current = null;
        for (const line of lines) {
          if (line === '<STMTTRN>') {
            current = {};
          } else if (line === '</STMTTRN>' && current) {
            if (current.DTPOSTED && current.TRNAMT && current.MEMO) {
              transactions.push(buildOFXTransaction(current));
            }
            current = null;
          } else if (current && line.startsWith('<')) {
            const match = line.match(/^<([^>]+)>(.+)$/);
            if (match) current[match[1]] = match[2].trim();
          }
        }
      } else {
        for (const block of txBlocks) {
          const get = (tag) => {
            const m = block.match(new RegExp(`<${tag}>([^<]+)`, 'i'));
            return m ? m[1].trim() : '';
          };
          transactions.push(buildOFXTransaction({
            TRNTYPE: get('TRNTYPE'),
            DTPOSTED: get('DTPOSTED'),
            TRNAMT: get('TRNAMT'),
            MEMO: get('MEMO') || get('NAME'),
          }));
        }
      }

      resolve(transactions.filter(t => t.description));
    };
    reader.onerror = () => reject(new Error('Erro ao ler o arquivo'));
    reader.readAsText(file, 'ISO-8859-1');
  });
}

function buildOFXTransaction({ TRNTYPE, DTPOSTED, TRNAMT, MEMO }) {
  const amount = parseFloat((TRNAMT || '0').replace(',', '.')) || 0;
  const isIncome = amount > 0 || TRNTYPE === 'CREDIT';

  // Parse OFX date: YYYYMMDDHHMMSS or YYYYMMDD
  let date = new Date().toISOString().split('T')[0];
  if (DTPOSTED) {
    const d = DTPOSTED.replace(/[^0-9]/g, '');
    if (d.length >= 8) {
      date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    }
  }

  return {
    description: (MEMO || '').trim(),
    amount: Math.abs(amount),
    type: isIncome ? 'income' : 'expense',
    category: isIncome ? 'other_income' : 'other_expense',
    date,
    payment_method: 'other',
  };
}