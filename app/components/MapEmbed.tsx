import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { fullAddress, mapEmbedUrl } from '~/config/business';

/**
 * Google Map that loads only when tapped: keeps the page fast and doesn't
 * load Google's scripts or cookies until the visitor asks for the map.
 */
export function MapEmbed() {
  const [show, setShow] = useState(false);
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border bg-cream-deep sm:aspect-[16/10]">
      {show ? (
        <iframe
          src={mapEmbedUrl}
          title={`Map of ${fullAddress}`}
          className="absolute inset-0 h-full w-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <MapPin aria-hidden="true" className="size-10 text-sage-deep" />
          <p className="font-medium">{fullAddress}</p>
          <button type="button" onClick={() => setShow(true)} className="btn-primary cursor-pointer">
            Show map
          </button>
          <p className="text-sm text-soil-muted">Loads Google Maps</p>
        </div>
      )}
    </div>
  );
}
