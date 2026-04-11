'use client';

import { useRef, useCallback, useEffect } from 'react';
import { VoiceState } from '@/lib/types';
import { useVoiceStore } from '@/stores/voice-store';

export function useAudioPlayback() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const queueRef = useRef<string[]>([]);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const isPlayingRef = useRef(false);
  const isPausedRef = useRef(false);

  const playNext = useCallback(async () => {
    if (isPausedRef.current) return;

    if (queueRef.current.length === 0) {
      isPlayingRef.current = false;
      currentSourceRef.current = null;
      const { state, setState } = useVoiceStore.getState();
      if (state === VoiceState.SPEAKING) {
        setState(VoiceState.LISTENING);
      }
      return;
    }

    isPlayingRef.current = true;
    const b64 = queueRef.current.shift()!;

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }

      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const decoded = await audioCtxRef.current.decodeAudioData(
        bytes.buffer as ArrayBuffer,
      );
      const src = audioCtxRef.current.createBufferSource();
      currentSourceRef.current = src;
      src.buffer = decoded;
      src.connect(audioCtxRef.current.destination);
      src.onended = () => {
        currentSourceRef.current = null;
        playNext();
      };
      src.start();
    } catch (e) {
      console.error('Audio error:', e);
      currentSourceRef.current = null;
      playNext();
    }
  }, []);

  const queueAudio = useCallback(
    (base64: string) => {
      queueRef.current.push(base64);
      if (!isPlayingRef.current) {
        playNext();
      }
    },
    [playNext],
  );

  const reset = useCallback(() => {
    queueRef.current = [];
    isPlayingRef.current = false;
    isPausedRef.current = false;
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
    // If current source finished while paused but queue has items, continue
    if (!currentSourceRef.current && queueRef.current.length > 0) {
      playNext();
    }
  }, [playNext]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  return {
    queueAudio,
    reset,
    interrupt,
    pause,
    resume,
    get isPlaying() {
      return isPlayingRef.current;
    },
    get queueLength() {
      return queueRef.current.length;
    },
  };
}
