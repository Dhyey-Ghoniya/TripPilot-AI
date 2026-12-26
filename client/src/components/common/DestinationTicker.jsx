import React from 'react';
import { MapPin } from 'lucide-react';

const PLACES = [
  'Ziro Valley',
  'Gokarna Coast',
  'Hampi',
  'Mawlynnong',
  'Havelock Island',
  'Munnar',
  'Spiti Valley',
  'Tirthan Valley',
  'Alleppey',
  'Udaipur',
  'Chopta',
  'Binsar',
  'Jibhi',
  'Tawang',
  'Majuli',
];

/**
 * Slow, continuous strip of Indian destinations. Pauses on hover.
 */
const DestinationTicker = () => (
  <div
    className="relative overflow-hidden border-y border-[#DED3C2] dark:border-[#3A362F] bg-[#24231F] py-4 select-none"
    aria-hidden="true"
  >
    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#24231F] to-transparent" />
    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#24231F] to-transparent" />
    <div className="flex w-max animate-marquee">
      {[0, 1].map((copy) => (
        <div key={copy} className="flex items-center">
          {PLACES.map((place) => (
            <span key={`${copy}-${place}`} className="flex items-center gap-2.5 px-6 text-sm font-medium text-stone-200">
              <MapPin className="h-3.5 w-3.5 text-[#E8A87C]" />
              {place}
              <span className="ml-5 h-1 w-1 rounded-full bg-[#E8A87C]/50" />
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

export default DestinationTicker;
