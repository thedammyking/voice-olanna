'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReadyState } from 'react-use-websocket';
import { VoiceState } from '@/lib/types';
import type { HistoryMessage } from '@/lib/types';
import { getEnvConfig } from '@/lib/env-config';
import { arrayBufferToBase64 } from '@/lib/utils';
import { negotiateMimeType, createRecorder } from '@/lib/media-recorder';
import { useVoiceStore } from '@/stores/voice-store';
import { useVoiceConnection } from '@/hooks/useVoiceConnection';
import { useAudioPlayback } from '@/hooks/useAudioPlayback';
import { AgentCard } from '@/components/voice/AgentCard';
import { VoiceLog } from '@/components/voice/VoiceLog';
import { DemoOrders } from '@/components/voice/DemoOrders';
import { VoiceSuggestions } from '@/components/voice/VoiceSuggestions';
import { WsUrlInput } from '@/components/voice/WsUrlInput';
import { HistoryPanel } from '@/components/shared/HistoryPanel';

const VAD_SPEECH_THRESHOLD = 0.10;
const VAD_SILENCE_MS = 1800;
const VAD_BARGE_IN_FRAMES = 8;
const VAD_BARGE_IN_THRESHOLD = 0.15;
const CONNECT_TIMEOUT_MS = 6000;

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

  // Mic & VAD refs
  const micStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const seqNumRef = useRef(0);
  const mimeTypeRef = useRef('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadRunningRef = useRef(false);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bargeInFramesRef = useRef(0);
  const audioChunksRef = useRef<Blob[]>([]);
  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio playback
  const { queueAudio, interrupt, reset: resetPlayback, pause: pausePlayback, resume: resumePlayback, isPlaying, queueLength } =
    useAudioPlayback();

  // Voice connection
  const { sendJsonMessage, readyState, markUserClosed } = useVoiceConnection(wsUrl, connectionEnabled, {
    onAudioChunk: queueAudio,
    onAudioStart: resetPlayback,
    onAudioEnd: () => {
      // Check after a short delay to let the queue drain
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
  });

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

  // ── VAD helpers ──────────────────────────────────────────────────────

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const startCapturing = useCallback(() => {
    if (recorderRef.current?.state === 'recording') return;
    if (!micStreamRef.current) return;

    audioChunksRef.current = [];
    const mime = mimeTypeRef.current;
    const recorder = createRecorder(micStreamRef.current, mime);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data);
    };
    recorder.start(250);
    recorderRef.current = recorder;
    setState(VoiceState.CAPTURING);
  }, [setState]);

  const stopCapturingClean = useCallback(() => {
    clearSilenceTimer();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    audioChunksRef.current = [];
  }, [clearSilenceTimer]);

  const interruptAgent = useCallback(() => {
    bargeInFramesRef.current = 0;
    interrupt();
    sendJsonMessage({
      messageType: 'INTERRUPT',
      sessionId: useVoiceStore.getState().sessionId,
      timestamp: Date.now(),
    });
    addBubble('system', 'Interrupted \u2014 listening\u2026');
  }, [interrupt, sendJsonMessage, addBubble]);

  const finishUtterance = useCallback(async () => {
    clearSilenceTimer();
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'recording') {
      setState(VoiceState.LISTENING);
      return;
    }

    setState(VoiceState.PROCESSING);

    // Stop recorder and collect chunks
    recorder.stop();
    await new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    const chunks = [...audioChunksRef.current];
    const mime = recorder.mimeType || 'audio/webm';
    recorderRef.current = null;
    audioChunksRef.current = [];

    if (chunks.length === 0) {
      setState(VoiceState.LISTENING);
      return;
    }

    const currentSessionId = useVoiceStore.getState().sessionId;
    const blob = new Blob(chunks, { type: mime });
    const b64 = arrayBufferToBase64(await blob.arrayBuffer());

    seqNumRef.current += 1;
    sendJsonMessage({
      messageType: 'AUDIO_FRAME',
      sessionId: currentSessionId,
      timestamp: Date.now(),
      payload: {
        sessionId: currentSessionId,
        audioData: b64,
        format: 'webm',
        sampleRate: 16000,
        sequenceNumber: seqNumRef.current,
        isLastFrame: true,
      },
    });
  }, [clearSilenceTimer, setState, sendJsonMessage]);

  // ── VAD loop ─────────────────────────────────────────────────────────

  const runVADRef = useRef<() => void>(() => {});

  const runVAD = useCallback(() => {
    runVADRef.current();
  }, []);

  useEffect(() => {
    runVADRef.current = () => {
      if (!vadRunningRef.current || !analyserRef.current) return;

      const { state: currentState, isMuted: muted, isPaused: paused } = useVoiceStore.getState();

      if (currentState === VoiceState.PROCESSING) {
        requestAnimationFrame(runVAD);
        return;
      }

      // Skip all speech detection while muted
      if (muted) {
        requestAnimationFrame(runVAD);
        return;
      }

      const analyser = analyserRef.current;
      const data = new Float32Array(analyser.frequencyBinCount);
      analyser.getFloatTimeDomainData(data);
      const rms = Math.sqrt(
        data.reduce((sum, v) => sum + v * v, 0) / data.length,
      );

      const threshold = currentState === VoiceState.SPEAKING
        ? VAD_BARGE_IN_THRESHOLD
        : VAD_SPEECH_THRESHOLD;

      if (rms > threshold) {
        clearSilenceTimer();
        if (currentState === VoiceState.SPEAKING) {
          // Don't count barge-in frames while playback is paused
          if (paused) {
            bargeInFramesRef.current = 0;
          } else {
            bargeInFramesRef.current += 1;
            if (bargeInFramesRef.current >= VAD_BARGE_IN_FRAMES) {
              bargeInFramesRef.current = 0;
              interruptAgent();
              startCapturing();
            }
          }
        } else {
          bargeInFramesRef.current = 0;
          if (currentState === VoiceState.LISTENING) {
            startCapturing();
          }
        }
      } else {
        bargeInFramesRef.current = 0;
        if (currentState === VoiceState.CAPTURING) {
          if (!silenceTimerRef.current) {
            silenceTimerRef.current = setTimeout(finishUtterance, VAD_SILENCE_MS);
          }
        }
      }

      requestAnimationFrame(runVAD);
    };
  }, [clearSilenceTimer, interruptAgent, startCapturing, finishUtterance, runVAD]);

  // ── Mute: abort capture if muted mid-recording ──────────────────────
  useEffect(() => {
    if (isMuted && voiceState === VoiceState.CAPTURING) {
      stopCapturingClean();
      setState(VoiceState.LISTENING);
      addBubble('system', 'Muted \u2014 recording discarded');
    }
  }, [isMuted, voiceState, stopCapturingClean, setState, addBubble]);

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
    (bubble: { type: 'system' | 'error'; text: string }) => {
      vadRunningRef.current = false;

      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current);
        connectTimeoutRef.current = null;
      }

      stopCapturingClean();
      resumePlayback(); // ensure AudioContext isn't suspended before close

      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }

      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        analyserRef.current = null;
      }

      // Suppress the hook's "Disconnected" bubble — this close is intentional.
      markUserClosed();
      setConnectionEnabled(false);
      interrupt();
      resetStore();
      addBubble(bubble.type, bubble.text);
    },
    [
      stopCapturingClean,
      resumePlayback,
      markUserClosed,
      interrupt,
      resetStore,
      addBubble,
    ],
  );

  // ── Toggle call ──────────────────────────────────────────────────────

  const toggleCall = useCallback(async () => {
    if (voiceState !== VoiceState.IDLE) {
      teardownCall({ type: 'system', text: 'Call ended.' });
      return;
    }

    // Start call
    setState(VoiceState.CONNECTING);
    clearLog();

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
    } catch (e) {
      addBubble(
        'error',
        `Microphone denied: ${e instanceof Error ? e.message : String(e)}`,
      );
      setState(VoiceState.IDLE);
      return;
    }

    micStreamRef.current = stream;
    mimeTypeRef.current = negotiateMimeType();
    seqNumRef.current = 0;

    // Set up AudioContext + AnalyserNode for VAD
    const actx = new AudioContext();
    if (actx.state === 'suspended') await actx.resume();
    const source = actx.createMediaStreamSource(stream);
    const analyser = actx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.4;
    source.connect(analyser);
    audioCtxRef.current = actx;
    analyserRef.current = analyser;

    // Enable WebSocket connection
    setConnectionEnabled(true);

    // Fail the call if the WS doesn't reach OPEN within CONNECT_TIMEOUT_MS.
    // Cleared by the readyState effect below as soon as the socket opens.
    connectTimeoutRef.current = setTimeout(() => {
      connectTimeoutRef.current = null;
      teardownCall({ type: 'error', text: 'Connection timed out' });
    }, CONNECT_TIMEOUT_MS);

    // Start VAD loop
    vadRunningRef.current = true;
    setState(VoiceState.LISTENING);
    requestAnimationFrame(runVAD);
  }, [
    voiceState,
    teardownCall,
    addBubble,
    setState,
    clearLog,
    runVAD,
  ]);

  // ── Cancel connect-timeout once WS is open ──────────────────────────
  useEffect(() => {
    if (readyState === ReadyState.OPEN && connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, [readyState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      vadRunningRef.current = false;
      clearSilenceTimer();
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearSilenceTimer]);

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
        onToggleCall={toggleCall}
        onToggleMute={toggleMute}
        onTogglePause={togglePause}
      />

      {sessionId && (
        <HistoryPanel
          sessionId={sessionId}
          messages={historyData ?? []}
        />
      )}

      <VoiceLog bubbles={voiceLog} />

      <DemoOrders />

      <VoiceSuggestions />
    </>
  );
}
