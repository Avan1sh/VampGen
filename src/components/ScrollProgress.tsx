import { useEffect } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';

/**
 * Replaces the native scrollbar with a blood-red completion bar pinned to the
 * right edge. The fill deepens from dark blood to full crimson and picks up a
 * glow as the page approaches 100%, so "finished" reads at a glance.
 *
 * Progress is sampled per animation frame rather than from scroll events:
 * Lenis drives scrolling without emitting native `scroll`, so event-based
 * helpers (framer's `useScroll`) never update. Lenis already eases the motion,
 * so reading the live position each frame is both correct and lag-free.
 */
export default function ScrollProgress() {
  const progress = useMotionValue(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const next = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (next !== progress.get()) progress.set(next);
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [progress]);

  // Dark blood → full crimson as the reader nears the end.
  const background = useTransform(progress, [0, 0.5, 1], ['#7F1D1D', '#B91C1C', '#DC2626']);
  // Glow stays subtle until the final stretch, then blooms at completion.
  const boxShadow = useTransform(
    progress,
    [0, 0.8, 1],
    ['0 0 0px rgba(220,38,38,0)', '0 0 8px rgba(220,38,38,0.45)', '0 0 18px rgba(220,38,38,0.9)']
  );

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 right-0 z-[55] h-screen w-[3px] bg-white/[0.06] pointer-events-none"
    >
      <motion.div className="w-full h-full origin-top" style={{ scaleY: progress, background, boxShadow }} />
    </div>
  );
}
