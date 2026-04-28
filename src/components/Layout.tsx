import {
  Banknote,
  ChartPie,
  ClipboardList,
  FileDown,
  FolderTree,
  LayoutDashboard,
  Settings,
  WalletCards
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/accounts', label: 'Accounts', icon: WalletCards },
  { to: '/transactions', label: 'Transactions', icon: Banknote },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/budgets', label: 'Budgets', icon: ChartPie },
  { to: '/import', label: 'Import', icon: FileDown },
  { to: '/settings', label: 'Settings', icon: Settings }
];

function navClass({ isActive }: { isActive: boolean }) {
  return [
    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition',
    isActive ? 'bg-ink text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
  ].join(' ');
}

export function Layout() {
  return (
    <div className="min-h-screen bg-[#f6f8fb] pb-20 md:pb-0">
      <aside className="fixed left-0 top-0 z-20 hidden h-screen w-64 border-r border-slate-200 bg-white px-4 py-5 md:block">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sage text-white">
            <ClipboardList size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-950">Local Ledger</p>
            <p className="text-xs text-slate-500">Private finance</p>
          </div>
        </div>
        <nav className="space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <main className="md:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 border-t border-slate-200 bg-white px-1 py-2 md:hidden"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-semibold',
                  isActive ? 'bg-ink text-white' : 'text-slate-500'
                ].join(' ')
              }
              title={item.label}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="hidden min-[420px]:inline">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
