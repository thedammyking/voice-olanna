import { create } from 'zustand';

interface AppStore {
  agentType: string;
  setAgentType: (type: string) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  agentType: 'DEMO_ORDER_MANAGEMENT',
  setAgentType: (type) => set({ agentType: type }),
}));
