import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  MAX_TICKET_LENGTH,
  MIN_TICKET_LENGTH,
  SupportError,
  support,
  type ChatMessage,
} from '@/lib/support';

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-crypt px-3 py-2 font-inter text-base text-ghost outline-none focus:border-blood/60 sm:text-sm';

/** Hands the conversation to a person by opening a support ticket. */
export default function TicketForm({
  initialText,
  recap,
  email: typedEmail,
  onEmailChange,
  chatId,
  messages,
  onCancel,
  onSent,
}: {
  initialText: string;
  /** The assistant wrote the text: show it to check first, and edit it on request. */
  recap: boolean;
  /** Undefined until the customer gives one, here or in the chat. */
  email: string | undefined;
  onEmailChange: (email: string) => void;
  chatId: string;
  messages: ChatMessage[];
  onCancel: () => void;
  onSent: (confirmation: string) => void;
}) {
  const { user } = useAuth();
  const email = typedEmail ?? user?.email ?? '';
  const [text, setText] = useState(initialText.slice(0, MAX_TICKET_LENGTH));
  const [editing, setEditing] = useState(!recap);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);

  // "Change" is replaced by the text box, so move the focus there with it.
  useEffect(() => {
    if (recap && editing) textRef.current?.focus();
  }, [recap, editing]);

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
      const ticket = await support.createTicket({
        text: message,
        email: email.trim(),
        chat_id: chatId,
        messages,
      });
      onSent(
        `Thanks, our team has your message. Your ticket number is #${ticket.ticket_id}, and we reply within one business day.` +
          (ticket.email_queued ? ` A confirmation is on its way to ${email.trim()}.` : '')
      );
    } catch (err) {
      const status = err instanceof SupportError ? err.status : undefined;
      setError(
        status === 422
          ? 'Please check your email address and message.'
          : status === 429
            ? 'Too many requests. Please wait a few minutes and try again.'
            : 'That didn’t send. Your message is still here, so please try again in a moment.'
      );
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} aria-label="Contact our team" className="space-y-3 rounded-xl border border-blood/30 bg-ash p-3.5">
      <p className="font-inter text-sm font-semibold text-ghost">
        {recap ? 'Not sent yet. Does this look right?' : 'Send this to our team'}
      </p>
      {editing ? (
        <label className="block font-inter text-xs text-mist">
          Message
          <textarea
            ref={textRef}
            required
            rows={3}
            maxLength={MAX_TICKET_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${FIELD} [field-sizing:content] max-h-32 min-h-20 resize-none`}
          />
        </label>
      ) : (
        <p className="whitespace-pre-wrap break-words font-inter text-sm leading-snug text-bone">{text}</p>
      )}
      <label className="block font-inter text-xs text-mist">
        Email for our reply
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={FIELD}
        />
      </label>
      {messages.length > 0 && (
        <p className="font-inter text-xs text-mist">We’ll attach this chat, so there’s no need to repeat it.</p>
      )}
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
        {!editing && (
          <button
            type="button"
            disabled={sending}
            onClick={() => setEditing(true)}
            className="rounded-lg border border-blood/40 px-4 py-2.5 font-inter text-xs text-ghost transition-colors hover:bg-blood/15 disabled:opacity-50"
          >
            Change
          </button>
        )}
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
