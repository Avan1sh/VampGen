import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import './Mascot.css';

const INK = '#0d0a0c';
const SKIN = '#6fa556';
const SKIN_SHADE = '#4f8340';
const HAIR = '#37303f';
const COAT = '#6d3a22';
const COAT_SHADE = '#4e2816';

/** How far, in SVG units, the eyes may travel towards the pointer. */
const LOOK_RANGE = 5;

/**
 * Stitch, the support mascot. Drawn inline rather than shipped as an image so
 * each part can move on its own; the animations live in Mascot.css.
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

  // The eyes follow the pointer. Written straight to CSS variables, at most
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
      viewBox={full ? '-14 0 288 304' : '22 10 216 196'}
      className={`mascot ${className ?? ''}`}
      data-mood={mood}
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke={INK}
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {full && (
        <>
          {/* A blood moon, so the dark hair and boots read on a black page. */}
          <circle cx="130" cy="146" r="140" fill="#DC2626" opacity="0.16" stroke="none" />
          <circle cx="130" cy="146" r="128" fill="#b91c1c" stroke="none" />
          <g fill="#991b1b" stroke="none">
            <circle cx="22" cy="118" r="10" />
            <circle cx="60" cy="246" r="8" />
            <circle cx="226" cy="94" r="8" />
            <circle cx="56" cy="58" r="8" />
          </g>
          <ellipse cx="130" cy="292" rx="66" ry="8" fill="#000" opacity="0.55" stroke="none" />
        </>
      )}

      <g className="mascot-body">
        {full && (
          <>
            {/* Legs and boots */}
            <path d="M96 236 L94 278 H126 L130 252 L134 278 H166 L164 236 Z" fill="#2b2833" />
            <path d="M88 291 C84 276 96 270 110 271 C122 272 127 278 127 291 Z" fill="#17141b" />
            <path d="M172 291 C176 276 164 270 150 271 C138 272 133 278 133 291 Z" fill="#17141b" />

            {/* Waving arm, behind the coat */}
            <g className="mascot-wave">
              <g transform="translate(9 0)">
              <path d="M170 200 C186 200 198 190 207 178 L226 193 C214 214 196 230 172 232 Z" fill={COAT} />
              <path d="M205 176 L212 186 L217 183 L220 193 L228 194" />
              <path
                d="M209 175 C203 164 206 152 213 154 C214 143 222 141 225 149 C230 142 238 146 236 155 C243 154 246 162 241 170 C237 182 230 190 224 189 Z"
                fill={SKIN}
              />
              <path d="M225 151 L223 162 M235 157 L230 166" strokeWidth="4" />
              </g>
            </g>

            {/* Shirt and ragged coat */}
            <path d="M104 188 H156 V246 H104 Z" fill="#23202a" />
            <path d="M106 188 C90 190 80 200 80 216 L76 250 L86 244 L92 256 L101 246 L110 254 L116 214 Z" fill={COAT} />
            <path d="M154 188 C170 190 180 200 180 216 L184 250 L174 244 L168 256 L159 246 L150 254 L144 214 Z" fill={COAT} />
            <path d="M106 190 L100 208 L109 211 L104 218 L115 228" strokeWidth="4" fill={COAT_SHADE} />
            <path d="M154 190 L160 208 L151 211 L156 218 L145 228" strokeWidth="4" fill={COAT_SHADE} />
            {/* Coat patch */}
            <path d="M160 226 L173 224 L175 237 L162 239 Z" fill="#991b1b" strokeWidth="3" />

            {/* Arm holding a sweet */}
            <g className="mascot-candy-arm">
              <g transform="translate(-12 10)">
              <g transform="rotate(-24 40 206)">
                <path d="M34 190 L24 172 L38 177 L46 169 L48 189 Z" fill="#fb923c" strokeWidth="5" />
                <path d="M34 226 L26 243 L39 239 L49 246 L48 226 Z" fill="#fb923c" strokeWidth="5" />
                <rect x="26" y="187" width="29" height="41" rx="13" fill="#f97316" strokeWidth="5" />
                <path d="M31 214 L50 201" stroke="#fed7aa" strokeWidth="5" />
              </g>
              <path d="M92 196 C78 198 68 204 58 208 L62 236 C78 238 90 232 98 222 Z" fill={COAT} />
              <path d="M60 206 L55 214 L62 219 L56 227 L62 236" />
              <path
                d="M58 210 C48 202 36 204 33 211 C27 214 28 221 33 223 C31 230 37 235 43 233 C50 238 59 234 60 228 Z"
                fill={SKIN}
              />
              <path d="M34 212 L45 214 M34 223 L45 223" strokeWidth="4" />
              </g>
            </g>
          </>
        )}

        <g className="mascot-head">
          {/* Neck bolts */}
          <g fill="#8b8b95">
            <path d="M70 170 H52 V184 H74 Z" />
            <rect x="42" y="165" width="12" height="24" rx="4" />
            <path d="M190 170 H208 V184 H186 Z" />
            <rect x="206" y="165" width="12" height="24" rx="4" />
          </g>
          <g className="mascot-spark" stroke="#fde047" strokeWidth="4">
            <path d="M30 160 L22 164 L27 169 L17 174 M30 190 L23 195" />
            <path d="M230 160 L238 164 L233 169 L243 174 M230 190 L237 195" />
          </g>

          {/* Ears */}
          <path d="M58 116 C40 108 28 122 34 138 C38 150 50 154 62 148 Z" fill={SKIN} />
          <path d="M202 116 C220 108 232 122 226 138 C222 150 210 154 198 148 Z" fill={SKIN} />
          <path d="M43 126 C48 126 51 131 49 137 M217 126 C212 126 209 131 211 137" strokeWidth="4" />

          {/* Face */}
          <path
            d="M56 84 C56 52 84 40 130 40 C176 40 204 52 204 84 L205 138 C205 176 178 194 130 194 C82 194 55 176 55 138 Z"
            fill={SKIN}
          />
          <path
            d="M58 140 C62 174 90 187 130 187 C170 187 198 174 202 140 C202 178 176 191 130 191 C84 191 58 178 58 140 Z"
            fill={SKIN_SHADE}
            stroke="none"
          />

          {/* Scar across the brow */}
          <path d="M60 100 C96 107 164 107 200 100" strokeWidth="4" />
          <path d="M82 97 V110 M106 99 V112 M130 100 V113 M154 99 V112 M178 97 V110" strokeWidth="4" />

          {/* Hair */}
          <path
            className="mascot-tuft"
            d="M134 34 C132 22 138 14 146 10 C146 16 148 19 151 21 C156 15 163 14 170 15 C164 20 163 28 160 36 Z"
            fill={HAIR}
          />
          <path
            d="M52 104 C40 62 62 28 130 28 C198 28 220 62 208 104 L198 84 L188 96 L174 80 L160 97 L146 81 L130 94 L114 81 L100 97 L86 80 L72 96 L62 84 Z"
            fill={HAIR}
          />
          <path d="M78 52 C88 44 100 41 112 40" stroke="#6f667c" strokeWidth="6" />

          {/* Eyes */}
          <g className="mascot-eyes" stroke="none">
            <ellipse cx="98" cy="136" rx="13" ry="16" fill={INK} />
            <ellipse cx="162" cy="136" rx="13" ry="16" fill={INK} />
            <g fill="#fff">
              <circle cx="103" cy="130" r="5" />
              <circle cx="167" cy="130" r="5" />
              <circle cx="93" cy="143" r="2.5" />
              <circle cx="157" cy="143" r="2.5" />
            </g>
          </g>
          <g className="mascot-lids" fill={SKIN} stroke="none">
            <rect x="78" y="113" width="40" height="44" rx="14" />
            <rect x="142" y="113" width="40" height="44" rx="14" />
            <path d="M84 138 C91 145 105 145 112 138 M148 138 C155 145 169 145 176 138" fill="none" stroke={INK} strokeWidth="5" />
          </g>

          {/* Cheeks, nose and stitched smile */}
          <g fill="#ef6f86" stroke="none" opacity="0.6">
            <ellipse cx="78" cy="158" rx="10" ry="6" />
            <ellipse cx="182" cy="158" rx="10" ry="6" />
          </g>
          <path d="M127 146 C130 150 135 149 136 145" strokeWidth="4" />
          <path d="M102 163 C114 178 146 178 158 163" strokeWidth="5" />
          <path d="M112 164 L108 175 M124 169 L122 181 M137 169 L139 181 M148 164 L152 175" strokeWidth="4" />
        </g>
      </g>
    </svg>
  );
}
