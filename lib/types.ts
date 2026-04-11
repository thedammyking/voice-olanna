export enum VoiceState {
  IDLE = 'idle',
  CONNECTING = 'connecting',
  LISTENING = 'listening',
  CAPTURING = 'capturing',
  PROCESSING = 'processing',
  SPEAKING = 'speaking',
}

export type BubbleType = 'user' | 'agent' | 'system' | 'error' | 'transcription';

export interface BubbleMessage {
  id: string;
  type: BubbleType;
  text: string;
  timestamp: number;
}

export interface HistoryMessage {
  speaker: 'user' | 'agent';
  message: string;
  timestamp?: number;
}

export interface EnvConfig {
  wsUrl: string;
  agentBase: string;
  messagingBase: string;
}

export interface Order {
  orderId: string;
  productName: string;
  status: string;
  customerName?: string;
  quantity?: number;
  orderDate?: string;
  estimatedDelivery?: string;
  trackingNumber?: string;
  shippingAddress?: string;
  totalAmount?: number;
}

export interface Product {
  productId?: string;
  name?: string;
  productName?: string;
  category?: string;
  price?: number;
  inStock?: boolean;
  stockLevel?: number;
  description?: string;
}

// Discriminated union for WebSocket server messages
export type ServerMessage =
  | { messageType: 'SESSION_START'; sessionId: string; payload?: { agentType?: string } }
  | { messageType: 'TRANSCRIPTION'; payload: { text?: string } }
  | { messageType: 'AGENT_RESPONSE'; payload: { responseText?: string } }
  | { messageType: 'AUDIO_RESPONSE_START' }
  | { messageType: 'AUDIO_RESPONSE'; payload: { audioData?: string } }
  | { messageType: 'AUDIO_RESPONSE_END' }
  | { messageType: 'INTERRUPT' }
  | { messageType: 'ERROR'; error: string };

export interface ChatApiResponse {
  success: boolean;
  data?: { responseText: string };
  message?: string;
}

export interface StructuredResponse {
  message?: string;
  actionType?: string;
  order?: Order;
  orders?: Order[];
  products?: Product[];
  placement?: {
    orderId?: string;
    productName?: string;
    quantity?: number;
    totalAmount?: number;
    estimatedDelivery?: string;
    success?: boolean;
  };
  cancellation?: {
    orderId?: string;
    success?: boolean;
    reason?: string;
    refundAmount?: number;
  };
}
