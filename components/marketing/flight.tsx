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
          <radialGradient id="flight-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="380">
            <stop stopColor="#d50020" />
            <stop offset=".38" stopColor="#ff3655" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path ref={trail} fill="url(#flight-fade)" />
      </svg>
      <div className="plane" ref={plane} />
    </div>
  );
}
