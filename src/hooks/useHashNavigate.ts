import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * Navigates to an in-page section that only exists on the home route.
 *
 * On the home page this smooth-scrolls straight to the target. Anywhere else a
 * bare `#hero` would do nothing, so we route to `/#hero` instead and let
 * HomePage scroll to it once the sections have mounted.
 */
export function useHashNavigate() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useCallback(
    (hash: string) => {
      if (pathname !== '/') {
        navigate(`/${hash}`);
        return;
      }
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    },
    [navigate, pathname]
  );
}
