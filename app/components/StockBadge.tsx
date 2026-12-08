import { PackageX, Sprout } from 'lucide-react';
import type { StockNote } from '~/lib/plants';

/**
 * Only "Out of stock" and "Only N left" for now: the seeded in_stock values
 * aren't confirmed by the owner, so there's no positive "In stock" badge (D7).
 * Always icon + text, never color alone.
 */
export function StockBadge({ note, size = 'sm' }: { note: StockNote; size?: 'sm' | 'md' }) {
  if (!note) return null;
  const text = size === 'md' ? 'text-base' : 'text-sm';
  if (note.kind === 'out') {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full bg-cream-deep px-3 py-0.5 font-semibold text-soil ${text}`}>
        <PackageX aria-hidden="true" className="size-4" />
        Out of stock
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold text-sage-deep ${text}`}>
      <Sprout aria-hidden="true" className="size-4" />
      Only {note.count} left
    </span>
  );
}
