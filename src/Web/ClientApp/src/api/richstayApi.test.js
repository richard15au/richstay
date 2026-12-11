import {
  cancelBooking,
  createBooking,
  getAuthMe,
  getGuestRequests,
  getMyBookings,
  getProperties,
  setAuthHeaderProvider,
  updateGuestRequest,
} from './richstayApi';

const bookingRequest = {
  propertyId: 3,
  guestName: 'Alex Morgan',
  guestEmail: 'alex@example.com',
  checkInDate: '2026-02-01',
  checkOutDate: '2026-02-04',
  guestsCount: 2,
};

const jsonResponse = (body, status = 200) => ({
  ok: true,
  status,
  json: async () => body,
});

const errorResponse = (body, status = 400) => ({
  ok: false,
  status,
  json: async () => body,
});

describe('richstayApi', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    setAuthHeaderProvider(null);
    delete global.fetch;
  });

  it('sends no filter query string when no filters are set', async () => {
    global.fetch.mockResolvedValue(jsonResponse([]));

    await getProperties();

    expect(global.fetch).toHaveBeenCalledWith('/api/Properties', undefined);
  });

  it('maps filters to the query string', async () => {
    global.fetch.mockResolvedValue(jsonResponse([]));

    await getProperties({ location: 'Porto', maxPrice: 200, minGuests: 2 });

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/Properties?location=Porto&maxPrice=200&minGuests=2',
      undefined,
    );
  });

  it('posts a booking as JSON and returns the created booking', async () => {
    const created = { id: 11, bookingReference: 'RS-2026-1234' };
    global.fetch.mockResolvedValue(jsonResponse(created, 201));

    await expect(createBooking(bookingRequest)).resolves.toBe(created);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/Bookings',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingRequest),
      }),
    );
  });

  it('resolves 204 responses without a body', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 204,
      json: async () => {
        throw new Error('204 has no body');
      },
    });

    await expect(cancelBooking(7)).resolves.toBeUndefined();
    expect(global.fetch).toHaveBeenCalledWith('/api/Bookings/7/cancel', { method: 'POST' });
  });

  it('filters guest requests by booking', async () => {
    global.fetch.mockResolvedValue(jsonResponse([]));

    await getGuestRequests(4);

    expect(global.fetch).toHaveBeenCalledWith('/api/GuestRequests?bookingId=4', undefined);
  });

  it('puts guest request status updates', async () => {
    global.fetch.mockResolvedValue(jsonResponse(undefined, 204));
    const update = { id: 2, status: 2, staffResponse: 'Fresh towels delivered.' };

    await updateGuestRequest(2, update);

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/GuestRequests/2',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify(update) }),
    );
  });

  it('surfaces ASP.NET validation errors as one readable message', async () => {
    global.fetch.mockResolvedValue(
      errorResponse({
        title: 'One or more validation errors occurred.',
        errors: {
          GuestsCount: ['This property sleeps a maximum of 2 guests.'],
          CheckInDate: ['This property is already booked for the selected dates.'],
        },
      }),
    );

    await expect(createBooking(bookingRequest)).rejects.toThrow(
      'This property sleeps a maximum of 2 guests. This property is already booked for the selected dates.',
    );
  });

  it('falls back to the ProblemDetails detail', async () => {
    global.fetch.mockResolvedValue(
      errorResponse({ title: 'Not Found', detail: 'The specified resource was not found.' }, 404),
    );

    await expect(getGuestRequests(99)).rejects.toThrow(
      'The specified resource was not found.',
    );
  });

  it('reports the status code when the error body is not JSON', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('Unexpected token < in JSON');
      },
    });

    await expect(getProperties()).rejects.toThrow(
      'Something went wrong (HTTP 500). Please try again.',
    );
  });

  it('reports an unreachable API', async () => {
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(getProperties()).rejects.toThrow(
      'Could not reach RichStay. Check your connection and try again.',
    );
  });

  it('fetches the current auth state from /api/Auth/me', async () => {
    const me = {
      isAuthenticated: true,
      userId: 'demo-host-1',
      name: 'Demo Host',
      email: 'host@richstay.local',
      roles: ['Host'],
      authMode: 'DevDemo',
    };
    global.fetch.mockResolvedValue(jsonResponse(me));

    await expect(getAuthMe()).resolves.toEqual(me);
    expect(global.fetch).toHaveBeenCalledWith('/api/Auth/me', undefined);
  });

  it('sends the demo role headers from the auth header provider', async () => {
    global.fetch.mockResolvedValue(jsonResponse([]));
    setAuthHeaderProvider(async () => ({
      'X-Demo-Roles': 'Host',
      'X-Demo-User-Id': 'demo-host-1',
    }));

    await getProperties();

    expect(global.fetch).toHaveBeenCalledWith('/api/Properties', {
      headers: { 'X-Demo-Roles': 'Host', 'X-Demo-User-Id': 'demo-host-1' },
    });
  });

  it('merges the Authorization header with existing request headers', async () => {
    global.fetch.mockResolvedValue(jsonResponse({ id: 11 }, 201));
    setAuthHeaderProvider(async () => ({ Authorization: 'Bearer token-123' }));

    await createBooking(bookingRequest);

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/Bookings',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-123',
        },
      }),
    );
  });

  it('sends no auth headers once the provider is cleared', async () => {
    global.fetch.mockResolvedValue(jsonResponse([]));
    setAuthHeaderProvider(async () => ({ Authorization: 'Bearer token-123' }));
    setAuthHeaderProvider(null);

    await cancelBooking(7);

    expect(global.fetch).toHaveBeenCalledWith('/api/Bookings/7/cancel', { method: 'POST' });
  });

  it('asks the user to sign in when the API rejects the request with 401', async () => {
    global.fetch.mockResolvedValue(errorResponse({}, 401));

    await expect(getMyBookings()).rejects.toThrow('Please sign in to continue.');
  });

  it('explains a missing permission on 403', async () => {
    global.fetch.mockResolvedValue(errorResponse({}, 403));

    await expect(getMyBookings()).rejects.toThrow("You don't have permission for this action.");
  });

  it('prefers a specific server message on 403', async () => {
    global.fetch.mockResolvedValue(
      errorResponse({ detail: 'Only hosts who own this stay can edit it.' }, 403),
    );

    await expect(getMyBookings()).rejects.toThrow('Only hosts who own this stay can edit it.');
  });
});
