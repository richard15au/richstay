import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookingDto, createBooking, getProperty, PropertyDto } from '../api/richstayApi';
import {
  cardClass,
  focusRing,
  inputClass,
  labelClass,
  primaryButtonClass,
} from '../components/ui';
import { countNights, formatCurrency, formatDate, parseAmenities } from '../utils/format';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function PropertyDetailsPage() {
  const { id } = useParams();
  const propertyId = Number(id);

  const [property, setProperty] = useState<PropertyDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('1');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [booking, setBooking] = useState<BookingDto | null>(null);

  useEffect(() => {
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      setIsLoading(false);
      setLoadError('That stay could not be found.');
      return;
    }

    let isCurrent = true;

    setIsLoading(true);
    setLoadError(null);

    getProperty(propertyId)
      .then((result) => {
        if (!isCurrent) return;

        setProperty(result);
        setIsLoading(false);
      })
      .catch((error: Error) => {
        if (!isCurrent) return;

        setLoadError(error.message);
        setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [propertyId, reloadKey]);

  const nights = countNights(checkIn, checkOut);
  const total = property ? nights * property.pricePerNight : 0;
  const today = new Date().toISOString().slice(0, 10);

  function validate(): string[] {
    const messages: string[] = [];
    const guestCount = Number(guests);

    if (!checkIn) messages.push('Choose a check-in date.');
    if (!checkOut) messages.push('Choose a check-out date.');
    if (checkIn && checkOut && nights <= 0) messages.push('Check-out must be after check-in.');
    if (!guestName.trim()) messages.push('Enter the guest name.');
    if (!emailPattern.test(guestEmail.trim())) messages.push('Enter a valid email address.');
    if (!Number.isInteger(guestCount) || guestCount < 1) {
      messages.push('Guests must be at least 1.');
    } else if (property && guestCount > property.maxGuests) {
      messages.push(`This stay sleeps a maximum of ${property.maxGuests} guests.`);
    }

    return messages;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!property) return;

    const messages = validate();

    if (messages.length > 0) {
      setFormError(messages.join(' '));
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const created = await createBooking({
        propertyId: property.id,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guestsCount: Number(guests),
      });

      setBooking(created);
    } catch (error) {
      setFormError((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link
        to="/"
        className={`inline-flex items-center gap-1 rounded text-sm font-medium text-slate-600 transition hover:text-slate-900 ${focusRing}`}
      >
        <span aria-hidden="true">←</span> All stays
      </Link>

      {isLoading && (
        <div
          className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
          aria-busy="true"
        >
          <div className="space-y-4">
            <div className="aspect-[16/9] animate-pulse rounded-xl bg-slate-200" />
            <div className="h-7 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
            <div className="h-32 animate-pulse rounded-xl bg-slate-200" />
          </div>
          <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
        </div>
      )}

      {!isLoading && loadError && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className={`rounded-lg font-semibold underline underline-offset-2 ${focusRing}`}
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && property && (
        <>
          <div className="mt-4 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
            {property.imageUrl ? (
              <img
                src={property.imageUrl}
                alt={`${property.name} in ${property.location}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full place-items-center text-sm font-medium uppercase tracking-wide text-slate-400">
                Photo coming soon
              </div>
            )}
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-8">
              <header>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {property.location}
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  {property.name}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} · Sleeps{' '}
                  {property.maxGuests} · {formatCurrency(property.pricePerNight)} per night
                </p>
              </header>

              <section aria-labelledby="about-heading">
                <h2 id="about-heading" className="text-lg font-semibold text-slate-900">
                  About this stay
                </h2>
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-slate-700">
                  {property.description || 'The host has not added a description yet.'}
                </p>
              </section>

              {parseAmenities(property.amenities).length > 0 && (
                <section aria-labelledby="amenities-heading">
                  <h2 id="amenities-heading" className="text-lg font-semibold text-slate-900">
                    Amenities
                  </h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {parseAmenities(property.amenities).map((amenity) => (
                      <li
                        key={amenity}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="policies-heading">
                <h2 id="policies-heading" className="text-lg font-semibold text-slate-900">
                  Policies
                </h2>
                <dl className={`${cardClass} mt-3 divide-y divide-slate-200`}>
                  {[
                    { label: 'Check-in', value: property.checkInPolicy },
                    { label: 'House rules', value: property.houseRules },
                    { label: 'Cancellation', value: property.cancellationPolicy },
                  ].map((policy) => (
                    <div key={policy.label} className="p-4">
                      <dt className="text-sm font-semibold text-slate-900">{policy.label}</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-slate-600">
                        {policy.value || 'Not specified'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>

            <aside aria-label="Book this stay" className="lg:sticky lg:top-24 lg:self-start">
              <div className={`${cardClass} p-5`}>
                {booking ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                    <h2 className="text-base font-semibold text-emerald-900">Booking confirmed</h2>
                    <p className="mt-1 text-sm text-emerald-800">
                      {formatDate(booking.checkInDate)} – {formatDate(booking.checkOutDate)} ·{' '}
                      {booking.guestsCount} {booking.guestsCount === 1 ? 'guest' : 'guests'}
                    </p>
                    <dl className="mt-4 space-y-2 border-t border-emerald-200 pt-4 text-sm">
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-emerald-800">Reference</dt>
                        <dd className="font-mono text-sm font-semibold text-emerald-900">
                          {booking.bookingReference}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-emerald-800">Total</dt>
                        <dd className="font-semibold text-emerald-900">
                          {formatCurrency(booking.totalPrice)}
                        </dd>
                      </div>
                    </dl>
                    <Link to="/my-bookings" className={`${primaryButtonClass} mt-5 w-full`}>
                      View my bookings
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <p className="text-sm text-slate-600">
                      <span className="text-xl font-semibold text-slate-900">
                        {formatCurrency(property.pricePerNight)}
                      </span>{' '}
                      / night
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="check-in" className={labelClass}>
                          Check-in
                        </label>
                        <input
                          id="check-in"
                          type="date"
                          min={today}
                          value={checkIn}
                          onChange={(event) => setCheckIn(event.target.value)}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>
                      <div>
                        <label htmlFor="check-out" className={labelClass}>
                          Check-out
                        </label>
                        <input
                          id="check-out"
                          type="date"
                          min={checkIn || today}
                          value={checkOut}
                          onChange={(event) => setCheckOut(event.target.value)}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>
                    </div>

                    <div className="mt-3">
                      <label htmlFor="guests-count" className={labelClass}>
                        Guests
                      </label>
                      <select
                        id="guests-count"
                        value={guests}
                        onChange={(event) => setGuests(event.target.value)}
                        className={`${inputClass} mt-1.5`}
                      >
                        {Array.from({ length: property.maxGuests }, (_, index) => index + 1).map(
                          (count) => (
                            <option key={count} value={count}>
                              {count} {count === 1 ? 'guest' : 'guests'}
                            </option>
                          ),
                        )}
                      </select>
                    </div>

                    <div className="mt-3">
                      <label htmlFor="guest-name" className={labelClass}>
                        Guest name
                      </label>
                      <input
                        id="guest-name"
                        type="text"
                        autoComplete="name"
                        value={guestName}
                        onChange={(event) => setGuestName(event.target.value)}
                        placeholder="Alex Morgan"
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>

                    <div className="mt-3">
                      <label htmlFor="guest-email" className={labelClass}>
                        Guest email
                      </label>
                      <input
                        id="guest-email"
                        type="email"
                        autoComplete="email"
                        value={guestEmail}
                        onChange={(event) => setGuestEmail(event.target.value)}
                        placeholder="alex@example.com"
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>

                    <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-slate-600">
                          {formatCurrency(property.pricePerNight)} × {nights}{' '}
                          {nights === 1 ? 'night' : 'nights'}
                        </dt>
                        <dd className="font-medium text-slate-900">{formatCurrency(total)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="font-medium text-slate-900">Total</dt>
                        <dd className="text-base font-semibold text-slate-900">
                          {formatCurrency(total)}
                        </dd>
                      </div>
                    </dl>

                    {formError && (
                      <p
                        role="alert"
                        className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                      >
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`${primaryButtonClass} mt-4 w-full`}
                    >
                      {isSubmitting ? 'Reserving…' : 'Reserve Stay'}
                    </button>

                    <p className="mt-3 text-center text-xs text-slate-500">
                      Bookings are confirmed instantly in this demo.
                    </p>
                  </form>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
