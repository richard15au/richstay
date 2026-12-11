import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProperties, PropertyDto, PropertyFilters } from '../api/richstayApi';
import {
  cardClass,
  focusRing,
  inputClass,
  labelClass,
  secondaryButtonClass,
} from '../components/ui';
import { formatCurrency, parseAmenities } from '../utils/format';

interface FilterState {
  location: string;
  maxPrice: string;
  minGuests: string;
}

const noFilters: FilterState = { location: '', maxPrice: '', minGuests: '' };

const guestOptions = [1, 2, 3, 4, 5, 6];

function toFilters(state: FilterState): PropertyFilters {
  const maxPrice = Number(state.maxPrice);
  const minGuests = Number(state.minGuests);

  return {
    location: state.location.trim() || undefined,
    maxPrice: state.maxPrice && Number.isFinite(maxPrice) ? maxPrice : undefined,
    minGuests: state.minGuests && Number.isFinite(minGuests) ? minGuests : undefined,
  };
}

export function BrowseStaysPage() {
  const [filters, setFilters] = useState<FilterState>(noFilters);
  const [properties, setProperties] = useState<PropertyDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    setIsLoading(true);
    setError(null);

    getProperties(toFilters(filters))
      .then((result) => {
        if (!isCurrent) return;

        setProperties(result);
        setIsLoading(false);
      })
      .catch((loadError: Error) => {
        if (!isCurrent) return;

        setProperties([]);
        setError(loadError.message);
        setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [filters, reloadKey]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Find your next stay
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Thoughtfully hosted homes with instant confirmation. Once you book, request services
          straight from your bookings page.
        </p>
      </header>

      <section aria-label="Filter stays" className={`${cardClass} mt-6 p-4`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-location" className={labelClass}>
              Location
            </label>
            <input
              id="filter-location"
              type="search"
              value={filters.location}
              onChange={(event) =>
                setFilters((current) => ({ ...current, location: event.target.value }))
              }
              placeholder="City or property name"
              className={`${inputClass} mt-1.5`}
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className={labelClass}>
              Max price / night
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="10"
              inputMode="numeric"
              value={filters.maxPrice}
              onChange={(event) =>
                setFilters((current) => ({ ...current, maxPrice: event.target.value }))
              }
              placeholder="Any"
              className={`${inputClass} mt-1.5`}
            />
          </div>

          <div>
            <label htmlFor="filter-min-guests" className={labelClass}>
              Guests
            </label>
            <select
              id="filter-min-guests"
              value={filters.minGuests}
              onChange={(event) =>
                setFilters((current) => ({ ...current, minGuests: event.target.value }))
              }
              className={`${inputClass} mt-1.5`}
            >
              <option value="">Any</option>
              {guestOptions.map((count) => (
                <option key={count} value={count}>
                  {count}+ guests
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setFilters(noFilters)}
              className={`${secondaryButtonClass} w-full`}
            >
              Reset filters
            </button>
          </div>
        </div>
      </section>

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
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <li key={index} className={`${cardClass} overflow-hidden`}>
              <div className="aspect-[4/3] animate-pulse bg-slate-200" />
              <div className="space-y-3 p-4">
                <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
                <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !error && properties.length === 0 && (
        <div className={`${cardClass} mt-8 p-8`}>
          <h2 className="text-base font-semibold text-slate-900">No stays match those filters</h2>
          <p className="mt-1 max-w-prose text-sm text-slate-600">
            Widen your price or guest count, or clear the filters to see every home.
          </p>
          <button
            type="button"
            onClick={() => setFilters(noFilters)}
            className={`${secondaryButtonClass} mt-4`}
          >
            Reset filters
          </button>
        </div>
      )}

      {!isLoading && properties.length > 0 && (
        <>
          <p className="mt-8 text-sm text-slate-600">
            {properties.length} {properties.length === 1 ? 'stay' : 'stays'} available
          </p>

          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => {
              const amenities = parseAmenities(property.amenities);

              return (
                <li key={property.id} className="relative">
                  <article
                    className={`${cardClass} group h-full overflow-hidden transition hover:shadow-md focus-within:ring-2 focus-within:ring-slate-900 focus-within:ring-offset-2`}
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                      {property.imageUrl ? (
                        <img
                          src={property.imageUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-xs font-medium uppercase tracking-wide text-slate-400">
                          Photo coming soon
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 p-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {property.location}
                        </p>
                        <h2 className="mt-1 text-base font-semibold text-slate-900">
                          <Link to={`/stays/${property.id}`} className="after:absolute after:inset-0">
                            {property.name}
                          </Link>
                        </h2>
                      </div>

                      <p className="text-sm text-slate-600">
                        {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} ·
                        Up to {property.maxGuests} guests
                      </p>

                      {amenities.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5">
                          {amenities.slice(0, 3).map((amenity) => (
                            <li
                              key={amenity}
                              className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                            >
                              {amenity}
                            </li>
                          ))}
                          {amenities.length > 3 && (
                            <li className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                              +{amenities.length - 3}
                            </li>
                          )}
                        </ul>
                      )}

                      <p className="pt-1 text-sm text-slate-500">
                        <span className="text-lg font-semibold text-slate-900">
                          {formatCurrency(property.pricePerNight)}
                        </span>{' '}
                        / night
                      </p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
