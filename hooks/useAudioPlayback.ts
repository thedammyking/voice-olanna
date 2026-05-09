'use client';

import { useRef, useCallback, useEffect } from 'react';
import { VoiceState } from '@/lib/types';
import { useVoiceStore } from '@/stores/voice-store';

export function useAudioPlayback() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rawQueueRef = useRef<string[]>([]);
  const decodedQueueRef = useRef<AudioBuffer[]>([]);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const isPlayingRef = useRef(false);
  const isPausedRef = useRef(false);
  const isDecodingRef = useRef(false);

  const getOrCreateCtx = useCallback(async () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.7;
      analyser.connect(audioCtxRef.current.destination);
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const preDecodeNext = useCallback(async () => {
    if (isDecodingRef.current || rawQueueRef.current.length === 0) return;

    isDecodingRef.current = true;
    const b64 = rawQueueRef.current.shift()!;

    try {
      const ctx = await getOrCreateCtx();
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0) as ArrayBuffer);
      decodedQueueRef.current.push(decoded);
    } catch (e) {
      console.error('Pre-decode error:', e);
    }

    isDecodingRef.current = false;

    // Keep draining the raw queue
    if (rawQueueRef.current.length > 0) {
      preDecodeNext();
    }
  }, [getOrCreateCtx]);

  const playNext = useCallback(async () => {
    if (isPausedRef.current) return;

    if (decodedQueueRef.current.length === 0) {
      // Raw chunks still being decoded — wait briefly
      if (rawQueueRef.current.length > 0 || isDecodingRef.current) {
        setTimeout(() => playNext(), 10);
        return;
      }
      isPlayingRef.current = false;
      currentSourceRef.current = null;
      const { state, setState } = useVoiceStore.getState();
      if (state === VoiceState.SPEAKING) {
        setState(VoiceState.LISTENING);
      }
      return;
    }

    isPlayingRef.current = true;
    const buffer = decodedQueueRef.current.shift()!;

    try {
      const ctx = await getOrCreateCtx();
      const src = ctx.createBufferSource();
      currentSourceRef.current = src;
      src.buffer = buffer;
      // Route through the analyser so visualizers can read TTS frequency data.
      src.connect(analyserRef.current ?? ctx.destination);
      src.onended = () => {
        currentSourceRef.current = null;
        playNext();
      };
      src.start();
    } catch (e) {
      console.error('Playback error:', e);
      currentSourceRef.current = null;
      playNext();
    }
  }, [getOrCreateCtx]);

  const queueAudio = useCallback(
    (base64: string) => {
      rawQueueRef.current.push(base64);
      preDecodeNext();

      if (!isPlayingRef.current) {
        // Wait for first decode to finish, then start playback
        const startWhenReady = () => {
          if (decodedQueueRef.current.length > 0) {
            playNext();
          } else if (rawQueueRef.current.length > 0 || isDecodingRef.current) {
            setTimeout(startWhenReady, 10);
          }
        };
        startWhenReady();
      }
    },
    [playNext, preDecodeNext],
  );

  const reset = useCallback(() => {
    rawQueueRef.current = [];
    decodedQueueRef.current = [];
    isPlayingRef.current = false;
    isPausedRef.current = false;
    isDecodingRef.current = false;
  }, []);

  const interrupt = useCallback(() => {
    if (currentSourceRef.current) {
      try {
        currentSourceRef.current.stop();
      } catch {
        // source may already be stopped
      }
    }
    reset();
  }, [reset]);

  const pause = useCallback(() => {
    isPausedRef.current = true;
    if (audioCtxRef.current?.state === 'running') {
      audioCtxRef.current.suspend();
    }
  }, []);

  const resume = useCallback(() => {
    isPausedRef.current = false;
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    if (!currentSourceRef.current && (decodedQueueRef.current.length > 0 || rawQueueRef.current.length > 0)) {
      playNext();
    }
  }, [playNext]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
      analyserRef.current = null;
    };
  }, []);

  return {
    queueAudio,
    reset,
    interrupt,
    pause,
    resume,
    analyserRef,
    get isPlaying() {
      return isPlayingRef.current;
    },
    get queueLength() {
      return rawQueueRef.current.length + decodedQueueRef.current.length;
    },
  };
}
