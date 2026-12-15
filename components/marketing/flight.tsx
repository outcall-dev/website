'use client';

import { useEffect, useRef } from 'react';
import { bindFlight, restingRibbon } from './flight-path';

export function Flight() {
  const plane = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);

  useEffect(() => bindFlight(plane.current!, trail.current!, window), []);

  return (
    <div className="flight" aria-hidden="true">
      <svg className="wake" viewBox="-500 0 1000 1000" fill="none">
        <defs>
          <radialGradient id="flight-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="465">
            <stop stopColor="#d50020" />
            <stop offset=".38" stopColor="#ff3655" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path ref={trail} d={restingRibbon} fill="url(#flight-fade)" />
      </svg>
      <div className="plane" ref={plane} />
    </div>
  );
}
