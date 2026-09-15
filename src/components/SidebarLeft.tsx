'use client';

import { useHarmoniaStore, Mode } from '../store/useHarmoniaStore';

const modes: { id: Mode; label: string; description: string }[] = [
  { id: 'Drift', label: '漂流', description: '風にほどける' },
  { id: 'Gravity', label: '引力', description: '重心に寄り添う' },
  { id: 'Erosion', label: '浸食', description: '輪郭が呼吸する' },
];

export function SidebarLeft() {
  const { mode, setMode } = useHarmoniaStore();

  return (
    <aside className="w-64 border-r border-[#1A1A1A] flex flex-col px-6 xl:px-8 py-7 bg-[#F9F9F9] shrink-0 overflow-y-auto">
      <div className="mb-10 xl:mb-16">
        <p className="font-mono text-[10px] tracking-[0.35em] text-[#1A1A1A]/50 mb-3">STUDIO / 01</p>
        <h1 className="font-serif text-2xl tracking-[0.18em] uppercase text-[#1A1A1A]">Harmonia</h1>
      </div>
      
      <nav className="flex-1">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-xs text-[#1A1A1A] tracking-[0.25em]">環境</h2>
          <span className="font-mono text-[10px] text-[#1A1A1A]/40">動き</span>
        </div>
        <ul className="space-y-0">
          {modes.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => setMode(m.id)}
                className={`font-serif text-base text-left w-full py-2 border-b border-[#1A1A1A]/15 transition-colors ${
                  mode === m.id ? 'text-[#1A1A1A] border-[#1A1A1A]' : 'text-[#1A1A1A]/40 hover:text-[#1A1A1A]/80'
                }`}
              >
                <span className="font-mono text-[10px] mr-3 text-current/50">0{modes.indexOf(m) + 1}</span>{m.label}
                <span className="ml-3 font-mono text-[10px] text-current/45">{m.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto">
        <div className="border-t border-[#1A1A1A]/20 pt-4">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#1A1A1A]/50">v1.0.0 MVP</p>
          <p className="font-serif text-sm text-[#1A1A1A]/50 mt-2">調和は、静けさから。</p>
        </div>
      </div>
    </aside>
  );
}
