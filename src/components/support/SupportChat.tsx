import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { support } from '@/lib/support';
import Mascot from './Mascot';
import ChatPanel from './ChatPanel';

const DISMISSED_KEY = 'vampgen_help_cloud_dismissed';
/** On phones the cloud covers page content, so it bows out after a while. */
const PHONE_CLOUD_MS = 10_000;

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false; // storage blocked: just show the cloud
  }
}

/** The mascot in the corner of every page, its "Need help?" cloud, and the chat it opens. */
export default function SupportChat() {
  const [open, setOpen] = useState(false);
  // Stays mounted once opened, so closing the window keeps the conversation.
  const [everOpened, setEverOpened] = useState(false);
  const [cloudVisible, setCloudVisible] = useState(() => !wasDismissed());
  const isPhone = useMediaQuery('(max-width: 639px)');
  const mascotRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  const dismissCloud = useCallback(() => {
    setCloudVisible(false);
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Not remembered; it will return on the next page load.
    }
  }, []);

  // Waking takes about a minute, so start when the visitor arrives.
  useEffect(() => support.wake(), []);

  const openChat = () => {
    support.wake(); // it may have gone back to sleep since the page loaded
    setEverOpened(true);
    setOpen(true);
  };

  const closeChat = useCallback(() => {
    restoreFocus.current = true;
    setOpen(false);
  }, []);

  // The launcher is unmounted while the chat is open, so focus can only go
  // back to it after it has rendered again.
  useEffect(() => {
    if (open || !restoreFocus.current) return;
    restoreFocus.current = false;
    mascotRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!isPhone || open || !cloudVisible) return;
    const timer = setTimeout(() => setCloudVisible(false), PHONE_CLOUD_MS);
    return () => clearTimeout(timer);
  }, [isPhone, open, cloudVisible]);

  return (
    <>
      {everOpened && <ChatPanel open={open} onClose={closeChat} />}

      {!open && (
        // Clicks pass through the empty space around the mascot and cloud.
        <div className="pointer-events-none fixed bottom-3 right-3 z-40 flex flex-col items-end sm:bottom-5 sm:right-6">
          {cloudVisible && (
            <div className="group relative mr-0 sm:mr-2">
              <button
                type="button"
                onClick={openChat}
                className="pointer-events-auto relative block h-[57px] w-[117px] outline-none sm:h-[62px] sm:w-[128px]"
              >
                {/* Billows that meet in sharp points, over a fine inner line. */}
                <svg viewBox="0 0 230 112" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  <path
                    d="M36 78 C16 82 2 66 10 50 C14 40 24 36 34 39 C34 22 54 12 70 22 C78 6 106 4 116 18 C130 6 154 10 160 24 C178 16 198 26 196 42 C214 42 226 56 218 70 C212 80 200 82 190 78 C184 88 172 90 164 85 L176 108 L146 88 C134 96 120 94 112 86 C100 96 80 94 74 84 C62 92 44 90 36 78 Z"
                    className="fill-crypt stroke-blood transition-colors duration-300 group-hover:fill-crimson-abyss"
                    strokeWidth="2.5"
                    strokeLinejoin="miter"
                  />
                  <path
                    d="M42 72 C26 75 13 65 18 53 C22 44 30 43 40 47 C39 29 58 22 72 31 C81 15 104 14 115 28 C129 15 149 19 155 33 C172 26 189 33 188 49"
                    className="fill-none stroke-dark-blood"
                    strokeWidth="1.25"
                  />
                </svg>
                <span className="absolute inset-x-0 top-0 flex h-[96%] items-center justify-center font-cinzel text-[11px] tracking-wide text-ghost sm:text-xs">
                  Need help?
                </span>
              </button>
              <button
                type="button"
                onClick={dismissCloud}
                aria-label="Hide this message"
                className="pointer-events-auto absolute -left-2 -top-1 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-ash text-mist transition-opacity hover:text-ghost focus-visible:opacity-100 can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:focus-visible:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            ref={mascotRef}
            type="button"
            onClick={openChat}
            aria-label="Open support chat"
            aria-haspopup="dialog"
            className="pointer-events-auto w-[44px] rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ember sm:w-[54px]"
          >
            <Mascot className="block h-auto w-full" />
          </button>
        </div>
      )}
    </>
  );
}
