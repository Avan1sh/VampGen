import manifest from '@/lib/image-manifest.json';

interface Variant {
  w: number;
  src: string;
}
interface ManifestEntry {
  width: number;
  height: number;
  widths: number[];
  formats: Record<string, Variant[]>;
  lqip: string;
}

const IMAGES = manifest as Record<string, ManifestEntry>;

const srcSet = (variants: Variant[] | undefined) =>
  variants?.map((v) => `${v.src} ${v.w}w`).join(', ');

export interface ResponsiveImageProps {
  /** Original path, e.g. `/images/hero-bg.jpg` — the key into the manifest. */
  src: string;
  alt: string;
  className?: string;
  /** Slot width hint for the browser's variant picker. */
  sizes?: string;
  /** Set eager + high priority for the LCP image; everything else stays lazy. */
  priority?: boolean;
}

/**
 * Serves AVIF/WebP at the right width for the viewport, falling back to the
 * original JPEG, and paints a tiny inlined blur while the full image downloads.
 *
 * Unknown sources (e.g. remote URLs) degrade to a plain <img>, so callers never
 * need to know whether a given asset has been through the optimiser.
 */
export default function ResponsiveImage({
  src,
  alt,
  className = '',
  sizes = '100vw',
  priority = false,
}: ResponsiveImageProps) {
  const entry = IMAGES[src];

  const loading = priority ? 'eager' : 'lazy';
  const fetchPriority = priority ? 'high' : 'auto';

  if (!entry) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
      />
    );
  }

  return (
    // `display: contents` keeps <picture> out of layout entirely, so the <img>
    // still positions exactly as it would on its own.
    <picture style={{ display: 'contents' }}>
      <source type="image/avif" srcSet={srcSet(entry.formats.avif)} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(entry.formats.webp)} sizes={sizes} />
      <img
        src={src}
        alt={alt}
        width={entry.width}
        height={entry.height}
        className={className}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        // The blur sits behind the image itself: it paints immediately and is
        // covered the moment the real pixels arrive — no JS, no layout shift.
        style={{
          backgroundImage: `url("${entry.lqip}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </picture>
  );
}
