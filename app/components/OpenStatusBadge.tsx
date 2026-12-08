import { Clock } from 'lucide-react';
import { useNow } from '~/hooks/useNow';
import { describeOpenStatus, getOpenStatus } from '~/lib/hours';
import { useSiteStatus } from './SiteStatus';

/**
 * "Open now · until 4 PM" / "Opens Saturday at 10 AM" / "Closed today".
 * Computed in the browser in Pacific time (the pre-rendered HTML can't know
 * the time), with its space reserved so nothing moves when it appears.
 */
export function OpenStatusBadge({ className = '' }: { className?: string }) {
  const now = useNow();
  const { closures } = useSiteStatus();
  const base = `inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${className}`;

  if (!now) {
    return <span aria-hidden="true" className={`${base} w-56 bg-cream-deep motion-safe:animate-pulse`} />;
  }

  const { label, detail, open } = describeOpenStatus(getOpenStatus(now, closures));
  return (
    <p role="status" className={`${base} ${open ? 'bg-sage-deep text-cream' : 'border border-border-strong bg-white text-soil'}`}>
      <Clock aria-hidden="true" className="size-4 shrink-0" />
      <span>
        {label}
        {detail && <span className="font-normal"> · {detail}</span>}
      </span>
    </p>
  );
}
