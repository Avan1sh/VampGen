import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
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

  const openChat = () => {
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
        <div className="support-launcher pointer-events-none fixed bottom-3 right-3 z-40 flex flex-col items-end sm:bottom-5 sm:right-6">
          {cloudVisible && (
            <div className="support-cloud group relative -mb-1 mr-6 sm:mr-10">
              <button
                type="button"
                onClick={openChat}
                className="pointer-events-auto relative block h-[70px] w-[148px] rounded-[40px] outline-none focus-visible:ring-2 focus-visible:ring-ember sm:h-[80px] sm:w-[168px]"
              >
                <svg viewBox="0 0 168 80" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  <path
                    d="M34 62 C14 64 4 52 10 39 C4 25 18 14 32 18 C40 4 62 2 72 12 C84 0 108 1 116 13 C134 6 152 15 150 29 C166 35 164 55 146 58 C138 70 118 70 108 63 C96 73 74 73 64 64 C54 71 40 70 34 62 Z"
                    fill="#FAFAFA"
                    stroke="#0d0a0c"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <circle cx="126" cy="73" r="5" fill="#FAFAFA" stroke="#0d0a0c" strokeWidth="2" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center pb-1.5 font-inter text-[15px] font-bold text-crimson-abyss sm:text-base">
                  Need help?
                </span>
              </button>
              <button
                type="button"
                onClick={dismissCloud}
                aria-label="Hide this message"
                className="pointer-events-auto absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-ash text-mist transition-opacity hover:text-ghost focus-visible:opacity-100 can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:focus-visible:opacity-100"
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
            className="mascot-trigger pointer-events-auto w-[92px] rounded-full outline-none transition-transform duration-300 ease-gothic hover:scale-105 focus-visible:ring-2 focus-visible:ring-ember active:scale-95 sm:w-[136px]"
          >
            <Mascot className="block h-auto w-full" />
          </button>
        </div>
      )}
    </>
  );
}
