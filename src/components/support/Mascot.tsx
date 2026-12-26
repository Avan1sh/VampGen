import { useEffect, useId, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import './Mascot.css';

/** Thin light edge around the dark shapes, so they stay readable on a black page. */
const RIM = '#6b6078';
const INK = '#120d16';
const BLACK = '#1f1a26';
const RED = '#c81e28';
const DEEP_RED = '#7c0f18';
const SKIN = '#f3e3dc';
const SKIN_SHADE = '#d3b4b2';

/** Both eye openings, shared by the whites and the clip that contains the irises. */
const EYES =
  'M80 137 L139 153 C138 170 125 179 109 177 C92 175 80 160 80 137 Z M220 137 L161 153 C162 170 175 179 191 177 C208 175 220 160 220 137 Z';

/** How far, in SVG units, the eyes may travel towards the pointer. */
const LOOK_RANGE = 5;

/**
 * Stitch, the scowling vampire who runs the support desk. Drawn inline rather than
 * shipped as an image so each part can move on its own; the animations live in
 * Mascot.css.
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

  // Two mascots can be in the document at once, so the clip id must be unique.
  const clipId = useId();
  const full = crop === 'full';

  return (
    <svg
      ref={ref}
      viewBox={full ? '36 12 228 424' : '20 14 260 220'}
      className={`mascot ${className ?? ''}`}
      data-mood={mood}
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <clipPath id={clipId}>
        <path d={EYES} />
      </clipPath>

      {full && (
        <g className="mascot-body">
          {/* Inside of the cape */}
          <path className="mascot-cape" d="M112 250 C92 300 84 360 80 420 H220 C216 360 208 300 188 250 Z" fill="#4a0a12" />

          {/* Boots, trousers, waistcoat */}
          <path d="M112 430 C108 414 122 408 144 412 L146 430 Z M188 430 C192 414 178 408 156 412 L154 430 Z" fill={INK} stroke={RIM} strokeWidth="1.5" />
          <path d="M118 324 H182 L179 416 H156 L150 350 L144 416 H121 Z" fill="#2a2432" />
          <path d="M116 246 H184 L183 328 L166 340 L150 326 L134 340 L117 328 Z" fill={INK} />
          <path d="M150 296 V326" stroke={RIM} strokeWidth="1.5" />
          <circle cx="156" cy="304" r="2.5" fill="#c9c3d2" />
          <circle cx="156" cy="317" r="2.5" fill="#c9c3d2" />

          {/* The two front panels, with a red edge where the lining turns */}
          <g className="mascot-cape">
            <path d="M134 246 C104 246 86 262 78 292 C66 336 56 382 46 420 C58 430 70 422 80 428 C90 433 102 430 112 426 C116 376 124 326 134 290 Z" fill={BLACK} stroke={RIM} strokeWidth="2" />
            <path d="M166 246 C196 246 214 262 222 292 C234 336 244 382 254 420 C242 430 230 422 220 428 C210 433 198 430 188 426 C184 376 176 326 166 290 Z" fill={BLACK} stroke={RIM} strokeWidth="2" />
            <path d="M134 290 C124 326 116 376 112 426 M166 290 C176 326 184 376 188 426" stroke={RED} strokeWidth="4" />
            <path d="M96 268 C84 316 78 366 72 414 M112 292 C102 332 97 374 94 420" stroke="#39313f" strokeWidth="5" />
            <path d="M204 268 C216 316 222 366 228 414 M188 292 C198 332 203 374 206 420" stroke={INK} strokeWidth="5" />
          </g>

          {/* Collar: black outside, red inside */}
          <path d="M150 256 C120 250 78 240 40 196 C64 204 84 204 104 194 H196 C216 204 236 204 260 196 C222 240 180 250 150 256 Z" fill={DEEP_RED} />
          <path d="M150 262 C122 262 76 248 40 196 C66 214 104 218 128 222 Z M150 262 C178 262 224 248 260 196 C234 214 196 218 172 222 Z" fill={RED} stroke={INK} strokeWidth="2.5" />
          <path d="M40 196 C76 248 122 262 150 262 C178 262 224 248 260 196" stroke={RIM} strokeWidth="2" />

          {/* Hands drawing the cape closed */}
          <g fill={SKIN} stroke={INK} strokeWidth="2.5">
            <path d="M112 300 L122 280 L140 290 L130 310 Z" fill={BLACK} />
            <path d="M188 300 L178 280 L160 290 L170 310 Z" fill={BLACK} />
            <path d="M124 284 C124 274 132 268 140 270 C147 272 149 278 147 286 C145 295 137 298 131 295 C126 293 124 290 124 284 Z" />
            <path d="M176 284 C176 274 168 268 160 270 C153 272 151 278 153 286 C155 295 163 298 169 295 C174 293 176 290 176 284 Z" />
            <path d="M136 277 L146 280 M134 284 L146 286 M164 277 L154 280 M166 284 L154 286" strokeWidth="2" />
          </g>

          {/* Bat-winged ruby brooch */}
          <path d="M150 250 C142 240 132 240 124 246 C130 248 132 252 133 258 C138 254 144 256 150 262 C156 256 162 254 167 258 C168 252 170 248 176 246 C168 240 158 240 150 250 Z" fill="#c9c3d2" stroke={INK} strokeWidth="2" />
          <g className="mascot-ruby">
            <ellipse cx="150" cy="254" rx="9" ry="11" fill={RED} stroke={INK} strokeWidth="2.5" />
            <path d="M146 249 C147 247 149 246 151 246" stroke="#ff9a9a" strokeWidth="2.5" />
          </g>
        </g>
      )}

      <g className="mascot-head">
        {/* Pointed ears */}
        <g stroke={INK} strokeWidth="3">
          <path d="M68 128 C56 116 46 108 39 106 C38 130 44 160 72 170 Z" fill={SKIN} />
          <path d="M232 128 C244 116 254 108 261 106 C262 130 256 160 228 170 Z" fill={SKIN_SHADE} />
        </g>
        <path d="M48 122 C50 138 56 150 66 156 M252 122 C250 138 244 150 234 156" stroke="#a8736f" strokeWidth="4" />

        {/* Face, with its shaded side */}
        <path d="M64 110 C64 66 100 48 150 48 C200 48 236 66 236 110 C238 158 222 184 196 206 C178 221 164 228 150 228 C136 228 122 221 104 206 C78 184 62 158 64 110 Z" fill={SKIN} stroke={INK} strokeWidth="3" />
        <path d="M234 108 C237 158 221 183 195 205 C178 219 164 226.5 150 226.5 C140 226.5 131 223 121 217 C156 218 190 196 206 160 C216 138 224 118 230 88 Z" fill={SKIN_SHADE} />

        {/* Shadowed sockets */}
        <path d="M74 134 C86 118 126 126 145 150 C146 174 130 188 108 186 C86 184 70 164 74 134 Z M226 134 C214 118 174 126 155 150 C154 174 170 188 192 186 C214 184 230 164 226 134 Z" fill="#8d5a68" opacity="0.6" />

        {/* Eyes: the irises move inside the clip */}
        <path d={EYES} fill="#fbf6f4" />
        <g clipPath={`url(#${clipId})`}>
          <g className="mascot-eyes">
            <circle cx="114" cy="156" r="19" fill="#5e0810" />
            <circle cx="186" cy="156" r="19" fill="#5e0810" />
            <circle cx="114" cy="156" r="15.5" fill={RED} />
            <circle cx="186" cy="156" r="15.5" fill={RED} />
            <circle cx="114" cy="156" r="8.5" fill={INK} />
            <circle cx="186" cy="156" r="8.5" fill={INK} />
            <circle cx="120" cy="151" r="4" fill="#fff" />
            <circle cx="192" cy="151" r="4" fill="#fff" />
          </g>
          {/* Shadow cast by the lids */}
          <path d="M78 134 L142 151 V158 L78 141 Z M222 134 L158 151 V158 L222 141 Z" fill={INK} opacity="0.35" />
        </g>
        <path d="M76 134 L141 153 M224 134 L159 153" stroke={INK} strokeWidth="6" />
        <path d="M82 152 C88 172 100 178 111 177.5 C124 177 135 170 138 158 M218 152 C212 172 200 178 189 177.5 C176 177 165 170 162 158" stroke={INK} strokeWidth="2.5" />
        <g className="mascot-lids">
          <path d="M77 130 L142 149 C143 172 128 181 109 180 C90 178 76 162 77 130 Z M223 130 L158 149 C157 172 172 181 191 180 C210 178 224 162 223 130 Z" fill="#c39a9d" />
          <path d="M80 152 C94 174 126 178 139 162 M220 152 C206 174 174 178 161 162" stroke={INK} strokeWidth="5" />
        </g>

        {/* Brows, nose, and a scowl with one fang */}
        <g className="mascot-brows" fill={INK}>
          <path d="M144 141 C128 126 106 116 88 118 C80 119 73 124 68 131 C74 112 88 103 104 106 C122 109 138 122 144 141 Z" />
          <path d="M156 141 C172 126 194 116 212 118 C220 119 227 124 232 131 C226 112 212 103 196 106 C178 109 162 122 156 141 Z" />
        </g>
        <path d="M145 182 C146 188 154 188 156 182" stroke="#9b6664" strokeWidth="3.5" />
        <path d="M133 207 C141 199 158 198 168 206" stroke="#5a1420" strokeWidth="4" />
        <path d="M157 202 L160 211 L164 204 Z" fill="#fff" stroke="#5a1420" strokeWidth="1.5" />

        {/* Hair combed back from a widow's peak, silver at the temples */}
        <path d="M70 168 C60 144 54 118 58 92 C64 44 102 20 154 20 C206 20 240 48 243 94 C245 120 240 146 230 168 C228 148 227 128 222 110 C214 88 196 78 178 82 C166 85 157 92 150 104 C143 92 134 85 122 82 C104 78 86 88 78 110 C73 128 72 148 70 168 Z" fill={BLACK} stroke={RIM} strokeWidth="2" />
        <path d="M66 120 C68 98 78 80 96 70 M71 134 C73 114 78 98 88 86 M234 120 C232 98 222 80 204 70 M229 134 C227 114 222 98 212 86" stroke="#a9a2b4" strokeWidth="3.5" />
        <path d="M128 72 C118 58 104 54 92 58 M150 86 C148 60 134 42 112 38 M172 72 C182 58 196 54 208 58 M156 78 C160 58 172 44 190 40" stroke="#4a4157" strokeWidth="4" />
      </g>
    </svg>
  );
}
