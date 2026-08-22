import { Star } from 'lucide-react';

const SIZES = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-6 h-6' } as const;

/**
 * Read-only star display. Supports fractional averages (e.g. 4.3) by clipping
 * a filled layer over the outline layer.
 */
export function StarRating({
  value,
  size = 'md',
  className = '',
}: {
  value: number;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const cls = SIZES[size];

  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {/* outline layer */}
      <span className="flex text-white/25">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} className={cls} strokeWidth={1.5} />
        ))}
      </span>
      {/* filled layer, clipped to the rating */}
      <span
        className="absolute inset-0 flex overflow-hidden text-blood"
        style={{ width: `${pct}%` }}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} className={`${cls} fill-blood shrink-0`} strokeWidth={1.5} />
        ))}
      </span>
    </span>
  );
}

/** Interactive 1–5 star picker for the review form. */
export function StarInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className="p-1 disabled:opacity-50 transition-transform hover:scale-110"
        >
          <Star
            className={`w-7 h-7 transition-colors ${
              n <= value ? 'fill-blood text-blood' : 'text-white/25 hover:text-white/50'
            }`}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}
