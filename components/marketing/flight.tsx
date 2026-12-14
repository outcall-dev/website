'use client';

import { useEffect, useRef } from 'react';
import { bindFlight } from './flight-path';

export function Flight() {
  const plane = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);

  useEffect(() => bindFlight(plane.current!, trail.current!, window), []);

  return (
    <div className="flight" aria-hidden="true">
      <svg className="wake" width="1" height="1" fill="none">
        <defs>
          <radialGradient id="flight-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="205">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path ref={trail} stroke="url(#flight-fade)" strokeDasharray="5 8" strokeLinecap="round" strokeWidth="2" />
      </svg>
      <div className="plane" ref={plane} />
    </div>
  );
}
