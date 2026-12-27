import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SupportChat from './SupportChat';

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { email: 'mina@example.com' } }),
}));

/** Answers the chat and ticket requests, in order. */
const fetchMock = vi.fn();
/** Waking the service happens on its own, so it is counted apart. */
const wakeMock = vi.fn();
const respond = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const sentBody = (call: number) => JSON.parse(fetchMock.mock.calls[call][1].body);
const reply = (text: string, ticket: { text: string; email: string | null } | null = null) =>
  respond({ reply: text, needs_human: ticket !== null, asking_for: null, ticket });

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockReset();
  wakeMock.mockReset().mockResolvedValue(new Response());
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
    url.endsWith('/health') ? wakeMock(url) : fetchMock(url, init)
  );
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
    expect(wakeMock).not.toHaveBeenCalled();
  });
});

describe('with a support service', () => {
  it('wakes the service when the page loads and when the chat opens', async () => {
    wakeMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<SupportChat />);
    expect(wakeMock.mock.calls).toEqual([['https://support.test/health']]);
    await openChat();
    expect(wakeMock).toHaveBeenCalledTimes(2);
  });

  it('sends the whole conversation and keeps it when the chat is closed', async () => {
    render(<SupportChat />);
    await openChat();
    reply('Size up for coats.');
    await say('What size coat?');
    await screen.findByText('Size up for coats.');
    reply('You are welcome.');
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
      reply(`answer ${i}`);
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
    reply('<img src=x alt="injected">');
    await say('hi');
    expect(await screen.findByText('<img src=x alt="injected">')).toBeInTheDocument();
    expect(screen.queryByAltText('injected')).not.toBeInTheDocument();
  });

  it('shows the ticket the assistant wrote, and sends it with the chat', async () => {
    render(<SupportChat />);
    await openChat();
    reply('Which order was it?');
    await say('My coat is torn');
    await screen.findByText('Which order was it?');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();

    reply('Please check the summary below.', { text: 'Order: VG-1A2B3C4D\nItem: Coat', email: null });
    await say('VG-1A2B3C4D');
    const recap = await screen.findByRole('form');
    expect(recap).toHaveTextContent('Not sent yet. Does this look right?');
    expect(recap).toHaveTextContent('Order: VG-1A2B3C4D');
    expect(screen.queryByLabelText('Message')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Email for our reply')).toHaveValue('mina@example.com');

    respond({ ticket_id: 42, email_queued: false });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/Your ticket number is #42/)).not.toHaveTextContent('confirmation');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(sentBody(2)).toEqual({
      text: 'Order: VG-1A2B3C4D\nItem: Coat',
      email: 'mina@example.com',
      chat_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      messages: [
        { role: 'user', content: 'My coat is torn' },
        { role: 'assistant', content: 'Which order was it?' },
        { role: 'user', content: 'VG-1A2B3C4D' },
        { role: 'assistant', content: 'Please check the summary below.' },
      ],
    });
  });

  it('lets the customer change the summary before sending it', async () => {
    render(<SupportChat />);
    await openChat();
    reply('Please check it.', { text: 'Item: Coat', email: null });
    await say('My coat is torn');
    await userEvent.click(await screen.findByRole('button', { name: 'Change' }));
    expect(screen.getByLabelText('Message')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('Message'), ', size M');
    respond({ ticket_id: 42, email_queued: false });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(/#42/);
    expect(sentBody(1).text).toBe('Item: Coat, size M');
  });

  it('keeps the summary in step with the chat', async () => {
    render(<SupportChat />);
    await openChat();
    reply('Please check it.', { text: 'Size: M', email: 'lucy@example.com' });
    await say('Torn coat, size M, lucy@example.com');
    const emailBox = () => screen.getByLabelText('Email for our reply');
    await waitFor(() => expect(emailBox()).toHaveValue('lucy@example.com'));
    await userEvent.clear(emailBox());
    await userEvent.type(emailBox(), 'lucy@work.example');

    // A corrected detail updates the summary, and keeps the address typed into the form.
    reply('Updated.', { text: 'Size: L', email: 'lucy@example.com' });
    await say('Sorry, size L');
    expect(await screen.findByText('Size: L')).toBeInTheDocument();
    expect(screen.queryByText('Size: M')).not.toBeInTheDocument();
    expect(emailBox()).toHaveValue('lucy@work.example');

    // An address given in the chat afterwards is the newer one.
    reply('Updated.', { text: 'Size: L', email: 'lucy@home.example' });
    await say('Write to lucy@home.example');
    await waitFor(() => expect(emailBox()).toHaveValue('lucy@home.example'));

    // Without a ticket in the reply, the summary is out of date.
    reply('Which order was it?');
    await say('It is about another order');
    await screen.findByText('Which order was it?');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('retries with the same chat id, and starts a new one after the ticket', async () => {
    render(<SupportChat />);
    await openChat();
    reply('Please check it.', { text: 'Item: Coat', email: null });
    await say('My coat is torn');
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await userEvent.click(await screen.findByRole('button', { name: 'Send' }));
    await screen.findByText(/didn’t send/);
    respond({ ticket_id: 42, email_queued: false });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(/#42/);

    // The next problem doesn't start with the words of the last one.
    await userEvent.click(screen.getByRole('button', { name: 'Talk to a person' }));
    expect(screen.getByLabelText('Message')).toHaveValue('');
    await userEvent.type(screen.getByLabelText('Message'), 'Gift card question');
    respond({ ticket_id: 43, email_queued: false });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(/#43/);

    const [first, retry, second] = [1, 2, 3].map((call) => sentBody(call).chat_id);
    expect(retry).toBe(first);
    expect(second).not.toBe(first);
  });

  it('mentions a confirmation email only when one was queued', async () => {
    render(<SupportChat />);
    await openChat();
    await userEvent.click(screen.getByRole('button', { name: 'Talk to a person' }));
    await userEvent.type(screen.getByLabelText('Message'), 'Wrong size arrived');
    respond({ ticket_id: 43, email_queued: true });
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/confirmation is on its way to mina@example.com/)).toBeInTheDocument();
  });

  it('falls back to the form when the service is down, but not when rate limited', async () => {
    render(<SupportChat />);
    await openChat();
    respond({ detail: 'slow down' }, 429);
    await say('hello');
    expect(await screen.findByText(/wait a few minutes/)).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await say('anyone there');
    await waitFor(() => expect(screen.getByLabelText('Message')).toHaveValue('hello\n\nanyone there'));
  });
});
