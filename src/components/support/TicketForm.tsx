import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MAX_TICKET_LENGTH, MIN_TICKET_LENGTH, SupportError, support } from '@/lib/support';

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-crypt px-3 py-2 font-inter text-base text-ghost outline-none focus:border-blood/60 sm:text-sm';

/** Hands the conversation to a person by opening a support ticket. */
export default function TicketForm({
  initialText,
  onCancel,
  onSent,
}: {
  initialText: string;
  onCancel: () => void;
  onSent: (confirmation: string) => void;
}) {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [text, setText] = useState(initialText.slice(0, MAX_TICKET_LENGTH));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const message = text.trim();
    if (message.length < MIN_TICKET_LENGTH) {
      setError('Please tell us a little about the problem.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const ticket = await support.createTicket({ text: message, email: email.trim() });
      onSent(
        `Thanks, our team has your message. Your reference is ${ticket.ticket_id}.` +
          (ticket.email_queued ? ` A confirmation is on its way to ${email.trim()}.` : '')
      );
    } catch (err) {
      const status = err instanceof SupportError ? err.status : undefined;
      setError(
        status === 422
          ? 'Please check your email address and message.'
          : status === 429
            ? 'Too many requests. Please wait a minute and try again.'
            : 'That didn’t send. Your message is still here, so please try again in a moment.'
      );
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} aria-label="Contact our team" className="space-y-3 rounded-xl border border-blood/30 bg-ash p-3.5">
      <p className="font-inter text-sm font-semibold text-ghost">Send this to our team</p>
      <label className="block font-inter text-xs text-mist">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="block font-inter text-xs text-mist">
        Message
        <textarea
          required
          rows={3}
          maxLength={MAX_TICKET_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`${FIELD} resize-none`}
        />
      </label>
      {error && (
        <p role="alert" className="font-inter text-xs text-ember">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-blood px-4 py-2.5 font-inter text-xs font-semibold text-white transition-colors hover:bg-dark-blood disabled:opacity-50"
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-2.5 font-inter text-xs text-mist transition-colors hover:text-ghost"
        >
          Not now
        </button>
      </div>
    </form>
  );
}
