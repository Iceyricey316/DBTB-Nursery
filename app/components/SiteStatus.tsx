import { createContext, useContext, useEffect, useState } from 'react';
import { fetchSiteStatus, type SiteStatus } from '~/lib/site';

const empty: SiteStatus = { announcements: [], closures: [] };
const SiteStatusContext = createContext<SiteStatus>(empty);

/**
 * Starts from the announcements and closures built into the page, then
 * refreshes them once in the browser. If the refresh fails, the built-in copy
 * stays (it's at most one rebuild old).
 */
export function SiteStatusProvider({ initial, children }: { initial: SiteStatus | undefined; children: React.ReactNode }) {
  const [status, setStatus] = useState<SiteStatus>(initial ?? empty);
  useEffect(() => {
    let cancelled = false;
    fetchSiteStatus()
      .then((fresh) => !cancelled && setStatus(fresh))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return <SiteStatusContext.Provider value={status}>{children}</SiteStatusContext.Provider>;
}

export const useSiteStatus = () => useContext(SiteStatusContext);
