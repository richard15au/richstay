import {
  cancelBooking,
  createBooking,
  getGuestRequests,
  getProperties,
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
});
