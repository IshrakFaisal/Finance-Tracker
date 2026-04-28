# Local Ledger

A privacy-focused Windows desktop personal finance tracker MVP. The app runs in its own Electron window and stores data locally on the user's device with IndexedDB.

## Features

- Dashboard with balance, monthly income, monthly expenses, savings rate, spending chart, and recent transactions
- Account, transaction, category, and monthly budget management
- CSV transaction import with preview and row-level validation
- JSON backup export/import and transaction CSV export
- Responsive desktop sidebar and compact navigation
- No login, backend, banking API, AI API, analytics, telemetry, or cloud service
- Windows installer and portable executable packaging with electron-builder

## Tech Stack

- React, TypeScript, Vite
- Electron
- Tailwind CSS
- Dexie.js over IndexedDB
- Recharts
- PapaParse
- date-fns
- Zod
- Vitest and React Testing Library

## Desktop Development

```bash
npm install
npm run dev
```

`npm run dev` starts the Vite development server and opens the app in an Electron window. It does not open an external browser.

Useful scripts:

```bash
npm run lint
npm run test
npm run build
npm run dist
```

## Build The Windows App

```bash
npm run build
npm run dist
```

`npm run build` compiles the React app and Electron main/preload scripts. `npm run dist` creates Windows desktop artifacts in `release/`, including an NSIS installer and a portable `.exe`.

Installed shortcuts launch Local Ledger directly as normal desktop software. They do not open Chrome, Edge, Firefox, or a command prompt.

## Data And Privacy

All app data is stored locally in IndexedDB inside Electron's app storage on the user's device. The app does not send data to any server and does not include authentication, analytics, telemetry, remote config, AI services, banking APIs, or a cloud backend.

Local app storage can be cleared by uninstall or manual cleanup, so use the JSON backup export for durable backups.

## CSV Import Format

CSV imports support this header:

```csv
date,amount,type,category,account,note
2026-04-01,1200,income,Salary,Main Bank,Paycheck
2026-04-02,35.5,expense,Food,Main Bank,Lunch
```

Rules:

- `date` must be a valid date, ideally `YYYY-MM-DD`
- `amount` must be positive
- `type` must be `income` or `expense`
- `category` and `account` must already exist in the app
- Invalid rows are blocked until fixed

## Backup And Export

Settings includes:

- Export all local data as a JSON backup
- Import a prior JSON backup after validation
- Export all transactions as CSV

The backup file contains accounts, categories, transactions, budgets, and app settings.

## Future Roadmap

- Add first-class transfer support with source and destination accounts
- Add recurring transactions
- Add richer monthly reports and cash-flow trends
- Add optional passcode-based local encryption
- Add import mapping for bank-specific CSV formats
