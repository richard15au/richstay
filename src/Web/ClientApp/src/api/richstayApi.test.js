import { TextDecoder, TextEncoder } from 'util';
import {
  cancelBooking,
  createBooking,
  getAuthMe,
  getConciergeSessions,
  getGuestRequests,
  getMyBookings,
  getProperties,
  setAuthHeaderProvider,
  streamConciergeChat,
  updateGuestRequest,
} from './richstayApi';

// jsdom does not ship the encoding APIs the SSE reader relies on.
global.TextDecoder = global.TextDecoder ?? TextDecoder;
global.TextEncoder = global.TextEncoder ?? TextEncoder;

const streamResponse = (...chunks) => ({
  ok: true,
  status: 200,
  body: {
    getReader: () => {
      let index = 0;

      return {
        read: async () =>
          index < chunks.length
            ? { done: false, value: new TextEncoder().encode(chunks[index++]) }
            : { done: true, value: undefined },
      };
    },
  },
});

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

  it('fetches concierge chat history with auth headers', async () => {
    const sessions = [
      {
        id: 1,
        title: 'Policy questions',
        created: '2026-01-01T10:00:00Z',
        lastModified: '2026-01-01T10:05:00Z',
        messages: [],
      },
    ];
    global.fetch.mockResolvedValue(jsonResponse(sessions));
    setAuthHeaderProvider(async () => ({ Authorization: 'Bearer token-123' }));

    await expect(getConciergeSessions()).resolves.toEqual(sessions);
    expect(global.fetch).toHaveBeenCalledWith('/api/Concierge/sessions', {
      headers: { Authorization: 'Bearer token-123' },
    });
  });

  it('parses session, delta, citations and done events from the SSE stream', async () => {
    const citation = {
      propertyId: 3,
      propertyName: 'Harbour Loft',
      policyType: 'Cancellation',
      excerpt: 'Free cancellation up to 48 hours before check-in.',
    };
    global.fetch.mockResolvedValue(
      streamResponse(
        'data: {"type":"session","sessionId":7}\n\n',
        'data: {"type":"delta","delta":"Harbour Loft "}\n\n' +
          'data: {"type":"delta","delta":"allows free cancellation."}\n\n',
        `data: ${JSON.stringify({ type: 'citations', citations: [citation] })}\n\n`,
        'data: {"type":"done","sessionId":7}\n\n',
      ),
    );
    const events = [];

    await streamConciergeChat(null, 'Cancellation policy for Harbour Loft?', (event) =>
      events.push(event),
    );

    expect(events).toEqual([
      { type: 'session', sessionId: 7 },
      { type: 'delta', delta: 'Harbour Loft ' },
      { type: 'delta', delta: 'allows free cancellation.' },
      { type: 'citations', citations: [citation] },
      { type: 'done', sessionId: 7 },
    ]);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/Concierge/chat',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ sessionId: null, message: 'Cancellation policy for Harbour Loft?' }),
      }),
    );
  });

  it('emits an event that arrives without a trailing blank line', async () => {
    global.fetch.mockResolvedValue(streamResponse('data: {"type":"delta","delta":"Hi"}'));

    const deltas = [];
    await streamConciergeChat(4, 'Hello', (event) => deltas.push(event.delta));

    expect(deltas).toEqual(['Hi']);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/Concierge/chat',
      expect.objectContaining({ body: JSON.stringify({ sessionId: 4, message: 'Hello' }) }),
    );
  });

  it('skips malformed SSE frames without dropping the rest of the stream', async () => {
    global.fetch.mockResolvedValue(
      streamResponse('data: not-json\n\n', 'data: {"type":"blocked","error":"Blocked"}\n\n'),
    );
    const events = [];

    await streamConciergeChat(null, 'Something unsafe', (event) => events.push(event));

    expect(events).toEqual([{ type: 'blocked', error: 'Blocked' }]);
  });

  it('throws a clean error when the concierge stream is rejected', async () => {
    global.fetch.mockResolvedValue(errorResponse({}, 401));

    await expect(streamConciergeChat(null, 'Hello', () => undefined)).rejects.toThrow(
      'Please sign in to continue.',
    );
  });

  it('reports an unreachable API from the concierge stream', async () => {
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(streamConciergeChat(null, 'Hello', () => undefined)).rejects.toThrow(
      'Could not reach RichStay. Check your connection and try again.',
    );
  });
});
