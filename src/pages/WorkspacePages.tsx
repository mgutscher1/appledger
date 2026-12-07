import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Play,
  Search,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord, NicheItem } from '../types/appmonkey';
import { formatUsd } from '../utils/format';

// 1. /screens/ux — Onboarding & Paywall UX Gallery
export const ScreensUxPage: React.FC = () => {
  const { apps } = useAppMonkey();
  const [stepFilter, setStepFilter] = useState<string>('ALL');

  const items = apps.slice(0, 10).flatMap((app) =>
    app.uxScreens
      .filter((s) => stepFilter === 'ALL' || s.stepType === stepFilter)
      .map((s) => ({ ...s, app }))
  );

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            SCREENS · ONBOARDING &amp; PAYWALLS
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            UX teardowns from high-converting subscription apps
          </h1>
        </div>
        <div className="inline-flex flex-wrap p-1 rounded-[5px] bg-graphite border border-hair">
          {['ALL', 'Onboarding', 'Paywall', 'Activation', 'Retention'].map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => setStepFilter(step)}
              className={`px-3.5 py-1 rounded-[5px] text-[12.5px] font-medium cursor-pointer ${
                stepFilter === step ? 'bg-snow text-obsidian font-semibold' : 'text-bone'
              }`}
            >
              {step}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((scr) => (
          <Link
            key={scr.id}
            to={`/apps/${scr.app.platform}/${scr.app.id}`}
            style={{ borderTop: `3px solid ${scr.accent}` }}
            className="rounded-[6px] bg-graphite border border-hair p-4 flex flex-col justify-between h-[250px] hover:border-hair-strong transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img src={scr.app.icon} alt={scr.app.name} className="w-6 h-6 rounded-[5px]" />
                <span className="text-[12px] font-semibold text-snow truncate">
                  {scr.app.name.split(':')[0]}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair font-mono-num text-[10px] text-bone">
                {scr.stepType}
              </span>
            </div>

            <div className="my-auto">
              <div className="font-head font-semibold text-[16px] text-snow mb-1.5">
                {scr.title}
              </div>
              <p className="text-[12.5px] text-bone leading-relaxed">{scr.caption}</p>
            </div>

            <div className="text-[11.5px] font-mono-num text-ash flex items-center justify-between pt-2 border-t border-hair">
              <span>{scr.app.revenueRangeLabel}</span>
              <span className="text-snow">Inspect →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

// 2. /studio — Creative Hook & Paywall Variant Studio
export const StudioPage: React.FC = () => {
  const { apps } = useAppMonkey();
  const [selectedAppId, setSelectedAppId] = useState('1528595748');
  const [angle, setAngle] = useState<'anti-doomscroll' | '66-day-reset' | 'timeline-trial'>(
    'anti-doomscroll'
  );

  const app = apps.find((a) => a.id === selectedAppId) || apps[0];

  const generatedVariants = app
    ? [
        {
          title: '9:16 Reels UGC Hook',
          badge: '0–3s Thumbstopper',
          script:
            angle === 'anti-doomscroll'
              ? `"POV: You replaced 12 minutes of morning doomscrolling with ${app.name.split(':')[0]} — and your streak is on Day 19."`
              : angle === '66-day-reset'
              ? `"21 days is a myth. Here is what my ${app.category.toLowerCase()} radar chart looked like after 66 days on ${app.name.split(':')[0]}."`
              : `"Before you buy any ${app.category.toLowerCase()} subscription, check how ${app.name.split(':')[0]} reminds you 48h before trial billing."`,
          metrics: `Modeled benchmark: ${app.longestAdDays}d survival in ${app.category}`,
        },
        {
          title: 'Onboarding Quiz Wedge',
          badge: '4-Step Funnel',
          script: `1. Current friction check → 2. Desired 30-day outcome → 3. Personalized daily time slot → 4. Instant visual plan preview before account wall.`,
          metrics: `Target trial start rate: 14% – 22% cold paid social`,
        },
        {
          title: 'Paywall Pricing Architecture',
          badge: 'LTV Anchor',
          script: `Default selected: ${
            app.iapTiers[1] || '$39.99 Annual'
          } (7-day free trial with Day-5 push reminder toggle) alongside ${
            app.iapTiers[0] || '$9.99 Monthly'
          }.`,
          metrics: `Benchmark gross band: ${app.revenueRangeLabel}`,
        },
      ]
    : [];

  return (
    <div className="space-y-6 pt-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
          STUDIO · CREATIVE &amp; PAYWALL SYNTHESIS
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
          Turn winning competitor signals into ready-to-shoot briefs
        </h1>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-[11.5px] text-ash uppercase font-semibold mb-1">
              Reference Winner App
            </label>
            <select
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              className="rounded-[5px] bg-card-sub border border-hair px-3.5 py-2 text-[13.5px] text-snow"
            >
              {apps.slice(0, 15).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.revenueRangeLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11.5px] text-ash uppercase font-semibold mb-1">
              Creative Angle
            </label>
            <div className="inline-flex p-1 rounded-[5px] bg-card-sub border border-hair">
              {(
                [
                  ['anti-doomscroll', 'Anti-Doomscroll Swap'],
                  ['66-day-reset', '66-Day Transformation'],
                  ['timeline-trial', 'Transparent Trial Hook'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAngle(k)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                    angle === k ? 'bg-snow text-obsidian font-semibold' : 'text-bone'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {generatedVariants.map((v) => (
            <div
              key={v.title}
              className="rounded-[5px] bg-card-sub border border-hair p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 font-head font-semibold text-snow text-[14.5px]">
                    <Wand2 className="w-3.5 h-3.5 text-gain" />
                    {v.title}
                  </span>
                  <span className="text-[10.5px] px-2 py-0.5 rounded-[5px] bg-white/10 text-bone">
                    {v.badge}
                  </span>
                </div>
                <p className="text-[13.5px] text-bone leading-relaxed">{v.script}</p>
              </div>
              <div className="pt-2 border-t border-hair font-mono-num text-[11.5px] text-gain">
                {v.metrics}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 3. /mcp — Interactive Live MCP Endpoint Playground & Guide
export const McpPage: React.FC = () => {
  const [selectedTool, setSelectedTool] = useState<
    | 'tools/list'
    | 'analyze_niche'
    | 'search_apps'
    | 'get_app_xray'
    | 'get_live_app_reviews'
    | 'get_live_top_charts'
    | 'compare_apps'
  >('get_live_app_reviews');
  const [argInput, setArgInput] = useState('1528595748');
  const [rpcOutput, setRpcOutput] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const mcpUrl = `${origin}/api/mcp`;

  const runLiveMcp = async () => {
    setRunning(true);
    try {
      const payload =
        selectedTool === 'tools/list'
          ? { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }
          : {
              jsonrpc: '2.0',
              id: 2,
              method: 'tools/call',
              params: {
                name: selectedTool,
                arguments:
                  selectedTool === 'analyze_niche'
                    ? { niche_slug: argInput }
                    : selectedTool === 'search_apps'
                    ? { query: argInput || 'habit' }
                    : selectedTool === 'get_app_xray' || selectedTool === 'get_live_app_reviews'
                    ? { app_id: argInput || '1528595748' }
                    : selectedTool === 'get_live_top_charts'
                    ? { feed: 'top-free' }
                    : { app_ids: ['6756558351', '1528595748'] },
              },
            };

      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setRpcOutput(JSON.stringify(json, null, 2));
    } catch (err) {
      setRpcOutput(JSON.stringify({ error: String(err) }, null, 2));
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runLiveMcp();
  }, []);

  return (
    <div className="space-y-6 pt-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
          MCP SERVER · LIVE JSON-RPC 2.0 ENDPOINT
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
          Connect Claude Code, Claude Desktop, or Cursor to AppLedger
        </h1>
        <p className="text-[14px] text-bone mt-1 max-w-2xl">
          Includes a live Streamable HTTP Model Context Protocol server at{' '}
          <code className="font-mono-num text-vermilion">/api/mcp</code>. Test live tool calls below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
          <div>
            <div className="text-[12px] text-ash uppercase font-semibold mb-1.5">
              Claude Code One-Liner
            </div>
            <div className="flex items-center justify-between gap-2 rounded-[5px] bg-obsidian border border-hair px-3.5 py-2.5">
              <code className="font-mono-num text-[12px] text-vermilion truncate">
                claude mcp add --transport http appledger {mcpUrl}
              </code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    `claude mcp add --transport http appledger ${mcpUrl}`
                  );
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="shrink-0 p-1.5 rounded-lg bg-card-sub border border-hair text-snow cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-gain" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[12px] text-ash uppercase font-semibold">
              Select MCP Method / Tool
            </label>
            <select
              value={selectedTool}
              onChange={(e) => {
                const val = e.target.value as typeof selectedTool;
                setSelectedTool(val);
                if (val === 'analyze_niche') setArgInput('glp1');
                if (val === 'search_apps') setArgInput('drama');
                if (val === 'get_app_xray') setArgInput('1528595748');
              }}
              className="w-full rounded-[5px] bg-card-sub border border-hair px-3.5 py-2.5 text-[13.5px] text-snow"
            >
              <option value="tools/list">tools/list (Discover All 6 Tools)</option>
              <option value="get_live_app_reviews">tools/call → get_live_app_reviews (Apple RSS)</option>
              <option value="get_live_top_charts">tools/call → get_live_top_charts (US Top Free)</option>
              <option value="get_app_xray">tools/call → get_app_xray (Hydrated Store Telemetry)</option>
              <option value="compare_apps">tools/call → compare_apps (Head-to-Head)</option>
              <option value="analyze_niche">tools/call → analyze_niche</option>
              <option value="search_apps">tools/call → search_apps</option>
            </select>
          </div>

          {(selectedTool === 'analyze_niche' ||
            selectedTool === 'search_apps' ||
            selectedTool === 'get_app_xray' ||
            selectedTool === 'get_live_app_reviews') && (
            <div className="space-y-1.5">
              <label className="block text-[12px] text-ash uppercase font-semibold">
                Tool Argument
              </label>
              <input
                type="text"
                value={argInput}
                onChange={(e) => setArgInput(e.target.value)}
                className="w-full rounded-[5px] bg-card-sub border border-hair px-3.5 py-2 font-mono-num text-[13px] text-snow"
              />
            </div>
          )}

          <button
            type="button"
            onClick={runLiveMcp}
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[5px] bg-snow text-obsidian text-[13.5px] font-semibold hover:bg-white cursor-pointer"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            <span>Execute Live POST /api/mcp</span>
          </button>
        </div>

        <div className="lg:col-span-7 rounded-[6px] bg-obsidian border border-hair p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between text-[12px] text-ash pb-3 mb-3 border-b border-hair">
            <span className="inline-flex items-center gap-1.5 font-mono-num text-gain">
              <Terminal className="w-4 h-4" />
              JSON-RPC 2.0 Response
            </span>
            <span className="font-mono-num">HTTP 200</span>
          </div>
          <pre className="font-mono-num text-[12px] text-bone overflow-x-auto max-h-[420px] leading-relaxed">
            {rpcOutput}
          </pre>
        </div>
      </div>
    </div>
  );
};

// 4. /local — AppXray Live Store Search (iOS via app-store-scraper + Android via Google Play)
export const AppXrayPage: React.FC = () => {
  const { apps, searchApps } = useAppMonkey();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialPlat =
    searchParams.get('platform') === 'ios'
      ? 'ios'
      : searchParams.get('platform') === 'android'
      ? 'android'
      : 'all';

  const [q, setQ] = useState(initialQ);
  const [market, setMarket] = useState<'all' | 'ios' | 'android'>(initialPlat);
  const [results, setResults] = useState<AppRecord[]>(apps.slice(0, 12));
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState('app-store-scraper (iOS) + Google Play (Android)');

  const runSearch = async (term: string, targetMarket: 'all' | 'ios' | 'android' = market) => {
    const trimmed = term.trim();
    if (!trimmed) {
      if (targetMarket === 'android') {
        setLoading(true);
        const res = await searchApps('finance fitness AI notes', 'android');
        setResults(res.results);
        setSource(res.source || 'Google Play (Android)');
        setLoading(false);
      } else if (targetMarket === 'all') {
        setLoading(true);
        const res = await searchApps('habit finance bible', 'all');
        setResults(res.results.length > 0 ? res.results : apps.slice(0, 12));
        setSource(res.source || 'app-store-scraper (iOS) + Google Play (Android)');
        setLoading(false);
      } else {
        setResults(apps.filter((a) => a.platform === 'ios').slice(0, 12));
        setSource('app-store-scraper (iOS) + Verified Ledger');
      }
      return;
    }
    setLoading(true);
    const res = await searchApps(trimmed, targetMarket);
    setResults(res.results);
    setSource(res.source);
    setLoading(false);
  };

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      if (!trimmed) {
        runSearch('', market);
      }
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      runSearch(trimmed, market);
      try {
        const sRes = await fetch(
          `/api/v1/apps/suggest?q=${encodeURIComponent(trimmed)}&platform=${market}`
        );
        if (sRes.ok && !cancelled) {
          const sj = await sRes.json();
          setSuggestions(Array.isArray(sj.suggestions) ? sj.suggestions.slice(0, 5) : []);
        }
      } catch {
        // ignore
      }
    }, 360);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, market]);

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gain mb-1">
            STORE X-RAY · LIVE iOS APP STORE &amp; GOOGLE PLAY INSPECTOR
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            X-Ray any live iOS or Android app in real time
          </h1>
          <p className="text-[14px] text-bone mt-1 max-w-2xl">
            Powered by <code className="font-mono-num text-snow">facundoolano/app-store-scraper</code> (Apple Storefront) &amp; <code className="font-mono-num text-snow">facundoolano/google-play-scraper</code> (Google Play). Search any app name, publisher, iOS Track ID, or Android package ID (e.g. Chime, Camino, Duolingo, <code className="font-mono-num">com.onedebit.chime</code>).
          </p>
        </div>

        {/* Market Switcher */}
        <div className="inline-flex p-1 rounded-[5px] bg-graphite border border-hair">
          {(
            [
              ['all', 'All Markets'],
              ['ios', 'iOS App Store'],
              ['android', 'Google Play (Android)'],
            ] as const
          ).map(([mKey, mLabel]) => (
            <button
              key={mKey}
              type="button"
              onClick={() => {
                setMarket(mKey);
                const nextParams: Record<string, string> = { platform: mKey };
                if (q.trim()) nextParams.q = q.trim();
                setSearchParams(nextParams);
              }}
              className={`px-3.5 py-1.5 rounded-[4px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                market === mKey ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
              }`}
            >
              {mLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(q, market);
          }}
          className="flex items-center gap-2 max-w-2xl bg-graphite border-2 border-snow focus-within:border-vermilion rounded-[5px] pl-4 pr-2 py-1.5"
        >
          <Search className="w-4 h-4 text-ash shrink-0" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search iOS & Android markets (e.g. Chime, Camino, Spotify, com.onedebit.chime)..."
            className="flex-1 bg-transparent text-[14px] text-snow placeholder:text-ash focus:outline-none"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-gain shrink-0" />}
          <button
            type="submit"
            className="px-4 py-2 rounded-[4px] bg-snow text-obsidian text-[13px] font-semibold cursor-pointer"
          >
            {loading ? 'Scanning...' : 'Run X-Ray'}
          </button>
        </form>

        {/* Quick Live Store Query Chips / Autocomplete Hints */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <span className="font-mono-num text-ash mr-1">
            {suggestions.length > 0 ? 'Store Hints:' : 'Try Live Search:'}
          </span>
          {(suggestions.length > 0
            ? suggestions
            : ['Chime', 'Camino', 'Scroll The Bible', 'Duolingo', 'Spotify', 'com.finch.finch']
          ).map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => setQ(hint)}
              className="px-2.5 py-0.5 rounded-[4px] bg-card-sub border border-hair text-bone hover:text-snow hover:border-hair-strong cursor-pointer"
            >
              {hint}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num text-ash">
        <div>
          Live Feed: <span className="text-gain font-semibold">● {source}</span> · Showing{' '}
          {results.length} apps
        </div>
        <div>Revenue &amp; download ranges are modeled estimates, not actual earnings</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map((app) => (
          <Link
            key={`${app.platform}-${app.id}`}
            to={`/apps/${app.platform}/${app.id}`}
            className="rounded-[6px] bg-graphite border border-hair p-4 hover:border-hair-strong transition-colors flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <img
                src={app.icon}
                alt={app.name}
                className="w-13 h-13 rounded-[8px] border border-hair object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span
                    className={`px-1.5 py-0.2 rounded-[3px] font-mono-num text-[9.5px] font-bold uppercase ${
                      app.platform === 'android'
                        ? 'bg-emerald-500/15 text-gain border border-emerald-500/30'
                        : 'bg-card-sub text-snow border border-hair'
                    }`}
                  >
                    {app.platform === 'android' ? 'ANDROID · PLAY' : 'iOS · APP STORE'}
                  </span>
                  <span className="font-mono-num text-[10px] text-ash truncate max-w-[130px]">
                    {app.id}
                  </span>
                </div>
                <div className="font-head font-semibold text-snow truncate">{app.name}</div>
                <div className="text-[12px] text-ash truncate">
                  {app.developer} · {app.category}
                </div>
                <div className="font-mono-num text-[11.5px] text-amber mt-1 flex flex-wrap items-center gap-2">
                  <span>
                    {app.rating.toFixed(2)} ★ ({app.ratingCount.toLocaleString()})
                  </span>
                  {app.installsLabel && (
                    <span className="text-gain text-[10.5px]">· {app.installsLabel} installs</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-hair flex items-center justify-between text-[12.5px]">
              <div>
                <div className="text-[10.5px] text-ash">Modeled Revenue (Estimate)</div>
                <div className="font-mono-num font-semibold text-snow">{app.revenueRangeLabel}</div>
              </div>
              <span className="text-snow font-medium inline-flex items-center gap-1">
                <span>Live Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

// 5. /assistant — Ask AppMonkey Conversational Analyst
export const AssistantPage: React.FC = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      text: string;
      apps?: AppRecord[];
      niches?: NicheItem[];
      toolCalled?: string;
    }>
  >([
    {
      role: 'assistant',
      text: 'Ask me about any iOS/Android app, uncrowded Early Bird niches, weekly revenue movers, or competitor Meta ads.',
    },
  ]);

  const ask = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/assistant/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer || 'Here are the matching store signals.',
          apps: data.apps,
          niches: data.niches,
          toolCalled: data.toolCalled,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Could not reach intelligence server.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pt-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
          ASK THE DESK · AI STORE ANALYST
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
          Query revenue models, niches &amp; ads in plain English
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          'Show me early gap niches with high median earnings',
          'Which mid-sized apps are growing fastest this week?',
          'Compare Habit & self-care apps and Finch numbers',
          'Break down Short dramas revenue and ad counts',
        ].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => ask(chip)}
            className="px-3.5 py-1.5 rounded-[5px] bg-graphite border border-hair text-[12.5px] text-bone hover:text-snow hover:border-hair-strong cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair p-4 sm:p-6 space-y-4 min-h-[380px]">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-[6px] p-4 ${
              m.role === 'user'
                ? 'bg-snow text-obsidian ml-auto max-w-xl font-medium text-[14px]'
                : 'bg-card-sub border border-hair text-bone space-y-3'
            }`}
          >
            {m.toolCalled && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] bg-emerald-500/15 font-mono-num text-[11px] text-gain">
                <Sparkles className="w-3 h-3" />
                <span>mcp.{m.toolCalled}()</span>
              </div>
            )}
            <div className="text-[13.5px] leading-relaxed whitespace-pre-line">{m.text}</div>

            {m.apps && m.apps.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {m.apps.map((a) => (
                  <Link
                    key={a.id}
                    to={`/apps/${a.platform}/${a.id}`}
                    className="flex items-center gap-3 rounded-[5px] bg-obsidian border border-hair p-2.5 hover:border-hair-strong"
                  >
                    <img src={a.icon} alt={a.name} className="w-9 h-9 rounded-lg" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-snow truncate">{a.name}</div>
                      <div className="font-mono-num text-[11.5px] text-gain">
                        {a.revenueRangeLabel}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="inline-flex items-center gap-2 text-[13px] text-ash">
            <Loader2 className="w-4 h-4 animate-spin text-gain" />
            <span>Querying AppLedger telemetry...</span>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-center gap-2 rounded-[5px] bg-graphite border border-hair pl-4 pr-2 py-1.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about any app, niche concentration, or Meta ad strategy..."
          className="flex-1 bg-transparent text-[14px] text-snow placeholder:text-ash focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[5px] bg-snow text-obsidian text-[13px] font-semibold cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
};

// 6. /dashboard — My Apps Watchlist
export const DashboardPage: React.FC = () => {
  const { apps, followedIds, toggleFollow } = useAppMonkey();
  const trackedApps = followedIds
    .map((id) => apps.find((a) => a.id === id))
    .filter((a): a is AppRecord => Boolean(a));

  const combinedMidRev = trackedApps.reduce((acc, a) => acc + a.revenueMid, 0);

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            MY APPS · COMPETITOR WATCHLIST
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Tracked apps &amp; weekly alerts ({trackedApps.length})
          </h1>
        </div>
        <div className="rounded-[5px] bg-graphite border border-hair px-4 py-2.5 text-right">
          <div className="text-[11px] text-ash">Combined Watchlist Run Rate</div>
          <div className="font-mono-num text-lg font-semibold text-gain">
            {formatUsd(combinedMidRev)} / mo
          </div>
        </div>
      </div>

      {trackedApps.length === 0 ? (
        <div className="rounded-[6px] bg-graphite border border-hair p-10 text-center space-y-3">
          <BookmarkCheck className="w-8 h-8 text-ash mx-auto" />
          <div className="font-head text-lg font-semibold text-snow">No apps followed yet</div>
          <p className="text-[13.5px] text-ash">
            Click Follow on any app dossier or Ad Library card to track its 7d velocity and new Meta ads here.
          </p>
          <Link
            to="/local"
            className="inline-flex px-4 py-2 rounded-[5px] bg-snow text-obsidian text-[13px] font-semibold"
          >
            Browse Apps
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trackedApps.map((app) => (
            <div
              key={app.id}
              className="rounded-[6px] bg-graphite border border-hair p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <Link to={`/apps/${app.platform}/${app.id}`} className="flex items-center gap-3 min-w-0">
                  <img src={app.icon} alt={app.name} className="w-12 h-12 rounded-[5px] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-head font-semibold text-snow hover:underline truncate">
                      {app.name}
                    </div>
                    <div className="text-[12px] text-ash truncate">{app.developer}</div>
                  </div>
                </Link>
                <button
                  type="button"
                  title="Remove from watchlist"
                  onClick={() => toggleFollow(app.id)}
                  className="p-1.5 rounded-lg text-ash hover:text-loss cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                <div className="rounded-[5px] bg-card-sub border border-hair p-3">
                  <div className="text-ash text-[11px]">Revenue Band</div>
                  <div className="font-mono-num font-semibold text-snow mt-0.5">
                    {app.revenueRangeLabel}
                  </div>
                </div>
                <div className="rounded-[5px] bg-card-sub border border-hair p-3">
                  <div className="text-ash text-[11px]">7d Delta &amp; Ads</div>
                  <div className="font-mono-num font-semibold text-gain mt-0.5">
                    +{app.delta7dPct}% · {app.adsCount} ads
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 7. /login, /register, /upgrade, /help
export const AuthPage: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const { signInDemo } = useAppMonkey();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('482910');

  const completeSignIn = (targetEmail: string) => {
    signInDemo(targetEmail || 'founder@indie.dev');
    navigate('/dashboard');
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <div className="rounded-[6px] bg-graphite border border-hair p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="AppLedger" className="w-8 h-8 rounded-[5px]" />
          <span className="font-editorial text-2xl text-snow">AppLedger</span>
        </div>

        <div>
          <h1 className="font-editorial text-3xl text-snow">
            {mode === 'login' ? 'Sign in to AppLedger' : 'Create your AppLedger account'}
          </h1>
          <p className="text-[13.5px] text-bone mt-1">
            No password. We email you a 6-digit code, and the same step creates your account if you are new.
          </p>
        </div>

        <button
          type="button"
          onClick={() => completeSignIn('builder@gmail.com')}
          className="w-full py-2.5 px-4 rounded-[5px] bg-snow text-obsidian font-semibold text-[13.5px] hover:bg-white transition-colors cursor-pointer"
        >
          Continue with Google (Instant Demo)
        </button>

        <div className="flex items-center gap-3 text-[11.5px] text-ash">
          <div className="h-px flex-1 bg-hair" />
          <span>OR MAGIC EMAIL CODE</span>
          <div className="h-px flex-1 bg-hair" />
        </div>

        {!codeSent ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCodeSent(true);
            }}
            className="space-y-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full rounded-[5px] bg-obsidian border border-hair px-4 py-2.5 text-[14px] text-snow placeholder:text-ash"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-[5px] bg-card-sub border border-hair-strong text-snow text-[13.5px] font-semibold hover:bg-card-hover cursor-pointer"
            >
              Email me a login code
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              completeSignIn(email);
            }}
            className="space-y-3"
          >
            <div className="text-[12.5px] text-gain">
              Demo code pre-filled for <strong>{email}</strong>:
            </div>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-[5px] bg-obsidian border border-hair px-4 py-2.5 font-mono-num text-center tracking-[0.3em] text-lg text-snow"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-[5px] bg-snow text-obsidian text-[13.5px] font-semibold cursor-pointer"
            >
              Verify &amp; Enter Workspace
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const UpgradePage: React.FC = () => {
  const { signInDemo } = useAppMonkey();
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gain">
          PRICING · WHOP CHECKOUT FLOW
        </div>
        <h1 className="font-head text-3xl font-semibold text-snow">
          Start with a $1 trial. Full store &amp; MCP access.
        </h1>
        <p className="text-[14px] text-bone">
          Every category, Early Bird niche board, Meta Ad Model, and Claude/ChatGPT MCP connector unlocked.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
          <div className="font-head text-lg font-semibold text-snow">7-Day Trial</div>
          <div className="font-mono-num text-3xl font-semibold text-snow">
            $1 <span className="text-sm font-normal text-ash">for 7 days</span>
          </div>
          <ul className="space-y-2 text-[13.5px] text-bone">
            <li>✓ Unlimited iOS &amp; Android app dossiers</li>
            <li>✓ Early Bird niche gap finder &amp; concentration stats</li>
            <li>✓ Active Meta Ad Library &amp; Ad Model blueprints</li>
            <li>✓ Live HTTP MCP Server for Claude &amp; ChatGPT</li>
          </ul>
          <button
            type="button"
            onClick={() => {
              signInDemo('pro@appledger.us', 'Indie Pro');
              navigate('/dashboard');
            }}
            className="w-full py-2.5 rounded-[5px] bg-snow text-obsidian font-semibold text-[13.5px] cursor-pointer"
          >
            Activate Demo Pro ($0 in Clone)
          </button>
        </div>

        <div className="rounded-[6px] bg-graphite border border-emerald-400/35 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-head text-lg font-semibold text-snow">Builder Full Access</span>
            <span className="px-2.5 py-0.5 rounded-[5px] bg-emerald-500/15 text-gain text-[11px] font-semibold">
              MOST POPULAR
            </span>
          </div>
          <div className="font-mono-num text-3xl font-semibold text-snow">
            $39 <span className="text-sm font-normal text-ash">/ month after trial</span>
          </div>
          <ul className="space-y-2 text-[13.5px] text-bone">
            <li>✓ Everything in Trial + unlimited MCP tool calls</li>
            <li>✓ Studio UGC script &amp; paywall synthesis</li>
            <li>✓ Daily watchlist mover alerts</li>
            <li>✓ Cancel in one click anytime</li>
          </ul>
          <button
            type="button"
            onClick={() => {
              signInDemo('founder@appledger.us', 'Studio Builder');
              navigate('/mcp');
            }}
            className="w-full py-2.5 rounded-[5px] bg-emerald-400 text-obsidian font-semibold text-[13.5px] cursor-pointer"
          >
            Unlock Full Builder Mode
          </button>
        </div>
      </div>
    </div>
  );
};

export const HelpPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = [
    {
      q: 'How are AppLedger revenue and download bands modeled?',
      a: 'AppLedger combines public store rating velocity, chart rank curves, localized storefront presence, IAP pricing tiers, and category LTV benchmarks to produce low–high confidence bands rather than false single-point precision.',
    },
    {
      q: 'How do I connect AppLedger to Claude or Claude Code?',
      a: 'Visit the MCP Protocol desk and copy your HTTP MCP URL (`/api/mcp`), or run `claude mcp add --transport http appledger https://appledger.us/api/mcp` directly in your terminal.',
    },
    {
      q: 'Why focus on ads running 60+ days in the Meta Ad Library?',
      a: 'Paid social teams kill unprofitable creatives within 7–14 days. Any creative continuously funded for 60–200+ days is almost certainly clearing Day-7/Day-30 ROAS targets.',
    },
    {
      q: 'Can I search apps that are not in the curated homepage niches?',
      a: 'Yes! Both the homepage hero search bar and AppXray (`/local`) query Apple’s live iTunes Store API on the fly and run our revenue & download signal estimator automatically.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-6">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
          HELP &amp; METHODOLOGY
        </div>
        <h1 className="font-head text-2xl sm:text-3xl font-semibold text-snow">
          Frequently asked questions &amp; data methodology
        </h1>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair divide-y divide-hair">
        {faqs.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-head font-semibold text-[15.5px] text-snow">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-ash transition-transform ${open ? 'rotate-180' : ''}`}
                />
              </button>
              {open && (
                <p className="mt-3 text-[13.5px] text-bone leading-relaxed">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
