import { DatabaseBackup, Download, FileDown, ShieldCheck, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { db, replaceAllData } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import {
  createBackup,
  describeBackupErrors,
  downloadTextFile,
  removeOrphanedBudgets,
  validateBackup
} from '../lib/backup';
import { transactionsToCsv } from '../lib/csv';
import { settingsSchema } from '../lib/validation';

export function SettingsPage() {
  const { data: accounts } = useDbQuery(() => db.accounts.toArray(), []);
  const { data: transactions } = useDbQuery(() => db.transactions.toArray(), []);
  const { data: categories } = useDbQuery(() => db.categories.toArray(), []);
  const { data: budgets } = useDbQuery(() => db.budgets.toArray(), []);
  const { data: settings } = useDbQuery(() => db.settings.toArray(), []);
  const currentSettings = settings[0] ?? {
    id: 'app',
    defaultCurrency: 'USD',
    firstRunCompleted: true
  };
  const [defaultCurrency, setDefaultCurrency] = useState(currentSettings.defaultCurrency);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDefaultCurrency(currentSettings.defaultCurrency);
  }, [currentSettings.defaultCurrency]);

  async function saveSettings() {
    const parsed = settingsSchema.safeParse({ defaultCurrency });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid settings');
      setMessage('');
      return;
    }

    await db.settings.put({
      id: 'app',
      defaultCurrency: parsed.data.defaultCurrency.toUpperCase(),
      firstRunCompleted: true
    });
    setError('');
    setMessage('Settings saved locally.');
  }

  function exportBackup() {
    const backup = createBackup({ accounts, transactions, categories, budgets, settings });
    downloadTextFile(
      `finance-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
  }

  function exportTransactions() {
    downloadTextFile(
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      transactionsToCsv(transactions, accounts, categories),
      'text/csv'
    );
  }

  async function importBackup(file: File) {
    setError('');
    setMessage('');

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(await file.text());
    } catch {
      setError('Backup file must be valid JSON.');
      return;
    }

    const parsedBackup = validateBackup(parsedJson);
    if (!parsedBackup.success) {
      setError(describeBackupErrors(parsedBackup.error));
      return;
    }

    const { data, removedCount } = removeOrphanedBudgets(parsedBackup.data.data);
    const confirmed = confirm(
      `Replace all current data with this backup?\n\n` +
        `Now: ${accounts.length} accounts, ${transactions.length} transactions\n` +
        `Backup: ${data.accounts.length} accounts, ${data.transactions.length} transactions\n\n` +
        `This can't be undone. Export a backup first if you want to keep your current data.`
    );
    if (!confirmed) return;

    try {
      await replaceAllData(data);
      setMessage(
        removedCount
          ? `Backup imported locally. Budgets skipped because their category no longer exists: ${removedCount}.`
          : 'Backup imported locally.'
      );
    } catch {
      setError("The backup couldn't be imported. Your current data wasn't changed.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage local preferences, exports, and backups."
      />

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sage/15 text-sage">
              <ShieldCheck size={22} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-950">Privacy</h2>
              <p className="text-sm text-slate-500">
                Your data is stored locally on this device. No data is sent to any server.
              </p>
            </div>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="text-base font-semibold text-slate-950">Preferences</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label className="block flex-1 space-y-1">
              <span className="label">Default currency</span>
              <input
                className="field uppercase"
                value={defaultCurrency}
                maxLength={3}
                onChange={(event) => setDefaultCurrency(event.target.value.toUpperCase())}
              />
            </label>
            <button className="btn btn-primary self-end" type="button" onClick={saveSettings}>
              Save
            </button>
          </div>
          {message ? <p className="mt-3 text-sm text-sage">{message}</p> : null}
          {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
        </div>

        <div className="panel p-5 xl:col-span-2">
          <h2 className="text-base font-semibold text-slate-950">Export and backup</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <button className="btn btn-secondary" type="button" onClick={exportBackup}>
              <DatabaseBackup size={16} aria-hidden="true" />
              Export JSON backup
            </button>
            <label className="btn btn-secondary cursor-pointer">
              <Upload size={16} aria-hidden="true" />
              Import JSON backup
              <input
                className="sr-only"
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void importBackup(file);
                }}
              />
            </label>
            <button className="btn btn-secondary" type="button" onClick={exportTransactions}>
              <FileDown size={16} aria-hidden="true" />
              Export transactions CSV
            </button>
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-500">
            <Download className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
            Backups are downloaded to your device. Importing a backup replaces current local data.
          </p>
        </div>
      </section>
    </div>
  );
}
