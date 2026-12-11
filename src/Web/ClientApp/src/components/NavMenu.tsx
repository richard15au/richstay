import { Link, NavLink } from 'react-router-dom';
import { focusRing } from './ui';

const links = [
  { to: '/', label: 'Browse Stays', end: true },
  { to: '/my-bookings', label: 'My Bookings', end: false },
  { to: '/host', label: 'Host Dashboard', end: false },
];

export function NavMenu() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-8">
        <Link to="/" className={`flex shrink-0 items-center gap-2 rounded-lg ${focusRing}`}>
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-sm font-bold text-white"
          >
            R
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">RichStay</span>
        </Link>

        <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                } ${focusRing}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <span className="hidden shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Demo Guest
        </span>
      </div>
    </header>
  );
}
