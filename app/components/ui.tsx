// Small shared pieces so pages stay consistent with the approved palette.
import { Link } from 'react-router';

/** Underlined text link: sage-deep on cream 6.40:1, on cream-deep 5.61:1. */
export const linkClass = 'text-sage-deep underline underline-offset-4 hover:text-sage-darker';

/** Secondary button: sage-deep text and border on the page background. */
export const btnSecondary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-sage-deep px-5 font-semibold text-sage-deep hover:bg-cream-deep hover:text-sage-darker';

/** Rounded "organic" card surface. */
export const cardClass = 'rounded-3xl border bg-white';

export function SectionHeading({ id, children, kicker }: { id: string; children: React.ReactNode; kicker?: string }) {
  return (
    <div className="mb-6">
      {kicker && <p className="mb-1 text-sm font-semibold tracking-wide text-soil-muted uppercase">{kicker}</p>}
      <h2 id={id} className="font-serif text-2xl font-semibold text-balance sm:text-3xl">
        {children}
      </h2>
    </div>
  );
}

export function TextLink({ to, children, className = '' }: { to: string; children: React.ReactNode; className?: string }) {
  return (
    <Link to={to} className={`${linkClass} ${className}`}>
      {children}
    </Link>
  );
}

/** Space-reserving loading block; pulses only when motion is allowed. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-md bg-cream-deep motion-safe:animate-pulse ${className}`} />;
}

/** Standard page width and gutters (16px on phones). */
export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}
