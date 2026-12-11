import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookingDto,
  createProperty,
  getBookings,
  getGuestRequests,
  getProperties,
  GuestRequestDto,
  GuestRequestStatus,
  guestRequestStatuses,
  guestRequestStatusLabels,
  guestRequestTypeLabels,
  PropertyDto,
  updateGuestRequest,
} from '../api/richstayApi';
import { useAuth } from '../auth/AuthContext';
import {
  BookingStatusBadge,
  cardClass,
  focusRing,
  GuestRequestStatusBadge,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/ui';
import { formatCurrency, formatDate } from '../utils/format';

interface PropertyFormState {
  name: string;
  location: string;
  description: string;
  pricePerNight: string;
  maxGuests: string;
  bedrooms: string;
  imageUrl: string;
  amenities: string;
}

const emptyPropertyForm: PropertyFormState = {
  name: '',
  location: '',
  description: '',
  pricePerNight: '',
  maxGuests: '2',
  bedrooms: '1',
  imageUrl: '',
  amenities: '',
};

interface RequestDraft {
  status: GuestRequestStatus;
  staffResponse: string;
}

export function HostDashboardPage() {
  const { authMode, isHostOrAdmin } = useAuth();
  const [properties, setProperties] = useState<PropertyDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [requests, setRequests] = useState<GuestRequestDto[]>([]);
  const [drafts, setDrafts] = useState<Record<number, RequestDraft>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [savingRequestId, setSavingRequestId] = useState<number | null>(null);
  const [savedRequestId, setSavedRequestId] = useState<number | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [propertyForm, setPropertyForm] = useState<PropertyFormState>(emptyPropertyForm);
  const [isSavingProperty, setIsSavingProperty] = useState(false);
  const [propertyError, setPropertyError] = useState<string | null>(null);
  const [propertyNotice, setPropertyNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isHostOrAdmin) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    setIsLoading(true);
    setError(null);

    Promise.all([getProperties(), getBookings(), getGuestRequests()])
      .then(([propertyList, bookingList, requestList]) => {
        if (!isCurrent) return;

        setProperties(propertyList);
        setBookings(bookingList);
        setRequests(requestList);
        setDrafts(
          requestList.reduce<Record<number, RequestDraft>>((accumulator, request) => {
            accumulator[request.id] = {
              status: request.status,
              staffResponse: request.staffResponse ?? '',
            };

            return accumulator;
          }, {}),
        );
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
  }, [reloadKey, isHostOrAdmin]);

  if (!isHostOrAdmin) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className={`${cardClass} p-8`}>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Access restricted
          </h1>
          <p className="mt-2 max-w-prose text-sm text-slate-600">
            The host dashboard is for hosts only. It requires the{' '}
            <span className="font-medium text-slate-900">Host</span> or{' '}
            <span className="font-medium text-slate-900">Admin</span> role.
          </p>
          {authMode === 'DevDemo' && (
            <p className="mt-2 max-w-prose text-sm text-slate-600">
              Switch role to Host or Admin in the top bar to look around the dashboard.
            </p>
          )}
          <Link to="/" className={`${primaryButtonClass} mt-4`}>
            Browse stays
          </Link>
        </div>
      </div>
    );
  }

  async function saveRequest(requestId: number) {
    const draft = drafts[requestId];

    if (!draft) return;

    setSavingRequestId(requestId);
    setSavedRequestId(null);
    setRequestError(null);

    const staffResponse = draft.staffResponse.trim() || null;

    try {
      await updateGuestRequest(requestId, { id: requestId, status: draft.status, staffResponse });

      setRequests((current) =>
        current.map((request) =>
          request.id === requestId ? { ...request, status: draft.status, staffResponse } : request,
        ),
      );
      setSavedRequestId(requestId);
    } catch (saveError) {
      setRequestError((saveError as Error).message);
    } finally {
      setSavingRequestId(null);
    }
  }

  async function handleCreateProperty(event: FormEvent) {
    event.preventDefault();

    const pricePerNight = Number(propertyForm.pricePerNight);
    const maxGuests = Number(propertyForm.maxGuests);
    const bedrooms = Number(propertyForm.bedrooms);
    const messages: string[] = [];

    if (!propertyForm.name.trim()) messages.push('Enter a property name.');
    if (!propertyForm.location.trim()) messages.push('Enter a location.');
    if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
      messages.push('Price per night must be greater than 0.');
    }
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 20) {
      messages.push('Max guests must be between 1 and 20.');
    }
    if (!Number.isInteger(bedrooms) || bedrooms < 1 || bedrooms > 20) {
      messages.push('Bedrooms must be between 1 and 20.');
    }

    if (messages.length > 0) {
      setPropertyError(messages.join(' '));
      return;
    }

    setIsSavingProperty(true);
    setPropertyError(null);

    try {
      await createProperty({
        name: propertyForm.name.trim(),
        location: propertyForm.location.trim(),
        description: propertyForm.description.trim(),
        pricePerNight,
        maxGuests,
        bedrooms,
        imageUrl: propertyForm.imageUrl.trim(),
        amenities: propertyForm.amenities.trim(),
        checkInPolicy: '',
        houseRules: '',
        cancellationPolicy: '',
      });

      setProperties(await getProperties());
      setPropertyForm(emptyPropertyForm);
      setIsAddingProperty(false);
      setPropertyNotice('Property added — it is now live on Browse Stays.');
    } catch (createError) {
      setPropertyError((createError as Error).message);
    } finally {
      setIsSavingProperty(false);
    }
  }

  const metrics = [
    { label: 'Active properties', value: properties.filter((property) => property.isActive).length },
    { label: 'Total bookings', value: bookings.length },
    {
      label: 'Open requests',
      value: requests.filter((request) => request.status === GuestRequestStatus.Open).length,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Host dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Answer guest requests, keep an eye on bookings and publish new stays.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsAddingProperty((current) => !current);
            setPropertyError(null);
          }}
          aria-expanded={isAddingProperty}
          aria-controls="add-property-form"
          className={secondaryButtonClass}
        >
          {isAddingProperty ? 'Close form' : 'Add property'}
        </button>
      </header>

      {propertyNotice && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {propertyNotice}
        </p>
      )}

      {isAddingProperty && (
        <form
          id="add-property-form"
          onSubmit={handleCreateProperty}
          noValidate
          className={`${cardClass} mt-6 p-5`}
        >
          <h2 className="text-lg font-semibold text-slate-900">Add a property</h2>
          <p className="mt-1 text-sm text-slate-600">
            Required details only — you can fill in policies later.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="property-name" className={labelClass}>
                Name
              </label>
              <input
                id="property-name"
                type="text"
                maxLength={200}
                value={propertyForm.name}
                onChange={(event) =>
                  setPropertyForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Harbour Loft"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="property-location" className={labelClass}>
                Location
              </label>
              <input
                id="property-location"
                type="text"
                maxLength={200}
                value={propertyForm.location}
                onChange={(event) =>
                  setPropertyForm((current) => ({ ...current, location: event.target.value }))
                }
                placeholder="Porto, Portugal"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="property-price" className={labelClass}>
                Price per night ($)
              </label>
              <input
                id="property-price"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={propertyForm.pricePerNight}
                onChange={(event) =>
                  setPropertyForm((current) => ({ ...current, pricePerNight: event.target.value }))
                }
                placeholder="180"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="property-guests" className={labelClass}>
                  Max guests
                </label>
                <input
                  id="property-guests"
                  type="number"
                  min="1"
                  max="20"
                  value={propertyForm.maxGuests}
                  onChange={(event) =>
                    setPropertyForm((current) => ({ ...current, maxGuests: event.target.value }))
                  }
                  className={`${inputClass} mt-1.5`}
                />
              </div>
              <div>
                <label htmlFor="property-bedrooms" className={labelClass}>
                  Bedrooms
                </label>
                <input
                  id="property-bedrooms"
                  type="number"
                  min="1"
                  max="20"
                  value={propertyForm.bedrooms}
                  onChange={(event) =>
                    setPropertyForm((current) => ({ ...current, bedrooms: event.target.value }))
                  }
                  className={`${inputClass} mt-1.5`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="property-image" className={labelClass}>
                Image URL
              </label>
              <input
                id="property-image"
                type="url"
                value={propertyForm.imageUrl}
                onChange={(event) =>
                  setPropertyForm((current) => ({ ...current, imageUrl: event.target.value }))
                }
                placeholder="https://images.example.com/loft.jpg"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="property-amenities" className={labelClass}>
                Amenities
              </label>
              <input
                id="property-amenities"
                type="text"
                value={propertyForm.amenities}
                onChange={(event) =>
                  setPropertyForm((current) => ({ ...current, amenities: event.target.value }))
                }
                placeholder="Wifi, Kitchen, Balcony"
                className={`${inputClass} mt-1.5`}
              />
              <p className="mt-1 text-xs text-slate-500">Separate amenities with commas.</p>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="property-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="property-description"
              rows={3}
              value={propertyForm.description}
              onChange={(event) =>
                setPropertyForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Sunlit loft a short walk from the river."
              className={`${inputClass} mt-1.5`}
            />
          </div>

          {propertyError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {propertyError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={isSavingProperty} className={primaryButtonClass}>
              {isSavingProperty ? 'Saving…' : 'Create property'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingProperty(false);
                setPropertyError(null);
              }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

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
        <div className="mt-6 space-y-4" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className={`${cardClass} h-24 animate-pulse`} />
            ))}
          </div>
          <div className={`${cardClass} h-64 animate-pulse`} />
        </div>
      )}

      {!isLoading && !error && (
        <>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.label} className={`${cardClass} p-5`}>
                <dt className="text-sm font-medium text-slate-500">{metric.label}</dt>
                <dd className="mt-1 text-2xl font-semibold text-slate-900">{metric.value}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-8" aria-labelledby="requests-heading">
            <h2 id="requests-heading" className="text-lg font-semibold text-slate-900">
              Guest requests
            </h2>

            {requestError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                {requestError}
              </p>
            )}

            {requests.length === 0 ? (
              <p className={`${cardClass} mt-3 p-6 text-sm text-slate-600`}>No guest requests yet.</p>
            ) : (
              <ul className={`${cardClass} mt-3 divide-y divide-slate-200`}>
                {requests.map((request) => {
                  const draft = drafts[request.id] ?? {
                    status: request.status,
                    staffResponse: request.staffResponse ?? '',
                  };

                  return (
                    <li key={request.id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {guestRequestTypeLabels[request.requestType]} · {request.propertyName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {request.guestName} · {request.bookingReference} ·{' '}
                            {formatDate(request.created.slice(0, 10))}
                          </p>
                        </div>
                        <GuestRequestStatusBadge status={request.status} />
                      </div>

                      <p className="mt-2 text-sm text-slate-700">{request.notes}</p>

                      <div className="mt-3 grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
                        <div>
                          <label htmlFor={`request-status-${request.id}`} className="sr-only">
                            Status
                          </label>
                          <select
                            id={`request-status-${request.id}`}
                            value={draft.status}
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [request.id]: {
                                  ...draft,
                                  status: Number(event.target.value) as GuestRequestStatus,
                                },
                              }))
                            }
                            className={inputClass}
                          >
                            {guestRequestStatuses.map((status) => (
                              <option key={status} value={status}>
                                {guestRequestStatusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor={`request-response-${request.id}`} className="sr-only">
                            Staff response
                          </label>
                          <input
                            id={`request-response-${request.id}`}
                            type="text"
                            maxLength={1000}
                            value={draft.staffResponse}
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [request.id]: { ...draft, staffResponse: event.target.value },
                              }))
                            }
                            placeholder="Reply to the guest"
                            className={inputClass}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => saveRequest(request.id)}
                          disabled={savingRequestId === request.id}
                          className={primaryButtonClass}
                        >
                          {savingRequestId === request.id ? 'Saving…' : 'Save'}
                        </button>
                      </div>

                      {savedRequestId === request.id && (
                        <p role="status" className="mt-2 text-sm text-emerald-700">
                          Saved.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-8" aria-labelledby="bookings-heading">
            <h2 id="bookings-heading" className="text-lg font-semibold text-slate-900">
              All bookings
            </h2>

            {bookings.length === 0 ? (
              <p className={`${cardClass} mt-3 p-6 text-sm text-slate-600`}>No bookings yet.</p>
            ) : (
              <div className={`${cardClass} mt-3 overflow-x-auto`}>
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Reference
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Property
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Guest
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Dates
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Total
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                          {booking.bookingReference}
                        </td>
                        <td className="px-4 py-3 text-slate-900">{booking.propertyName}</td>
                        <td className="px-4 py-3 text-slate-700">{booking.guestName}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {formatDate(booking.checkInDate)} – {formatDate(booking.checkOutDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                          {formatCurrency(booking.totalPrice)}
                        </td>
                        <td className="px-4 py-3">
                          <BookingStatusBadge status={booking.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
