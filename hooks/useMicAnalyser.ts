'use client';

import { useEffect, useRef } from 'react';

/**
 * Captures the user's microphone in parallel with the VAD library and exposes
 * an AnalyserNode for visualization. The analyser is a sink — never connected
 * to the AudioContext destination — so the mic doesn't echo to the speakers.
 *
 * The browser shares the underlying audio device across multiple
 * `getUserMedia` calls, so this does not trigger a second permission prompt
 * once VAD has already obtained it.
 */
export function useMicAnalyser(enabled: boolean, muted: boolean) {
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (!enabled || muted) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.7;
        source.connect(analyser);
        analyserRef.current = analyser;
      } catch (e) {
        console.error('Mic analyser error:', e);
      }
    })();

    return () => {
      cancelled = true;
      analyserRef.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [enabled, muted]);

  return analyserRef;
}
