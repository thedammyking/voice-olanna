export function Header() {
  return (
    <header className="text-center mb-8">
      <div className="inline-flex items-center gap-2.5 mb-2">
        <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-[1.1rem] shadow-[0_0_20px_rgba(99,102,241,0.4)]">
          ✦
        </div>
        <span className="text-xl font-bold tracking-tight bg-gradient-to-br from-[#e0e7ff] to-[#a5b4fc] bg-clip-text text-transparent">
          Olanna Agent Platform
        </span>
      </div>
      <p className="text-[var(--text-3)] text-sm font-medium">
        Talk or type — intelligent order management demo
      </p>
    </header>
  );
}
