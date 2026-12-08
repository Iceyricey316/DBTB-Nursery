import { useCallback, useEffect, useState } from 'react';
import { fetchLiveFields, type LivePlant } from '~/lib/plants';

export type LiveState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; bySlug: ReadonlyMap<string, LivePlant> };

/**
 * Live price and stock from plant_catalog, fetched in the browser.
 * One slug for a plant page, or none for the whole catalog (~168 small rows).
 * Errors and timeouts (8 s) land in 'error' so pages can show "Ask us for pricing".
 */
export function useLivePlants(slug?: string): { state: LiveState; retry: () => void } {
  const [state, setState] = useState<LiveState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchLiveFields(slug, controller.signal)
      .then((rows) => setState({ status: 'ready', bySlug: new Map(rows.map((r) => [r.slug, r])) }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
