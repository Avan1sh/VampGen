import { useEffect, useRef, useState } from 'react';
import { SendHorizontal, X } from 'lucide-react';
import { FAQS } from '@/data/faqs';
import { SUPPORT_EMAIL } from '@/components/ContactDialog';
import {
  MAX_MESSAGE_LENGTH,
  SupportError,
  isSupportConfigured,
  support,
  type ChatMessage,
} from '@/lib/support';
import Mascot from './Mascot';
import OrderPicker from './OrderPicker';
import TicketForm from './TicketForm';

/** Offered as one-tap questions; answered from the FAQ without calling the service. */
const QUICK_QUESTIONS = [
  'How long does delivery take?',
  'What is your return policy?',
  'How do I know which size to order?',
  'How do I track my order?',
];
const QUICK_FAQS = FAQS.filter((f) => QUICK_QUESTIONS.includes(f.q));

/** A reply this slow means that the free host is still waking the service up. */
const SLOW_REPLY_MS = 8_000;

/** The customer's own words, without the one-tap questions they already got an answer to. */
const customerWords = (messages: ChatMessage[]) =>
  messages
    .filter((m) => m.role === 'user' && !FAQS.some((f) => f.q === m.content))
    .map((m) => m.content)
    .join('\n\n');

const BUBBLE = 'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 font-inter text-sm leading-relaxed';

function Bubble({ role, children }: { role: ChatMessage['role']; children: React.ReactNode }) {
  return role === 'user' ? (
    <div className={`${BUBBLE} ml-auto w-fit rounded-br-sm bg-dark-blood text-ghost`}>{children}</div>
  ) : (
    <div className={`${BUBBLE} w-fit rounded-bl-sm bg-ash text-bone`}>{children}</div>
  );
}

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const live = isSupportConfigured();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [notice, setNotice] = useState('');
  const [slow, setSlow] = useState(false);
  /** The assistant's last reply asked which order it is about. */
  const [askingForOrder, setAskingForOrder] = useState(false);
  /** The open ticket form. A recap is one that the assistant wrote. */
  const [form, setForm] = useState<{ text: string; recap: boolean } | null>(null);
  const [email, setEmail] = useState<string>();
  /** What the next ticket is about: one id per ticket, and the message where it starts. */
  const [problem, setProblem] = useState(() => ({ id: crypto.randomUUID(), start: 0 }));
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const focusChat = () => {
    // On touch screens, focusing the box would throw the keyboard over the chat.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    ((!touch && inputRef.current) || panelRef.current)?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (open) focusChat();
  }, [open]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), SLOW_REPLY_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);

  // Keep the newest content in view. A finished reply is scrolled to its start,
  // so a long answer can be read from the top.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const last = log.querySelector<HTMLElement>('[data-latest]');
    log.scrollTop =
      last && !waiting && !form && !notice
        ? last.offsetTop - log.offsetTop - 16
        : log.scrollHeight;
  }, [messages, waiting, slow, notice, form, open]);

  const askFaq = (faq: (typeof FAQS)[number]) => {
    setMessages((m) => [...m, { role: 'user', content: faq.q }, { role: 'assistant', content: faq.a }]);
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || waiting) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setNotice('');
    setAskingForOrder(false);
    setWaiting(true);
    try {
      const { reply, ticket, asking_for } = await support.chat(next);
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
      setAskingForOrder(asking_for === 'order_number');
      if (ticket) {
        setForm({ text: ticket.text, recap: true });
        const mentioned = ticket.email;
        // An address in this message is newer than the one in the form.
        if (mentioned) setEmail((e) => (e === undefined || content.includes(mentioned) ? mentioned : e));
      } else {
        // The last recap no longer matches the chat. A form they opened themselves stays.
        setForm((f) => (f?.recap ? null : f));
      }
    } catch (err) {
      if (err instanceof SupportError && err.status === 429) {
        setNotice('That was a lot of messages at once. Please wait a few minutes and try again.');
      } else {
        setNotice('I can’t answer right now. Leave your details and our team will take it from here.');
        setForm((f) => f ?? { text: customerWords(next.slice(problem.start)), recap: false });
      }
    } finally {
      setWaiting(false);
    }
  };

  const sendDraft = () => {
    if (waiting) return;
    void send(draft);
    setDraft('');
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Support chat"
      tabIndex={-1}
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed origin-bottom-right animate-in fade-in zoom-in-95 duration-300 motion-reduce:animate-none inset-x-3 bottom-3 z-40 outline-none sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      {/* The mascot peeks over the top edge; the clip stops it showing through below. */}
      <div className="pointer-events-none absolute -top-[62px] left-4 h-[64px] w-[92px] overflow-hidden" aria-hidden="true">
        <Mascot className="block h-auto w-full" />
      </div>

      <div className="relative flex h-[min(560px,calc(100dvh-170px))] flex-col overflow-hidden rounded-2xl border border-blood/30 bg-crypt shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
        <header className="flex items-center justify-between border-b border-white/10 bg-crimson-abyss/60 px-4 py-3">
          <div>
            <h2 className="font-cinzel text-lg leading-tight text-ghost">Stitch</h2>
            <p className="font-inter text-xs text-mist">VAMPGEN {live ? 'AI' : 'support'} assistant</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support chat"
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-mist transition-colors hover:bg-white/10 hover:text-ghost"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* data-lenis-prevent: let the wheel scroll the chat, not the page behind it. */}
        <div ref={logRef} data-lenis-prevent className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
          <div role="log" aria-live="polite" className="space-y-3">
            <Bubble role="assistant">Hi, I’m Stitch! What can I help you with?</Bubble>
            {messages.map((m, i) => (
              <div key={i} data-latest={i === messages.length - 1 ? '' : undefined}>
                <Bubble role={m.role}>{m.content}</Bubble>
              </div>
            ))}
            {waiting && (
              <div className={`${BUBBLE} flex w-fit gap-1.5 rounded-bl-sm bg-ash py-4`}>
                <span className="sr-only">Stitch is typing</span>
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-mist motion-reduce:animate-none"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            )}
            {slow && (
              <p className="font-inter text-xs leading-relaxed text-mist">
                If I was asleep, this can take up to a minute.
              </p>
            )}
            {notice && <p className="font-inter text-xs leading-relaxed text-ember">{notice}</p>}
          </div>

          {!waiting && !form && (messages.length === 0 || !live) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {QUICK_FAQS.filter((f) => !messages.some((m) => m.content === f.q)).map((f) => (
                <button
                  key={f.q}
                  type="button"
                  onClick={() => askFaq(f)}
                  className="rounded-full border border-blood/40 px-3 py-2 text-left font-inter text-xs text-ghost transition-colors hover:bg-blood/15"
                >
                  {f.q}
                </button>
              ))}
            </div>
          )}

          {askingForOrder && !form && (
            <OrderPicker
              onPick={(order) => {
                void send(order);
                focusChat(); // the button they pressed is gone
              }}
            />
          )}

          {/* Hidden while a reply is on its way, because that may change the recap. */}
          {form && (
            <div hidden={waiting}>
              <TicketForm
                key={form.text}
                initialText={form.text}
                recap={form.recap}
                email={email}
                onEmailChange={setEmail}
                chatId={problem.id}
                messages={messages}
                onCancel={() => setForm(null)}
                onSent={(content) => {
                  setForm(null);
                  setNotice('');
                  setMessages((m) => [...m, { role: 'assistant', content }]);
                  setProblem({ id: crypto.randomUUID(), start: messages.length });
                }}
              />
            </div>
          )}
        </div>

        {live ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendDraft();
            }}
            className="border-t border-white/10 p-3"
          >
            <div className="flex items-end gap-2">
              {/* 16px text on phones: iOS zooms the page into anything smaller. */}
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    sendDraft();
                  }
                }}
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                aria-label="Your message"
                placeholder="Type your message…"
                className="[field-sizing:content] max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-white/10 bg-ash px-3 py-2.5 font-inter text-base text-ghost outline-none placeholder:text-smoke focus:border-blood/60 sm:text-sm"
              />
              <button
                type="submit"
                disabled={!draft.trim() || waiting}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blood text-white transition-colors hover:bg-dark-blood disabled:opacity-40"
              >
                <SendHorizontal className="h-5 w-5" />
              </button>
            </div>
            {!form && (
              <button
                type="button"
                onClick={() => setForm({ text: customerWords(messages.slice(problem.start)), recap: false })}
                className="mt-1 py-1 font-inter text-xs text-mist underline-offset-4 transition-colors hover:text-ghost hover:underline"
              >
                Talk to a person
              </button>
            )}
          </form>
        ) : (
          <p className="border-t border-white/10 px-4 py-3 font-inter text-xs leading-relaxed text-mist">
            Live chat isn’t available yet. Pick a question above, or email{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-ember hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}
