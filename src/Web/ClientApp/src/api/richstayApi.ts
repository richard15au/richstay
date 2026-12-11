const apiBase = '/api';

export type AuthHeaderProvider = () => Promise<Record<string, string>>;

let authHeaderProvider: AuthHeaderProvider | null = null;

export function setAuthHeaderProvider(provider: AuthHeaderProvider | null): void {
  authHeaderProvider = provider;
}

async function readAuthHeaders(): Promise<Record<string, string>> {
  if (!authHeaderProvider) return {};

  try {
    return await authHeaderProvider();
  } catch {
    // A failed token request should surface as a normal 401 from the API, not an unhandled error.
    return {};
  }
}

export interface AuthMeDto {
  isAuthenticated: boolean;
  userId: string | null;
  name: string | null;
  email: string | null;
  roles: string[];
  authMode: string;
}

export interface PropertyDto {
  id: number;
  name: string;
  location: string;
  description: string;
  pricePerNight: number;
  maxGuests: number;
  bedrooms: number;
  imageUrl: string;
  amenities: string;
  checkInPolicy: string;
  houseRules: string;
  cancellationPolicy: string;
  hostUserId: string;
  isActive: boolean;
}

export interface BookingDto {
  id: number;
  bookingReference: string;
  propertyId: number;
  propertyName: string;
  propertyLocation: string;
  propertyImageUrl: string;
  guestUserId: string;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  totalPrice: number;
  status: BookingStatus;
  guestRequestsCount: number;
}

export interface GuestRequestDto {
  id: number;
  bookingId: number;
  bookingReference: string;
  propertyName: string;
  guestName: string;
  requestType: GuestRequestType;
  notes: string;
  status: GuestRequestStatus;
  staffResponse: string | null;
  created: string;
}

export enum BookingStatus {
  Pending = 0,
  Confirmed = 1,
  Cancelled = 2,
  Completed = 3,
}

export enum GuestRequestType {
  LateCheckout = 0,
  Housekeeping = 1,
  AirportPickup = 2,
  Other = 3,
}

export enum GuestRequestStatus {
  Open = 0,
  InProgress = 1,
  Resolved = 2,
  Declined = 3,
}

export const bookingStatusLabels: Record<BookingStatus, string> = {
  [BookingStatus.Pending]: 'Pending',
  [BookingStatus.Confirmed]: 'Confirmed',
  [BookingStatus.Cancelled]: 'Cancelled',
  [BookingStatus.Completed]: 'Completed',
};

export const guestRequestTypeLabels: Record<GuestRequestType, string> = {
  [GuestRequestType.LateCheckout]: 'Late checkout',
  [GuestRequestType.Housekeeping]: 'Housekeeping',
  [GuestRequestType.AirportPickup]: 'Airport pickup',
  [GuestRequestType.Other]: 'Other',
};

export const guestRequestStatusLabels: Record<GuestRequestStatus, string> = {
  [GuestRequestStatus.Open]: 'Open',
  [GuestRequestStatus.InProgress]: 'In progress',
  [GuestRequestStatus.Resolved]: 'Resolved',
  [GuestRequestStatus.Declined]: 'Declined',
};

export const guestRequestTypes: GuestRequestType[] = [
  GuestRequestType.LateCheckout,
  GuestRequestType.Housekeeping,
  GuestRequestType.AirportPickup,
  GuestRequestType.Other,
];

export const guestRequestStatuses: GuestRequestStatus[] = [
  GuestRequestStatus.Open,
  GuestRequestStatus.InProgress,
  GuestRequestStatus.Resolved,
  GuestRequestStatus.Declined,
];

export interface PolicyCitation {
  propertyId: number;
  propertyName: string;
  policyType: string;
  excerpt: string;
}

export interface ChatMessageDto {
  id: number;
  role: string;
  content: string;
  citations: PolicyCitation[];
  created: string;
}

export interface ChatSessionDto {
  id: number;
  title: string;
  created: string;
  lastModified: string;
  messages: ChatMessageDto[];
}

export interface ConciergeStreamEvent {
  type: 'session' | 'delta' | 'citations' | 'blocked' | 'error' | 'done';
  sessionId?: number;
  delta?: string;
  citations?: PolicyCitation[];
  error?: string;
}

export interface PropertyFilters {
  location?: string;
  maxPrice?: number;
  minGuests?: number;
}

export interface CreatePropertyRequest {
  name: string;
  location: string;
  description: string;
  pricePerNight: number;
  maxGuests: number;
  bedrooms: number;
  imageUrl: string;
  amenities: string;
  checkInPolicy: string;
  houseRules: string;
  cancellationPolicy: string;
}

export interface CreateBookingRequest {
  propertyId: number;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
}

export interface CreateGuestRequestRequest {
  bookingId: number;
  requestType: GuestRequestType;
  notes: string;
}

export interface UpdateGuestRequestRequest {
  id: number;
  status: GuestRequestStatus;
  staffResponse: string | null;
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const authHeaders = await readAuthHeaders();
  const requestInit =
    Object.keys(authHeaders).length > 0
      ? { ...init, headers: { ...init?.headers, ...authHeaders } }
      : init;

  let response: Response;

  try {
    response = await fetch(`${apiBase}${path}`, requestInit);
  } catch {
    throw new Error('Could not reach RichStay. Check your connection and try again.');
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (response.status === 204 ? undefined : await response.json()) as T;
}

function sendJson<T>(path: string, method: 'POST' | 'PUT', body: unknown): Promise<T> {
  return send<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function readErrorMessage(response: Response): Promise<string> {
  const statusFallbacks: Record<number, string> = {
    401: 'Please sign in to continue.',
    403: "You don't have permission for this action.",
  };
  const fallback =
    statusFallbacks[response.status] ??
    `Something went wrong (HTTP ${response.status}). Please try again.`;

  try {
    const problem = (await response.json()) as ProblemDetails;
    const validationMessages = problem.errors ? Object.values(problem.errors).flat() : [];

    if (validationMessages.length > 0) {
      return validationMessages.join(' ');
    }

    return problem.detail ?? problem.title ?? fallback;
  } catch {
    return fallback;
  }
}

export function getAuthMe(): Promise<AuthMeDto> {
  return send<AuthMeDto>('/Auth/me');
}

export function getProperties(filters: PropertyFilters = {}): Promise<PropertyDto[]> {
  const query = new URLSearchParams();

  if (filters.location) {
    query.set('location', filters.location);
  }

  if (filters.maxPrice !== undefined) {
    query.set('maxPrice', String(filters.maxPrice));
  }

  if (filters.minGuests !== undefined) {
    query.set('minGuests', String(filters.minGuests));
  }

  const queryString = query.toString();

  return send<PropertyDto[]>(`/Properties${queryString ? `?${queryString}` : ''}`);
}

export function getProperty(id: number): Promise<PropertyDto> {
  return send<PropertyDto>(`/Properties/${id}`);
}

export function createProperty(request: CreatePropertyRequest): Promise<number> {
  return sendJson<number>('/Properties', 'POST', request);
}

export function getBookings(): Promise<BookingDto[]> {
  return send<BookingDto[]>('/Bookings');
}

export function getMyBookings(): Promise<BookingDto[]> {
  return send<BookingDto[]>('/Bookings/mine');
}

export function createBooking(request: CreateBookingRequest): Promise<BookingDto> {
  return sendJson<BookingDto>('/Bookings', 'POST', request);
}

export function cancelBooking(id: number): Promise<void> {
  return send<void>(`/Bookings/${id}/cancel`, { method: 'POST' });
}

export function getGuestRequests(bookingId?: number): Promise<GuestRequestDto[]> {
  const queryString = bookingId !== undefined ? `?bookingId=${bookingId}` : '';

  return send<GuestRequestDto[]>(`/GuestRequests${queryString}`);
}

export function createGuestRequest(request: CreateGuestRequestRequest): Promise<number> {
  return sendJson<number>('/GuestRequests', 'POST', request);
}

export function updateGuestRequest(id: number, request: UpdateGuestRequestRequest): Promise<void> {
  return sendJson<void>(`/GuestRequests/${id}`, 'PUT', request);
}

export function getConciergeSessions(): Promise<ChatSessionDto[]> {
  return send<ChatSessionDto[]>('/Concierge/sessions');
}

function emitSseEvents(chunk: string, onEvent: (event: ConciergeStreamEvent) => void): void {
  for (const line of chunk.split('\n')) {
    if (!line.startsWith('data:')) continue;

    const payload = line.slice('data:'.length).trim();

    if (!payload) continue;

    let event: ConciergeStreamEvent;

    try {
      event = JSON.parse(payload) as ConciergeStreamEvent;
    } catch {
      // One malformed frame should not end the rest of the stream.
      continue;
    }

    onEvent(event);
  }
}

export async function streamConciergeChat(
  sessionId: number | null,
  message: string,
  onEvent: (event: ConciergeStreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const authHeaders = await readAuthHeaders();

  let response: Response;

  try {
    response = await fetch(`${apiBase}/Concierge/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...authHeaders,
      },
      body: JSON.stringify({ sessionId, message }),
      signal,
    });
  } catch {
    if (signal?.aborted) return;

    throw new Error('Could not reach RichStay. Check your connection and try again.');
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error('The concierge reply could not be read. Please try again.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>;

    try {
      chunk = await reader.read();
    } catch {
      if (signal?.aborted) return;

      throw new Error('The concierge reply stopped unexpectedly. Please try again.');
    }

    if (chunk.done) break;

    buffer += decoder.decode(chunk.value, { stream: true });

    // Events are separated by a blank line and can straddle chunk boundaries.
    let boundary = buffer.indexOf('\n\n');

    while (boundary >= 0) {
      emitSseEvents(buffer.slice(0, boundary), onEvent);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    emitSseEvents(buffer, onEvent);
  }
}
