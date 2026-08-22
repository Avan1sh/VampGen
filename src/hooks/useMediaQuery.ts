import { useCallback, useSyncExternalStore } from 'react';

/**
 * Subscribe to a CSS media query from React.
 *
 * Used where a breakpoint changes *behaviour* rather than styling — e.g. the
 * lookbook swaps its scroll-hijacked desktop track for a native touch carousel
 * on phones. Prefer Tailwind classes for anything purely visual.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false // assume small screen during SSR/prerender
  );
}

/** Tailwind's `lg` breakpoint — the point the desktop layouts kick in. */
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
