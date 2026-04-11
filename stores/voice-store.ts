import { create } from 'zustand';
import { VoiceState, type BubbleMessage } from '@/lib/types';

interface VoiceStore {
  state: VoiceState;
  sessionId: string | null;
  voiceLog: BubbleMessage[];
  setState: (state: VoiceState) => void;
  setSessionId: (id: string | null) => void;
  addBubble: (type: BubbleMessage['type'], text: string) => void;
  clearLog: () => void;
  reset: () => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  state: VoiceState.IDLE,
  sessionId: null,
  voiceLog: [],
  setState: (state) => set({ state }),
  setSessionId: (sessionId) => set({ sessionId }),
  addBubble: (type, text) =>
    set((s) => ({
      voiceLog: [
        ...s.voiceLog,
        {
          id: crypto.randomUUID(),
          type,
          text,
          timestamp: Date.now(),
        },
      ],
    })),
  clearLog: () => set({ voiceLog: [] }),
  reset: () =>
    set({
      state: VoiceState.IDLE,
      sessionId: null,
      voiceLog: [],
    }),
}));
