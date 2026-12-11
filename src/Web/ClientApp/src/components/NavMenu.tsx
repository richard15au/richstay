import { Link, NavLink } from 'react-router-dom';
import { devRoles, useAuth } from '../auth/AuthContext';
import { focusRing, primaryButtonClass, secondaryButtonClass } from './ui';

const baseLinks = [
  { to: '/', label: 'Browse Stays', end: true },
  { to: '/my-bookings', label: 'My Bookings', end: false },
];

const hostLink = { to: '/host', label: 'Host Dashboard', end: false };

export function NavMenu() {
  const { authMode, isAuthenticated, user, isHostOrAdmin, signIn, signOut, devRole, setDevRole } =
    useAuth();

  const links = isHostOrAdmin ? [...baseLinks, hostLink] : baseLinks;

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

        {authMode === 'DevDemo' ? (
          <div
            role="group"
            aria-label="Demo role"
            className="flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1"
          >
            <span className="hidden pl-2 pr-1 text-xs font-medium text-slate-500 sm:inline">
              Role
            </span>
            {devRoles.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setDevRole(role)}
                aria-pressed={devRole === role}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${focusRing} ${
                  devRole === role
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        ) : isAuthenticated ? (
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
              {user?.name}
            </span>
            <span className="hidden items-center gap-1 md:flex">
              {user?.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200"
                >
                  {role}
                </span>
              ))}
            </span>
            <button
              type="button"
              onClick={() => {
                void signOut();
              }}
              className={secondaryButtonClass}
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              void signIn();
            }}
            className={`shrink-0 ${primaryButtonClass}`}
          >
            Sign in with Microsoft
          </button>
        )}
      </div>
    </header>
  );
}
