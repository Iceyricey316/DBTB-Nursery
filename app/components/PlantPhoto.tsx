import type { StaticPlant } from '~/lib/plants';
import { letterOf } from '~/lib/catalog';
import { BotanicalSprig } from './Botanical';

type Props = {
  plant: Pick<StaticPlant, 'common_name' | 'photo_path' | 'photo_alt'>;
  /** "card" for grids (lazy), "hero" for the plant page (loaded first). */
  variant?: 'card' | 'hero';
  className?: string;
};

/**
 * The plant's photo, or a designed placeholder until there is one.
 * Photos are uploaded in Phase 3; until the storage bucket exists only full
 * URLs or paths under public/ are shown. Space is always reserved (4:3).
 */
export function PlantPhoto({ plant, variant = 'card', className = '' }: Props) {
  const src = plant.photo_path && /^(https:\/\/|\/)/.test(plant.photo_path) ? plant.photo_path : null;
  const frame = `relative aspect-[4/3] w-full overflow-hidden ${className}`;

  if (src) {
    return (
      <div className={frame}>
        <img
          src={src}
          alt={plant.photo_alt ?? ''}
          loading={variant === 'hero' ? 'eager' : 'lazy'}
          fetchPriority={variant === 'hero' ? 'high' : undefined}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    );
  }

  // Decorative: the plant's name is always in the text next to it.
  return (
    <div className={`${frame} bg-cream-deep`} aria-hidden="true">
      <BotanicalSprig className="absolute -right-4 -bottom-6 h-[115%] text-sage" />
      <span className="absolute top-3 left-4 font-serif text-4xl font-semibold text-sage-deep sm:text-5xl">
        {letterOf(plant.common_name)}
      </span>
    </div>
  );
}
