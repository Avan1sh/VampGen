/**
 * Client for the support service (the customer-support-triage-router API).
 * It is a separate deployment from the store API, so it has its own origin.
 */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatReply {
  reply: string;
  needs_human: boolean;
}

export interface TicketReceipt {
  ticket_id: string;
  email_queued: boolean;
}

/** Limits enforced by the service; mirrored here so we never send a request it must reject. */
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_TICKET_LENGTH = 5000;
export const MIN_TICKET_LENGTH = 3;
const MAX_HISTORY = 20;

/** Generous, because free-tier hosts can take most of a minute to wake up. */
const TIMEOUT_MS = 75_000;

export class SupportError extends Error {
  /** HTTP status, or undefined when the service could not be reached. */
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

const baseUrl = () => (import.meta.env.VITE_SUPPORT_API_URL ?? '').trim().replace(/\/+$/, '');

/** False until the support service is deployed and VITE_SUPPORT_API_URL is set. */
export const isSupportConfigured = () => baseUrl() !== '';

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new SupportError('Support service unreachable');
  }
  if (!res.ok) throw new SupportError(`Support service responded ${res.status}`, res.status);
  try {
    return (await res.json()) as T;
  } catch {
    throw new SupportError('Support service sent an unreadable response', res.status);
  }
}

export const support = {
  /** `messages` is the whole conversation, oldest first, ending with the customer's. */
  chat: (messages: ChatMessage[]) =>
    post<ChatReply>('/chat', { messages: messages.slice(-MAX_HISTORY) }),
  createTicket: (ticket: { text: string; email: string }) =>
    post<TicketReceipt>('/tickets', ticket),
};
