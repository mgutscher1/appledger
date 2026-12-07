import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Flame,
  GitCompare,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord } from '../types/appmonkey';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_ROUTES = [
  { label: 'Live US App Store Top Charts', to: '/charts', icon: Flame, hint: 'Real-time RSS' },
  { label: 'Head-to-Head App Comparison Matrix', to: '/compare', icon: GitCompare, hint: 'Multi-app ledger' },
  { label: 'Uncrowded Wedge Matrix', to: '/board', icon: Sparkles, hint: 'Concentration & median' },
  { label: 'Category Momentum Ledger', to: '/exploding', icon: Layers, hint: '17 store sectors' },
  { label: 'MCP JSON-RPC Workbench', to: '/mcp', icon: Terminal, hint: '6 live tools' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { apps, searchApps } = useAppMonkey();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [q, setQ] = useState('');
  const [market, setMarket] = useState<'all' | 'ios' | 'android'>('all');
  const [results, setResults] = useState<AppRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setQ('');
      setResults(apps.slice(0, 5));
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, apps]);

  useEffect(() => {
    if (!open) return;
    const trimmed = q.trim();
    if (!trimmed) {
      setResults(
        market === 'all'
          ? apps.slice(0, 5)
          : apps.filter((a) => a.platform === market).slice(0, 5)
      );
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      const res = await searchApps(trimmed, market);
      setResults(res.results.slice(0, 10));
      setLoading(false);
    }, 330);
    return () => clearTimeout(timer);
  }, [q, market, open]);

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-[6px] bg-graphite border border-hair-strong shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-hair bg-card-sub/50">
          <Search className="w-4 h-4 text-vermilion shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && results[0]) {
                go(`/apps/${results[0].platform}/${results[0].id}`);
              }
            }}
            placeholder="Search any live iOS/Android app, publisher, or desk..."
            className="flex-1 bg-transparent text-[14px] text-snow placeholder:text-ash focus:outline-none"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-vermilion shrink-0" />}
          <div className="inline-flex p-0.5 rounded-[4px] bg-graphite border border-hair text-[10.5px] font-semibold shrink-0">
            {(['all', 'ios', 'android'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMarket(m)}
                className={`px-2 py-0.5 rounded-[3px] uppercase cursor-pointer ${
                  market === m ? 'bg-snow text-obsidian' : 'text-ash hover:text-snow'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] bg-graphite border border-hair text-ash hover:text-snow cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2 space-y-3">
          <div>
            <div className="px-3 py-1 font-mono-num text-[10px] uppercase tracking-[0.12em] font-semibold text-ash">
              {q.trim() ? 'Live iOS App Store + Google Play Matches' : 'Benchmark Dossiers'}
            </div>
            <div className="space-y-0.5">
              {results.map((app) => (
                <button
                  key={`${app.platform}-${app.id}`}
                  type="button"
                  onClick={() => go(`/apps/${app.platform}/${app.id}`)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-[5px] hover:bg-card-sub text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={app.icon}
                      alt={app.name}
                      className="w-8 h-8 rounded-[6px] border border-hair shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.2 rounded-[3px] font-mono-num text-[9px] font-bold uppercase shrink-0 ${
                            app.platform === 'android'
                              ? 'bg-emerald-500/15 text-gain border border-emerald-500/30'
                              : 'bg-card-sub text-snow border border-hair'
                          }`}
                        >
                          {app.platform === 'android' ? 'ANDROID' : 'iOS'}
                        </span>
                        <span className="text-[13.5px] font-semibold text-snow truncate">
                          {app.name}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-ash truncate">
                        {app.developer} · {app.category}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[12px] font-semibold text-gain shrink-0">
                    {app.revenueRangeLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {!q.trim() && (
            <div className="pt-2 border-t border-hair">
              <div className="px-3 py-1 font-mono-num text-[10px] uppercase tracking-[0.12em] font-semibold text-ash">
                AppLedger Desks · appledger.us
              </div>
              <div className="space-y-0.5">
                {QUICK_ROUTES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => go(item.to)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-[5px] hover:bg-card-sub text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5 text-[13px] text-bone">
                        <Icon className="w-4 h-4 text-vermilion" />
                        <span className="text-snow font-medium">{item.label}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-ash">
                        <span>{item.hint}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
