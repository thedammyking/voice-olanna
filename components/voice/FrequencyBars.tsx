'use client';

import { type RefObject, useEffect, useRef } from 'react';

type Props = {
  analyserRef: RefObject<AnalyserNode | null>;
  active: boolean;
  barCount?: number;
  color?: string;
  className?: string;
};

const MIN_BAR_PX = 4;
const MAX_BAR_PX = 22;

/**
 * Picks the FFT-bin range each bar should average over.
 *
 * TODO (decision point): the function below uses a LINEAR mapping —
 * each bar gets an equal slice of the frequency buffer. This makes
 * the high-pitched bars (right side) look very active during sibilance
 * but gives the bass (left side) very little room.
 *
 * Two alternatives worth considering:
 *
 *   1. Logarithmic mapping — wider slices on the right, narrower on
 *      the left. Matches human pitch perception better; bass sounds
 *      will visibly drive the left bars instead of being squashed.
 *   2. Skewed mapping — favor the lower 2/3 of the buffer (most
 *      speech energy lives below ~4 kHz). Cleaner-looking response
 *      for voice, less "noise" from high-end bins.
 *
 * Replace the body of this function with the strategy you want.
 */
function binRange(bar: number, totalBars: number, bufferLength: number): [number, number] {
  const slice = bufferLength / totalBars;
  const start = Math.floor(bar * slice);
  const end = Math.floor((bar + 1) * slice);
  return [start, Math.max(end, start + 1)];
}

export function FrequencyBars({
  analyserRef,
  active,
  barCount = 7,
  color = 'var(--red)',
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;

    let raf = 0;
    const buf = new Uint8Array(analyserRef.current?.frequencyBinCount ?? 64);

    const tick = () => {
      const analyser = analyserRef.current;
      const container = containerRef.current;
      if (analyser && container) {
        // Resize the buffer once if the analyser shows up later with a different bin count.
        const view =
          buf.length === analyser.frequencyBinCount
            ? buf
            : new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(view);

        const bars = container.children;
        const total = bars.length;
        for (let i = 0; i < total; i++) {
          const [start, end] = binRange(i, total, view.length);
          let sum = 0;
          for (let j = start; j < end; j++) sum += view[j] ?? 0;
          const avg = sum / (end - start) / 255;
          const h = MIN_BAR_PX + avg * (MAX_BAR_PX - MIN_BAR_PX);
          (bars[i] as HTMLElement).style.height = `${h}px`;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, analyserRef]);

  return (
    <div
      ref={containerRef}
      className={`flex items-end gap-[3px] h-[${MAX_BAR_PX}px] z-[1] ${className ?? ''}`}
      style={{ height: `${MAX_BAR_PX}px` }}
    >
      {Array.from({ length: barCount }, (_, i) => (
        <div
          key={i}
          className="w-[3px] rounded-sm"
          style={{ height: `${MIN_BAR_PX}px`, backgroundColor: color }}
        />
      ))}
    </div>
  );
}
