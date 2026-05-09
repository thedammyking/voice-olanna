'use client';

import { useCallback, useRef } from 'react';
import useWebSocket from 'react-use-websocket';
import { VoiceState, type ServerMessage } from '@/lib/types';
import { useVoiceStore } from '@/stores/voice-store';
import { useAppStore } from '@/stores/app-store';

interface VoiceConnectionCallbacks {
	onAudioChunk: (base64: string) => void;
	onAudioStart: () => void;
	onAudioEnd: () => void;
}

export function useVoiceConnection(
	url: string,
	enabled: boolean,
	callbacks: VoiceConnectionCallbacks,
) {
	const callbacksRef = useRef(callbacks);
	callbacksRef.current = callbacks;

	// Set to true before user-initiated hangup so onClose/onError don't push
	// a "Disconnected" bubble. Reset on each new connection attempt.
	const userClosedRef = useRef(false);

	const markUserClosed = useCallback(() => {
		userClosedRef.current = true;
	}, []);

	const { sendJsonMessage, readyState } = useWebSocket(
		url,
		{
			shouldReconnect: () => false,
			onOpen: () => {
				userClosedRef.current = false;
				const agentType = useAppStore.getState().agentType;
				// eslint-disable-next-line react-hooks/purity
				const ts = Date.now();
				sendJsonMessage({
					messageType: 'SESSION_START',
					timestamp: ts,
					payload: { agentType },
				});
			},

			onMessage: (event) => {
				try {
					const msg = JSON.parse(event.data) as ServerMessage;
					const { setState, setSessionId, addBubble } =
						useVoiceStore.getState();

					switch (msg.messageType) {
						case 'SESSION_START': {
							setSessionId(msg.sessionId);
							const confirmedAgent =
								msg.payload?.agentType ??
								useAppStore.getState().agentType;
							const formatted = confirmedAgent
								.replace('DEMO_', '')
								.replace('_', ' ');
							addBubble(
								'system',
								`Connected \u00b7 ${msg.sessionId.slice(0, 8)}\u2026 \u00b7 ${formatted}`,
							);
							break;
						}

						case 'TRANSCRIPTION': {
							if (msg.payload?.text) {
								addBubble('transcription', msg.payload.text);
							}
							break;
						}

						case 'AGENT_RESPONSE': {
							if (msg.payload?.responseText) {
								addBubble('agent', msg.payload.responseText);
							}
							break;
						}

						case 'AUDIO_RESPONSE_START': {
							setState(VoiceState.SPEAKING);
							callbacksRef.current.onAudioStart();
							break;
						}

						case 'AUDIO_RESPONSE': {
							if (msg.payload?.audioData) {
								callbacksRef.current.onAudioChunk(
									msg.payload.audioData,
								);
							}
							break;
						}

						case 'AUDIO_RESPONSE_END': {
							callbacksRef.current.onAudioEnd();
							break;
						}

						case 'INTERRUPT': {
							// no-op
							break;
						}

						case 'ERROR': {
							addBubble('error', `Error: ${msg.error}`);
							const currentState = useVoiceStore.getState().state;
							if (
								currentState === VoiceState.PROCESSING ||
								currentState === VoiceState.SPEAKING
							) {
								setState(VoiceState.LISTENING);
							}
							break;
						}
					}
				} catch (e) {
					console.error('Failed to parse WS message:', e);
				}
			},

			onClose: (event) => {
				const { state, addBubble, setState } = useVoiceStore.getState();
				if (state === VoiceState.IDLE) return;
				if (!userClosedRef.current) {
					addBubble('error', `Disconnected (${event.code})`);
				}
				setState(VoiceState.IDLE);
			},

			onError: () => {
				const { state, addBubble, setState } = useVoiceStore.getState();
				if (state === VoiceState.IDLE) return;
				if (!userClosedRef.current) {
					addBubble('error', 'Disconnected (error)');
				}
				setState(VoiceState.IDLE);
			},
		},
		enabled,
	);

	return { sendJsonMessage, readyState, markUserClosed };
}
