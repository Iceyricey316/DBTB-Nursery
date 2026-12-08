import { useEffect, useState } from 'react';

/**
 * false during pre-render and the first browser render, true after.
 * Anything that depends on the clock, the URL query or live data waits for
 * this, so the browser's first render matches the pre-rendered HTML.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
