'use client';

import dynamic from 'next/dynamic';

const CanvasArea = dynamic(() => import('./CanvasArea').then((mod) => mod.CanvasArea), {
  ssr: false,
});

export function CanvasAreaLoader() {
  return <CanvasArea />;
}
