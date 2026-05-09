'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReadyState } from 'react-use-websocket';
import { useMicVAD } from '@ricky0123/vad-react';
import { VoiceState } from '@/lib/types';
import type { HistoryMessage } from '@/lib/types';
import { getEnvConfig } from '@/lib/env-config';
import { arrayBufferToBase64 } from '@/lib/utils';
import { encodeWav } from '@/lib/wav-encoder';
import { useVoiceStore } from '@/stores/voice-store';
import { useVoiceConnection } from '@/hooks/useVoiceConnection';
import { useAudioPlayback } from '@/hooks/useAudioPlayback';
import { useMicAnalyser } from '@/hooks/useMicAnalyser';
import { AgentCard } from '@/components/voice/AgentCard';
import { VoiceLog } from '@/components/voice/VoiceLog';
import { DemoOrders } from '@/components/voice/DemoOrders';
import { VoiceSuggestions } from '@/components/voice/VoiceSuggestions';
import { WsUrlInput } from '@/components/voice/WsUrlInput';
import { HistoryPanel } from '@/components/shared/HistoryPanel';

const CONNECT_TIMEOUT_MS = 6000;
const VAD_SAMPLE_RATE = 16000; // Silero VAD always emits 16kHz mono PCM

export default function VoicePage() {
  const { messagingBase } = getEnvConfig();
  const [wsUrl, setWsUrl] = useState(() => getEnvConfig().wsUrl);

  // Voice store
  const voiceState = useVoiceStore((s) => s.state);
  const sessionId = useVoiceStore((s) => s.sessionId);
  const voiceLog = useVoiceStore((s) => s.voiceLog);
  const setState = useVoiceStore((s) => s.setState);
  const addBubble = useVoiceStore((s) => s.addBubble);
  const clearLog = useVoiceStore((s) => s.clearLog);
  const isMuted = useVoiceStore((s) => s.isMuted);
  const isPaused = useVoiceStore((s) => s.isPaused);
  const toggleMute = useVoiceStore((s) => s.toggleMute);
  const togglePause = useVoiceStore((s) => s.togglePause);
  const resetStore = useVoiceStore((s) => s.reset);

  // Connection toggle
  const [connectionEnabled, setConnectionEnabled] = useState(false);

  // Refs
  const seqNumRef = useRef(0);
  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio playback
  const {
    queueAudio,
    interrupt,
    reset: resetPlayback,
    pause: pausePlayback,
    resume: resumePlayback,
    analyserRef: ttsAnalyserRef,
    isPlaying,
    queueLength,
  } = useAudioPlayback();

  // Mic analyser — parallel getUserMedia for visualization only.
  // Runs whenever the call is active and not muted.
  const micAnalyserRef = useMicAnalyser(connectionEnabled, isMuted);

  // Voice connection
  const { sendJsonMessage, readyState, markUserClosed } = useVoiceConnection(
    wsUrl,
    connectionEnabled,
    {
      onAudioChunk: queueAudio,
      onAudioStart: resetPlayback,
      onAudioEnd: () => {
        setTimeout(() => {
          const { state } = useVoiceStore.getState();
          if (
            !isPlaying &&
            queueLength === 0 &&
            state !== VoiceState.CAPTURING
          ) {
            if (
              state === VoiceState.SPEAKING ||
              state === VoiceState.PROCESSING
            ) {
              setState(VoiceState.LISTENING);
            }
          }
        }, 100);
      },
    },
  );

  // History polling via react-query
  const { data: historyData } = useQuery<HistoryMessage[]>({
    queryKey: ['voice-history', sessionId],
    queryFn: async () => {
      const res = await fetch(
        `${messagingBase}/api/v1/conversations/${sessionId}/messages`,
      );
      if (!res.ok) return [];
      const result = await res.json();
      return result.success ? (result.data ?? []) : [];
    },
    refetchInterval: 5000,
    enabled: !!sessionId,
  });

  // ── Barge-in helper (used by VAD onSpeechStart while agent is SPEAKING) ──

  const interruptAgent = useCallback(() => {
    interrupt();
    sendJsonMessage({
      messageType: 'INTERRUPT',
      sessionId: useVoiceStore.getState().sessionId,
      timestamp: Date.now(),
    });
    addBubble('system', 'Interrupted — listening…');
  }, [interrupt, sendJsonMessage, addBubble]);

  // ── ML-based VAD (Silero via @ricky0123/vad-react) ───────────────────
  // The hook uses internal refs for the callbacks below, so each render's
  // closure (which captures the latest interruptAgent / sendJsonMessage)
  // is picked up automatically — no manual ref-shuffling required.

  const vad = useMicVAD({
    startOnLoad: false,
    model: 'legacy',
    // Asset paths must be absolute URLs so Next.js's bundler doesn't intercept
    // the dynamic import('ort-wasm-simd-threaded.mjs'). Versions here MUST match
    // package.json's @ricky0123/vad-web and onnxruntime-web entries.
    baseAssetPath: 'https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@0.0.30/dist/',
    onnxWASMBasePath: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/',
    positiveSpeechThreshold: 0.6,
    negativeSpeechThreshold: 0.4,
    redemptionMs: 1400,
    preSpeechPadMs: 300,
    minSpeechMs: 250,
    submitUserSpeechOnPause: false,

    onSpeechStart: () => {
      const currentState = useVoiceStore.getState().state;
      if (currentState === VoiceState.IDLE) return;
      if (currentState === VoiceState.SPEAKING) {
        interruptAgent();
      }
      useVoiceStore.getState().setState(VoiceState.CAPTURING);
    },

    onSpeechEnd: (audio) => {
      const { state, sessionId: sid } = useVoiceStore.getState();
      if (state === VoiceState.IDLE || !sid) return;

      useVoiceStore.getState().setState(VoiceState.PROCESSING);

      const wav = encodeWav(audio, VAD_SAMPLE_RATE);
      const b64 = arrayBufferToBase64(wav.buffer as ArrayBuffer);
      seqNumRef.current += 1;

      sendJsonMessage({
        messageType: 'AUDIO_FRAME',
        sessionId: sid,
        timestamp: Date.now(),
        payload: {
          sessionId: sid,
          audioData: b64,
          format: 'wav',
          sampleRate: VAD_SAMPLE_RATE,
          sequenceNumber: seqNumRef.current,
          isLastFrame: true,
        },
      });
    },

    onVADMisfire: () => {
      const currentState = useVoiceStore.getState().state;
      if (currentState === VoiceState.CAPTURING) {
        useVoiceStore.getState().setState(VoiceState.LISTENING);
      }
    },
  });

  const { start: vadStart, pause: vadPause, loading: vadLoading, errored: vadError } = vad;

  // ── Surface VAD load errors ─────────────────────────────────────────
  useEffect(() => {
    if (vadError) {
      addBubble('error', `Voice model error: ${vadError}`);
    }
  }, [vadError, addBubble]);

  // ── Mute: pause/resume the VAD itself (runs only when mute toggles) ─
  useEffect(() => {
    if (useVoiceStore.getState().state === VoiceState.IDLE) return;
    if (isMuted) {
      vadPause().catch(() => {});
    } else {
      vadStart().catch(() => {});
    }
  }, [isMuted, vadPause, vadStart]);

  // ── Abort capture if muted mid-recording (vad.pause discards buffer) ─
  useEffect(() => {
    if (isMuted && voiceState === VoiceState.CAPTURING) {
      setState(VoiceState.LISTENING);
      addBubble('system', 'Muted — recording discarded');
    }
  }, [isMuted, voiceState, setState, addBubble]);

  // ── Pause: sync with audio playback ─────────────────────────────────
  useEffect(() => {
    if (isPaused) {
      pausePlayback();
    } else {
      resumePlayback();
    }
  }, [isPaused, pausePlayback, resumePlayback]);

  // ── Auto-resume if state leaves SPEAKING while paused ───────────────
  useEffect(() => {
    if (isPaused && voiceState !== VoiceState.SPEAKING) {
      resumePlayback();
      useVoiceStore.getState().togglePause();
    }
  }, [voiceState, isPaused, resumePlayback]);

  // ── Teardown helper (shared by End Call + connect-timeout failure) ──

  const teardownCall = useCallback(
    async (bubble: { type: 'system' | 'error'; text: string }) => {
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current);
        connectTimeoutRef.current = null;
      }

      try {
        await vadPause();
      } catch {
        // ignore — VAD may still be loading or already paused
      }

      resumePlayback(); // ensure AudioContext isn't suspended before close

      // Suppress the hook's "Disconnected" bubble — this close is intentional.
      markUserClosed();
      setConnectionEnabled(false);
      interrupt();
      resetStore();
      addBubble(bubble.type, bubble.text);
    },
    [vadPause, resumePlayback, markUserClosed, interrupt, resetStore, addBubble],
  );

  // ── Toggle call ──────────────────────────────────────────────────────

  const toggleCall = useCallback(async () => {
    if (voiceState !== VoiceState.IDLE) {
      teardownCall({ type: 'system', text: 'Call ended.' });
      return;
    }

    if (vadLoading) {
      addBubble('error', 'Voice model is still loading. Please try again.');
      return;
    }

    if (vadError) {
      addBubble('error', `Voice model error: ${vadError}`);
      return;
    }

    setState(VoiceState.CONNECTING);
    clearLog();
    seqNumRef.current = 0;

    setConnectionEnabled(true);

    // Fail the call if the WS doesn't reach OPEN within CONNECT_TIMEOUT_MS.
    connectTimeoutRef.current = setTimeout(() => {
      connectTimeoutRef.current = null;
      teardownCall({ type: 'error', text: 'Connection timed out' });
    }, CONNECT_TIMEOUT_MS);

    try {
      await vadStart();
    } catch (e) {
      teardownCall({
        type: 'error',
        text: `Microphone error: ${e instanceof Error ? e.message : String(e)}`,
      });
      return;
    }

    setState(VoiceState.LISTENING);
  }, [
    voiceState,
    teardownCall,
    vadLoading,
    vadError,
    vadStart,
    addBubble,
    setState,
    clearLog,
  ]);

  // ── Cancel connect-timeout once WS is open ──────────────────────────
  useEffect(() => {
    if (readyState === ReadyState.OPEN && connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, [readyState]);

  // ── Cleanup on unmount ──────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current);
      }
      // useMicVAD destroys its own resources on unmount; pause is best-effort.
      vadPause().catch(() => {});
    };
  }, [vadPause]);

  return (
    <>
      <WsUrlInput
        value={wsUrl}
        onChange={setWsUrl}
        disabled={voiceState !== VoiceState.IDLE}
      />

      <AgentCard
        state={voiceState}
        isMuted={isMuted}
        isPaused={isPaused}
        micAnalyserRef={micAnalyserRef}
        ttsAnalyserRef={ttsAnalyserRef}
        onToggleCall={toggleCall}
        onToggleMute={toggleMute}
        onTogglePause={togglePause}
      />

      {sessionId && (
        <HistoryPanel sessionId={sessionId} messages={historyData ?? []} />
      )}

      <VoiceLog bubbles={voiceLog} />

      <DemoOrders />

      <VoiceSuggestions />
    </>
  );
}
