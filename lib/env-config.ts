import type { EnvConfig } from './types';

export function getEnvConfig(): EnvConfig {
  return {
    wsUrl: process.env.NEXT_PUBLIC_WS_URL ?? 'wss://apis.olanna.ai/ws/agent-demo-voice',
    agentBase: process.env.NEXT_PUBLIC_AGENT_API_BASE ?? 'https://apis.olanna.ai',
    messagingBase: process.env.NEXT_PUBLIC_MESSAGING_API_BASE ?? 'https://apis.olanna.ai',
  };
}
