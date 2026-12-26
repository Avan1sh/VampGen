import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import bodyLayer from '@/assets/mascot/body.webp';
import headLayer from '@/assets/mascot/head.webp';
import './Mascot.css';

/** How far, in drawing units, the head may lean towards the pointer. */
const LOOK_RANGE = 14;

/**
 * Stitch, the scowling vampire who runs the support desk. The artwork is split
 * into a head and a body layer, which overlap under the chin so the head can
 * move without a gap. The eyelids are drawn on top for blinking. The animations
 * live in Mascot.css.
 *
 * `crop="head"` shows only the head, for peeking over the chat window.
 */
export default function Mascot({
  mood = 'idle',
  crop = 'full',
  className,
}: {
  mood?: 'idle' | 'thinking';
  crop?: 'full' | 'head';
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const reducedMotion = useReducedMotion();

  // The head leans towards the pointer. Written straight to CSS variables, at most
  // once a frame, so moving the mouse never re-renders React.
  useEffect(() => {
    if (reducedMotion) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame || e.pointerType === 'touch') return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const svg = ref.current;
        if (!svg) return;
        const box = svg.getBoundingClientRect();
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 3);
        const reach = Math.max(Math.hypot(dx, dy), 120);
        svg.style.setProperty('--look-x', `${((dx / reach) * LOOK_RANGE).toFixed(2)}px`);
        svg.style.setProperty('--look-y', `${((dy / reach) * LOOK_RANGE).toFixed(2)}px`);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  const full = crop === 'full';

  return (
    <svg
      ref={ref}
      viewBox={full ? '222 44 556 910' : '222 44 556 470'}
      className={`mascot ${className ?? ''}`}
      data-mood={mood}
      aria-hidden="true"
      focusable="false"
    >
      {full && <image href={bodyLayer} x="222" y="44" width="556" height="910" className="mascot-body" />}
      <g className="mascot-look">
        <g className="mascot-head">
          <image href={headLayer} x="222" y="44" width="556" height="470" />
          <g className="mascot-lids" strokeLinecap="round">
            <path
              d="M362 300 C378 288 420 290 452 306 C484 322 504 344 505 356 C502 382 476 395 440 393 C400 390 364 352 362 300 Z M702 312 C690 304 656 306 628 322 C602 336 586 352 586 364 C590 388 614 401 642 400 C676 396 702 360 702 312 Z"
              fill="#c7a39c"
            />
            <path
              d="M366 330 C386 378 462 408 502 366 M699 334 C684 388 620 412 589 372"
              fill="none"
              stroke="#1a1416"
              strokeWidth="9"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
