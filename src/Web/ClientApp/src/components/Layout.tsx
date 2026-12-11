import { ReactNode } from 'react';
import { ConciergeWidget } from './ConciergeWidget';
import { NavMenu } from './NavMenu';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <NavMenu />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-500">
          RichStay demo — stays, bookings and guest requests for a small hospitality team.
        </p>
      </footer>
      <ConciergeWidget />
    </div>
  );
}
