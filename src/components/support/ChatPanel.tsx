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
import TicketForm from './TicketForm';

/** Offered as one-tap questions; answered from the FAQ without calling the service. */
const QUICK_QUESTIONS = [
  'How long does delivery take?',
  'What is your return policy?',
  'How do I know which size to order?',
  'How do I track my order?',
];
const QUICK_FAQS = FAQS.filter((f) => QUICK_QUESTIONS.includes(f.q));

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
  const [showForm, setShowForm] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // On touch screens, focusing the box would throw the keyboard over the chat.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    ((!touch && inputRef.current) || panelRef.current)?.focus({ preventScroll: true });
  }, [open]);

  // Keep the newest content in view. A finished reply is scrolled to its start,
  // so a long answer can be read from the top.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const last = log.querySelector<HTMLElement>('[data-latest]');
    log.scrollTop =
      last && !waiting && !showForm && !notice
        ? last.offsetTop - log.offsetTop - 16
        : log.scrollHeight;
  }, [messages, waiting, notice, showForm, open]);

  const askFaq = (faq: (typeof FAQS)[number]) => {
    setMessages((m) => [...m, { role: 'user', content: faq.q }, { role: 'assistant', content: faq.a }]);
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || waiting) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setDraft('');
    setNotice('');
    setWaiting(true);
    try {
      const { reply, needs_human } = await support.chat(next);
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
      if (needs_human) setShowForm(true);
    } catch (err) {
      if (err instanceof SupportError && err.status === 429) {
        setNotice('That was a lot of messages at once. Please wait a minute and try again.');
      } else {
        setNotice('I can’t answer right now. Leave your details and our team will take it from here.');
        setShowForm(true);
      }
    } finally {
      setWaiting(false);
    }
  };

  const asked = messages.filter((m) => m.role === 'user' && !FAQS.some((f) => f.q === m.content));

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
      className="support-panel fixed inset-x-3 bottom-3 z-40 outline-none sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      {/* The mascot peeks over the top edge; the clip stops it showing through below. */}
      <div className="pointer-events-none absolute -top-[62px] left-4 h-[64px] w-[92px] overflow-hidden" aria-hidden="true">
        <div className="support-peek">
          <Mascot crop="head" mood={waiting ? 'thinking' : 'idle'} className="block h-auto w-full" />
        </div>
      </div>

      <div className="relative flex h-[min(560px,calc(100dvh-170px))] flex-col overflow-hidden rounded-2xl border border-blood/30 bg-crypt shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
        <header className="flex items-center justify-between border-b border-white/10 bg-crimson-abyss/60 px-4 py-3">
          <div>
            <h2 className="font-cinzel text-lg leading-tight text-ghost">Stitch</h2>
            <p className="font-inter text-xs text-mist">VAMPGEN support assistant</p>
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
            {notice && <p className="font-inter text-xs leading-relaxed text-ember">{notice}</p>}
          </div>

          {!waiting && !showForm && (messages.length === 0 || !live) && (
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

          {showForm && (
            <TicketForm
              initialText={asked.map((m) => m.content).join('\n\n')}
              onCancel={() => setShowForm(false)}
              onSent={(content) => {
                setShowForm(false);
                setNotice('');
                setMessages((m) => [...m, { role: 'assistant', content }]);
              }}
            />
          )}
        </div>

        {live ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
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
                    void send();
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
            {!showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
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
