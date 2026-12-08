import { Mail, Phone } from 'lucide-react';
import { business } from '~/config/business';
import { btnSecondary } from './ui';

/** Tap-to-call and email buttons, used by the pricing fallback and Contact. */
export function ContactButtons({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <a href={`tel:${business.phone.e164}`} className={btnSecondary}>
        <Phone aria-hidden="true" className="size-4" />
        Call {business.phone.display}
      </a>
      <a href={`mailto:${business.email}`} className={btnSecondary}>
        <Mail aria-hidden="true" className="size-4" />
        Email us
      </a>
    </div>
  );
}
