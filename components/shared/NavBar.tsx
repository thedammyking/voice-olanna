'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/stores/app-store';

export function NavBar() {
  const pathname = usePathname();
  const { agentType, setAgentType } = useAppStore();

  return (
    <div className="w-full max-w-[680px] flex flex-col gap-4 mb-5">
      {/* Agent selector */}
      <div className="flex items-center gap-2.5">
        <label htmlFor="agent-select" className="text-xs text-[var(--text-3)] font-medium whitespace-nowrap">
          Agent
        </label>
        <select
          id="agent-select"
          value={agentType}
          onChange={(e) => setAgentType(e.target.value)}
          className="flex-1 bg-[var(--surface2)] border border-[var(--border2)] rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text)] text-sm font-sans outline-none cursor-pointer transition-colors focus:border-[var(--accent)]"
        >
          <option value="DEMO_ORDER_MANAGEMENT">📦 Order Management</option>
        </select>
      </div>

      {/* Tab-style nav */}
      <div className="flex gap-0.5 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-1">
        <Link
          href="/voice"
          className={`flex-1 py-2.5 text-center rounded-[10px] text-sm font-semibold transition-all ${
            pathname === '/voice'
              ? 'bg-[var(--surface3)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.4)]'
              : 'text-[var(--text-3)]'
          }`}
        >
          🎙 Voice
        </Link>
        <Link
          href="/chat"
          className={`flex-1 py-2.5 text-center rounded-[10px] text-sm font-semibold transition-all ${
            pathname === '/chat'
              ? 'bg-[var(--surface3)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.4)]'
              : 'text-[var(--text-3)]'
          }`}
        >
          💬 Chat
        </Link>
      </div>
    </div>
  );
}
