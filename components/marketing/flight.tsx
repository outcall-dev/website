'use client';

import { useEffect, useRef } from 'react';
import { bindFlight } from './flight-path';

export function Flight() {
  const plane = useRef<HTMLDivElement>(null);

  useEffect(() => bindFlight(plane.current!, window), []);

  return (
    <div className="flight" aria-hidden="true">
      <div className="plane" ref={plane} />
    </div>
  );
}
