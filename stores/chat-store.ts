import { create } from 'zustand';
import type { BubbleMessage } from '@/lib/types';

interface ChatStore {
  sessionId: string | null;
  messages: BubbleMessage[];
  isBusy: boolean;
  addMessage: (type: BubbleMessage['type'], text: string) => void;
  setBusy: (busy: boolean) => void;
  newSession: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  sessionId: null,
  messages: [],
  isBusy: false,
  addMessage: (type, text) =>
    set((s) => ({
      messages: [
        ...s.messages,
        {
          id: crypto.randomUUID(),
          type,
          text,
          timestamp: Date.now(),
        },
      ],
    })),
  setBusy: (isBusy) => set({ isBusy }),
  newSession: () =>
    set({
      sessionId: 'chat-' + Math.random().toString(36).slice(2, 11),
      messages: [],
    }),
}));
