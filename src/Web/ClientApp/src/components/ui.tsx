import { ReactNode } from 'react';
import {
  BookingStatus,
  bookingStatusLabels,
  GuestRequestStatus,
  guestRequestStatusLabels,
} from '../api/richstayApi';

export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2';

export const cardClass = 'rounded-xl border border-slate-200 bg-white';

export const labelClass = 'block text-sm font-medium text-slate-700';

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10';

export const primaryButtonClass = `inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const secondaryButtonClass = `inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const dangerButtonClass = `inline-flex items-center justify-center rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

const tones = {
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  sky: 'bg-sky-50 text-sky-800 ring-sky-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
};

type Tone = keyof typeof tones;

const bookingStatusTones: Record<BookingStatus, Tone> = {
  [BookingStatus.Pending]: 'amber',
  [BookingStatus.Confirmed]: 'emerald',
  [BookingStatus.Cancelled]: 'slate',
  [BookingStatus.Completed]: 'sky',
};

const guestRequestStatusTones: Record<GuestRequestStatus, Tone> = {
  [GuestRequestStatus.Open]: 'amber',
  [GuestRequestStatus.InProgress]: 'sky',
  [GuestRequestStatus.Resolved]: 'emerald',
  [GuestRequestStatus.Declined]: 'slate',
};

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={bookingStatusTones[status]}>{bookingStatusLabels[status]}</Badge>;
}

export function GuestRequestStatusBadge({ status }: { status: GuestRequestStatus }) {
  return <Badge tone={guestRequestStatusTones[status]}>{guestRequestStatusLabels[status]}</Badge>;
}
