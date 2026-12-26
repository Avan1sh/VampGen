import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SupportChat from './SupportChat';

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { email: 'mina@example.com' } }),
}));

const fetchMock = vi.fn();
const respond = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const sentBody = (call: number) => JSON.parse(fetchMock.mock.calls[call][1].body);

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubEnv('VITE_SUPPORT_API_URL', 'https://support.test/');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const openChat = () => userEvent.click(screen.getByRole('button', { name: 'Need help?' }));
const say = (text: string) => userEvent.type(screen.getByLabelText('Your message'), `${text}{Enter}`);

describe('launcher', () => {
  it('opens the chat from the cloud', async () => {
    render(<SupportChat />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await openChat();
    expect(screen.getByRole('dialog', { name: 'Support chat' })).toBeVisible();
  });

  it('opens from the mascot, and Escape returns focus to it', async () => {
    render(<SupportChat />);
    await userEvent.click(screen.getByRole('button', { name: 'Open support chat' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open support chat' })).toHaveFocus();
  });

  it('keeps a dismissed cloud hidden for the session but leaves the mascot', async () => {
    const { unmount } = render(<SupportChat />);
    await userEvent.click(screen.getByRole('button', { name: 'Hide this message' }));
    unmount();
    render(<SupportChat />);
    expect(screen.queryByText('Need help?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open support chat' })).toBeInTheDocument();
  });
});

describe('without a support service', () => {
  it('answers FAQs locally and offers no message box', async () => {
    vi.stubEnv('VITE_SUPPORT_API_URL', '');
    render(<SupportChat />);
    await openChat();
    expect(screen.queryByLabelText('Your message')).not.toBeInTheDocument();
    expect(screen.getByText(/Live chat isn’t available yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'What is your return policy?' }));
    expect(screen.getByText(/You have 30 days from delivery/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('with a support service', () => {
  it('sends the whole conversation and keeps it when the chat is closed', async () => {
    render(<SupportChat />);
    await openChat();
    respond({ reply: 'Size up for coats.', needs_human: false });
    await say('What size coat?');
    await screen.findByText('Size up for coats.');
    respond({ reply: 'You are welcome.', needs_human: false });
    await say('Thanks');
    await screen.findByText('You are welcome.');

    expect(fetchMock.mock.calls[0][0]).toBe('https://support.test/chat');
    expect(sentBody(1).messages).toEqual([
      { role: 'user', content: 'What size coat?' },
      { role: 'assistant', content: 'Size up for coats.' },
      { role: 'user', content: 'Thanks' },
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'Close support chat' }));
    await openChat();
    expect(screen.getByText('Size up for coats.')).toBeVisible();
  });

  it('never sends more than the latest 20 messages', async () => {
    render(<SupportChat />);
    await openChat();
    for (let i = 0; i < 11; i++) {
      respond({ reply: `answer ${i}`, needs_human: false });
      await say(`q${i}`);
      await screen.findByText(`answer ${i}`);
    }
    const { messages } = sentBody(10);
    expect(messages).toHaveLength(20);
    expect(messages.at(-1)).toEqual({ role: 'user', content: 'q10' });
  });

  it('renders replies as text, never as HTML', async () => {
    render(<SupportChat />);
    await openChat();
    respond({ reply: '<img src=x alt="injected">', needs_human: false });
    await say('hi');
    expect(await screen.findByText('<img src=x alt="injected">')).toBeInTheDocument();
    expect(screen.queryByAltText('injected')).not.toBeInTheDocument();
  });

  it('offers a prefilled ticket form when a person is needed', async () => {
    render(<SupportChat />);
    await openChat();
    respond({ reply: 'Let me get someone.', needs_human: true });
    await say('My parcel is lost');
    expect(await screen.findByLabelText('Message')).toHaveValue('My parcel is lost');
    expect(screen.getByLabelText('Email')).toHaveValue('mina@example.com');

    respond({ ticket_id: 'T-42', email_queued: false });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/Your reference is T-42/)).not.toHaveTextContent('confirmation');
    expect(sentBody(1)).toEqual({ text: 'My parcel is lost', email: 'mina@example.com' });
  });

  it('mentions a confirmation email only when one was queued', async () => {
    render(<SupportChat />);
    await openChat();
    await userEvent.click(screen.getByRole('button', { name: 'Talk to a person' }));
    await userEvent.type(screen.getByLabelText('Message'), 'Wrong size arrived');
    respond({ ticket_id: 'T-43', email_queued: true });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/confirmation is on its way to mina@example.com/)).toBeInTheDocument();
  });

  it('falls back to the form when the service is down, but not when rate limited', async () => {
    render(<SupportChat />);
    await openChat();
    respond({ detail: 'slow down' }, 429);
    await say('hello');
    expect(await screen.findByText(/wait a minute/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await say('anyone there');
    await waitFor(() => expect(screen.getByLabelText('Message')).toHaveValue('hello\n\nanyone there'));
  });
});
