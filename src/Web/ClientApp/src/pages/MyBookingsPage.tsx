import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookingDto,
  BookingStatus,
  cancelBooking,
  createGuestRequest,
  getMyBookings,
  GuestRequestType,
  guestRequestTypeLabels,
  guestRequestTypes,
} from '../api/richstayApi';
import { useAuth } from '../auth/AuthContext';
import {
  BookingStatusBadge,
  cardClass,
  dangerButtonClass,
  focusRing,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/ui';
import { formatCurrency, formatDate } from '../utils/format';

interface Feedback {
  bookingId: number;
  tone: 'success' | 'error';
  message: string;
}

const isActive = (status: BookingStatus) =>
  status === BookingStatus.Pending || status === BookingStatus.Confirmed;

export function MyBookingsPage() {
  const { authMode, isAuthenticated, signIn } = useAuth();
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [requestFormId, setRequestFormId] = useState<number | null>(null);
  const [requestType, setRequestType] = useState<GuestRequestType>(GuestRequestType.Housekeeping);
  const [notes, setNotes] = useState('');
  const [sendingRequestId, setSendingRequestId] = useState<number | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const needsSignIn = authMode === 'EntraId' && !isAuthenticated;

  useEffect(() => {
    if (needsSignIn) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    setIsLoading(true);
    setError(null);

    getMyBookings()
      .then((result) => {
        if (!isCurrent) return;

        setBookings(result);
        setIsLoading(false);
      })
      .catch((loadError: Error) => {
        if (!isCurrent) return;

        setError(loadError.message);
        setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [reloadKey, needsSignIn]);

  if (needsSignIn) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className={`${cardClass} p-8`}>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in to continue</h1>
          <p className="mt-2 max-w-prose text-sm text-slate-600">
            Your bookings, guest requests and cancellations live behind your Microsoft account. Sign
            in to see this stay history.
          </p>
          <button
            type="button"
            onClick={() => {
              void signIn();
            }}
            className={`${primaryButtonClass} mt-4`}
          >
            Sign in with Microsoft
          </button>
          <p className="mt-4 text-sm text-slate-600">
            <Link to="/" className={`rounded font-medium text-slate-900 hover:underline ${focusRing}`}>
              Browse stays
            </Link>
          </p>
        </div>
      </div>
    );
  }

  function toggleRequestForm(bookingId: number) {
    setFeedback(null);
    setConfirmCancelId(null);
    setNotes('');
    setRequestType(GuestRequestType.Housekeeping);
    setRequestFormId((current) => (current === bookingId ? null : bookingId));
  }

  async function submitRequest(event: FormEvent, bookingId: number) {
    event.preventDefault();

    if (notes.trim().length === 0) {
      setFeedback({ bookingId, tone: 'error', message: 'Tell us what you need first.' });
      return;
    }

    setSendingRequestId(bookingId);
    setFeedback(null);

    try {
      await createGuestRequest({ bookingId, requestType, notes: notes.trim() });

      setFeedback({
        bookingId,
        tone: 'success',
        message: 'Request sent — the host team will follow up shortly.',
      });
      setRequestFormId(null);
      setNotes('');
    } catch (requestError) {
      setFeedback({ bookingId, tone: 'error', message: (requestError as Error).message });
    } finally {
      setSendingRequestId(null);
    }
  }

  async function confirmCancel(bookingId: number) {
    setCancellingId(bookingId);
    setFeedback(null);

    try {
      await cancelBooking(bookingId);

      setBookings((current) =>
        current.map((item) =>
          item.id === bookingId ? { ...item, status: BookingStatus.Cancelled } : item,
        ),
      );
      setFeedback({ bookingId, tone: 'success', message: 'Booking cancelled.' });
      setConfirmCancelId(null);
    } catch (cancelError) {
      setFeedback({ bookingId, tone: 'error', message: (cancelError as Error).message });
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          My bookings
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Every stay in one place. Request housekeeping, a late checkout or an airport pickup, or
          cancel a stay you no longer need.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className={`rounded-lg font-semibold underline underline-offset-2 ${focusRing}`}
          >
            Try again
          </button>
        </div>
      )}

      {isLoading && (
        <div className="mt-8 space-y-4" aria-busy="true">
          {[0, 1].map((index) => (
            <div key={index} className={`${cardClass} space-y-3 p-5`}>
              <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
              <div className="h-16 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && !error && bookings.length === 0 && (
        <div className={`${cardClass} mt-8 p-8`}>
          <h2 className="text-base font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-1 max-w-prose text-sm text-slate-600">
            Find a stay you like and reserve it — it will show up here straight away.
          </p>
          <Link to="/" className={`${primaryButtonClass} mt-4`}>
            Browse stays
          </Link>
        </div>
      )}

      {!isLoading && bookings.length > 0 && (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <article className={`${cardClass} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      <Link
                        to={`/stays/${booking.propertyId}`}
                        className={`rounded hover:underline ${focusRing}`}
                      >
                        {booking.propertyName}
                      </Link>
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-600">{booking.propertyLocation}</p>
                  </div>
                  <BookingStatusBadge status={booking.status} />
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-slate-500">Dates</dt>
                    <dd className="mt-0.5 text-slate-900">
                      {formatDate(booking.checkInDate)} – {formatDate(booking.checkOutDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Guests</dt>
                    <dd className="mt-0.5 text-slate-900">{booking.guestsCount}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reference</dt>
                    <dd className="mt-0.5 font-mono text-slate-900">{booking.bookingReference}</dd>
                  </div>
                </dl>

                {isActive(booking.status) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={() => toggleRequestForm(booking.id)}
                      aria-expanded={requestFormId === booking.id}
                      aria-controls={`request-form-${booking.id}`}
                      className={secondaryButtonClass}
                    >
                      {requestFormId === booking.id ? 'Close request form' : 'Request service'}
                    </button>

                    {confirmCancelId === booking.id ? (
                      <span className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                        Cancel this booking?
                        <button
                          type="button"
                          onClick={() => confirmCancel(booking.id)}
                          disabled={cancellingId === booking.id}
                          className={dangerButtonClass}
                        >
                          {cancellingId === booking.id ? 'Cancelling…' : 'Yes, cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className={secondaryButtonClass}
                        >
                          Keep booking
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmCancelId(booking.id);
                          setRequestFormId(null);
                          setFeedback(null);
                        }}
                        className={`rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 ${focusRing}`}
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>
                )}

                {requestFormId === booking.id && (
                  <form
                    id={`request-form-${booking.id}`}
                    onSubmit={(event) => submitRequest(event, booking.id)}
                    className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                  >
                    <div>
                      <label htmlFor={`request-type-${booking.id}`} className={labelClass}>
                        Request type
                      </label>
                      <select
                        id={`request-type-${booking.id}`}
                        value={requestType}
                        onChange={(event) =>
                          setRequestType(Number(event.target.value) as GuestRequestType)
                        }
                        className={`${inputClass} mt-1.5`}
                      >
                        {guestRequestTypes.map((type) => (
                          <option key={type} value={type}>
                            {guestRequestTypeLabels[type]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`request-notes-${booking.id}`} className={labelClass}>
                        What do you need?
                      </label>
                      <textarea
                        id={`request-notes-${booking.id}`}
                        rows={3}
                        maxLength={1000}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="e.g. Extra towels and a 2pm checkout, please."
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={sendingRequestId === booking.id}
                        className={primaryButtonClass}
                      >
                        {sendingRequestId === booking.id ? 'Sending…' : 'Send request'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRequestFormId(null)}
                        className={secondaryButtonClass}
                      >
                        Close
                      </button>
                    </div>
                  </form>
                )}

                {feedback?.bookingId === booking.id && (
                  <p
                    role={feedback.tone === 'error' ? 'alert' : 'status'}
                    className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                      feedback.tone === 'error'
                        ? 'border border-red-200 bg-red-50 text-red-800'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
