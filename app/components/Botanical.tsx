// Line-drawn botanical artwork in the approved palette, used for the
// text-only hero, plant photo placeholders and section dividers.

/** A sage sprig: one stem with paired leaves. Decorative (aria-hidden). */
export function BotanicalSprig({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 160" fill="none" aria-hidden="true" focusable="false" className={className}>
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M60 156 C 60 120, 58 80, 62 8" />
        <path d="M60 128 C 44 124, 30 112, 24 96 C 40 98, 54 108, 60 128 Z" />
        <path d="M60 116 C 76 112, 90 100, 96 84 C 80 86, 66 96, 60 116 Z" />
        <path d="M60 92 C 46 88, 34 76, 30 62 C 44 64, 56 74, 60 92 Z" />
        <path d="M61 80 C 75 76, 87 64, 91 50 C 77 52, 65 62, 61 80 Z" />
        <path d="M61 58 C 50 54, 42 44, 40 32 C 51 35, 59 44, 61 58 Z" />
        <path d="M61 48 C 72 44, 80 34, 82 22 C 71 25, 63 34, 61 48 Z" />
        <path d="M61 30 C 56 24, 56 16, 62 8 C 67 16, 66 24, 61 30 Z" />
        <path d="M42 113 L 52 120 M78 100 L 68 108 M45 76 L 54 84 M76 64 L 67 72" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Soft wave between sections. `fill` is a palette class like "fill-cream-deep". */
export function OrganicDivider({ fill = 'fill-cream-deep', flip = false }: { fill?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`block h-6 w-full sm:h-10 ${fill} ${flip ? 'rotate-180' : ''}`}
    >
      <path d="M0 48 L0 24 C 240 0, 480 0, 720 20 C 960 40, 1200 44, 1440 18 L1440 48 Z" />
    </svg>
  );
}
