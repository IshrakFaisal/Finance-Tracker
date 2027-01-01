import { CheckCircle2, FileText, Upload, XCircle } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { sampleCsv } from '../constants';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import {
  makeTransactionsFromCsvRows,
  parseCsv,
  type CsvValidationRow,
  validateCsvRows
} from '../lib/csv';

export function ImportPage() {
  const { data: accounts } = useDbQuery(() => db.accounts.orderBy('name').toArray(), []);
  const { data: categories } = useDbQuery(() => db.categories.orderBy('name').toArray(), []);
  const [rows, setRows] = useState<CsvValidationRow[]>([]);
  const [parseError, setParseError] = useState('');
  const validRows = rows.filter((row) => row.errors.length === 0);
  const invalidRows = rows.length - validRows.length;

  async function handleFile(file: File) {
    const text = await file.text();
    const parsed = parseCsv(text);
    if (parsed.errors.length) {
      setParseError(parsed.errors.map((error) => error.message).join(', '));
      setRows([]);
      return;
    }
    setParseError('');
    setRows(validateCsvRows(parsed.data, accounts, categories));
  }

  async function importRows() {
    if (!rows.length || invalidRows > 0) return;
    await db.transactions.bulkAdd(makeTransactionsFromCsvRows(rows));
    setRows([]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="CSV Import"
        description="Preview transactions, fix row errors, and import only valid local data."
      />

      <section className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <div className="space-y-6">
          <div className="panel p-5">
            <h2 className="text-base font-semibold text-slate-950">Upload CSV</h2>
            <p className="mt-1 text-sm text-slate-500">
              Columns must be date, amount, type, category, account, note.
            </p>
            <label className="mt-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center hover:bg-slate-100">
              <Upload size={24} className="text-slate-500" aria-hidden="true" />
              <span className="mt-2 text-sm font-semibold text-slate-800">Choose a CSV file</span>
              <input
                className="sr-only"
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  // Without this, picking the same file again after fixing it does nothing.
                  event.target.value = '';
                  if (file) void handleFile(file);
                }}
              />
            </label>
            {parseError ? <p className="mt-3 text-sm text-coral">{parseError}</p> : null}
            <button
              className="btn btn-primary mt-4 w-full"
              type="button"
              disabled={!rows.length || invalidRows > 0}
              onClick={() => void importRows()}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              Import valid preview
            </button>
          </div>

          <div className="panel p-5">
            <div className="flex items-center gap-2">
              <FileText size={18} aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-950">Sample CSV</h2>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-md bg-slate-950 p-3 text-xs text-white">
              {sampleCsv}
            </pre>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-950">Preview</h2>
            <p className="text-sm text-slate-500">
              {rows.length
                ? `${validRows.length} valid rows, ${invalidRows} rows need fixes`
                : 'Upload a file to validate rows before import.'}
            </p>
          </div>
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Row</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.rowNumber}>
                      <td className="table-cell">{row.rowNumber}</td>
                      <td className="table-cell">{row.raw.date}</td>
                      <td className="table-cell">{row.raw.type}</td>
                      <td className="table-cell">{row.raw.category}</td>
                      <td className="table-cell">{row.raw.account}</td>
                      <td className="table-cell text-right">{row.raw.amount}</td>
                      <td className="table-cell">
                        {row.errors.length ? (
                          <span className="inline-flex items-center gap-2 text-coral">
                            <XCircle size={16} aria-hidden="true" />
                            {row.errors.join('; ')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-sage">
                            <CheckCircle2 size={16} aria-hidden="true" />
                            Ready
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No preview yet"
                message="CSV rows will appear here with row-level validation results."
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
