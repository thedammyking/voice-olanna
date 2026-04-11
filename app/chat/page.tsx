'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useChatStore } from '@/stores/chat-store';
import { useAppStore } from '@/stores/app-store';
import { getEnvConfig } from '@/lib/env-config';
import { parseStructuredResponse, type ParsedItem } from '@/lib/parse-response';
import type { HistoryMessage } from '@/lib/types';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { ChatInput } from '@/components/chat/ChatInput';
import { SuggestionChips } from '@/components/chat/SuggestionChips';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { Bubble } from '@/components/shared/Bubble';
import { HistoryPanel } from '@/components/shared/HistoryPanel';
import { OrderDetailCard } from '@/components/chat/OrderDetailCard';
import { OrderListCard } from '@/components/chat/OrderListCard';
import { ProductGridCard } from '@/components/chat/ProductGridCard';
import { PlacementCard } from '@/components/chat/PlacementCard';
import { CancellationCard } from '@/components/chat/CancellationCard';

type RenderItem =
  | { kind: 'bubble'; id: string; type: 'user' | 'agent' | 'system' | 'error'; text: string }
  | { kind: 'parsed'; id: string; item: ParsedItem };

export default function ChatPage() {
  const { sessionId, isBusy, setBusy, newSession } = useChatStore();
  const agentType = useAppStore((s) => s.agentType);
  const { agentBase, messagingBase } = getEnvConfig();
  const queryClient = useQueryClient();

  const [renderItems, setRenderItems] = useState<RenderItem[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [renderItems.length, isBusy]);

  // History polling
  const { data: historyMessages = [] } = useQuery<HistoryMessage[]>({
    queryKey: ['chat-history', sessionId],
    queryFn: async () => {
      const res = await fetch(`${messagingBase}/api/v1/conversations/${sessionId}/messages`);
      if (!res.ok) return [];
      const result = await res.json();
      return result.success ? (result.data ?? []) : [];
    },
    refetchInterval: 5000,
    enabled: !!sessionId,
  });

  const addRenderBubble = useCallback(
    (type: 'user' | 'agent' | 'system' | 'error', text: string) => {
      setRenderItems((prev) => [
        ...prev,
        { kind: 'bubble', id: crypto.randomUUID(), type, text },
      ]);
    },
    [],
  );

  const sendChat = useCallback(
    async (text: string) => {
      // Auto-create session if needed (matches original initChatSession)
      let sid = useChatStore.getState().sessionId;
      if (!sid) {
        newSession();
        sid = useChatStore.getState().sessionId;
      }

      // Add user bubble
      addRenderBubble('user', text);

      // Set busy (shows typing indicator)
      setBusy(true);

      try {
        const res = await fetch(`${agentBase}/api/v1/demo/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: sid,
            agentType,
            userInput: text,
            outputFormat: 'JSON',
            includeConversationHistory: true,
          }),
        });

        if (!res.ok) {
          addRenderBubble('error', `Server error ${res.status}: ${res.statusText}`);
          return;
        }

        const result = await res.json();

        if (!result.success) {
          addRenderBubble('error', result.message || 'Request failed.');
          return;
        }

        const responseText = result.data?.responseText;
        if (!responseText) {
          addRenderBubble('error', 'Empty response from agent.');
          return;
        }

        // Try to parse as structured JSON, fall back to plain text bubble
        try {
          const structured = JSON.parse(responseText);
          const items = parseStructuredResponse(structured);
          setRenderItems((prev) => [
            ...prev,
            ...items.map((item) => ({
              kind: 'parsed' as const,
              id: crypto.randomUUID(),
              item,
            })),
          ]);
        } catch {
          addRenderBubble('agent', responseText);
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Unknown error';
        addRenderBubble('error', `Network error: ${msg}`);
      } finally {
        setBusy(false);
        queryClient.invalidateQueries({ queryKey: ['chat-history', sid] });
      }
    },
    [agentBase, agentType, newSession, setBusy, addRenderBubble, queryClient],
  );

  const handleNewSession = useCallback(() => {
    newSession();
    setRenderItems([]);
  }, [newSession]);

  return (
    <>
      <HistoryPanel sessionId={sessionId} messages={historyMessages} />
      <ChatHeader sessionId={sessionId} onNewChat={handleNewSession} />

      {/* Messages area */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-4 min-h-[340px] max-h-[460px] overflow-y-auto flex flex-col gap-2.5 scroll-smooth">
        {renderItems.length === 0 && !isBusy && (
          <Bubble type="system" text="Type a message or pick a suggestion below." />
        )}

        {renderItems.map((item) => {
          if (item.kind === 'bubble') {
            return <Bubble key={item.id} type={item.type} text={item.text} />;
          }

          const p = item.item;
          switch (p.kind) {
            case 'text':
              return <Bubble key={item.id} type="agent" text={p.text} />;
            case 'order-detail':
              return <OrderDetailCard key={item.id} order={p.order} />;
            case 'order-list':
              return <OrderListCard key={item.id} orders={p.orders} />;
            case 'product-grid':
              return <ProductGridCard key={item.id} products={p.products} />;
            case 'placement':
              return <PlacementCard key={item.id} placement={p.placement} />;
            case 'cancellation':
              return <CancellationCard key={item.id} cancellation={p.cancellation} />;
            default:
              return null;
          }
        })}

        {isBusy && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      <SuggestionChips onSelect={sendChat} />
      <ChatInput onSend={sendChat} disabled={isBusy} />
    </>
  );
}
