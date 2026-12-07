import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bookmark,
  Compass,
  CreditCard,
  FileSpreadsheet,
  Flame,
  GitCompare,
  HelpCircle,
  Layers,
  Menu,
  MessageSquareText,
  Moon,
  Newspaper,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Wand2,
  X,
} from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import { CommandPalette } from './CommandPalette';

const NAV_GROUPS = [
  {
    heading: 'Market Desk',
    items: [
      { to: '/', label: 'Intelligence Desk', icon: Newspaper, end: true },
      { to: '/opportunities', label: 'Opportunity Finder', icon: Sparkles },
      { to: '/teardowns/scroll-the-bible-reviews', label: 'Bible App Teardown', icon: BookOpen },
      { to: '/charts', label: 'Live Store Charts', icon: Flame },
      { to: '/exploding', label: 'Category Ledger', icon: BarChart3 },
      { to: '/board', label: 'Wedge Matrix', icon: Compass },
    ],
  },
  {
    heading: 'Benchmarks & Creative',
    items: [
      { to: '/compare', label: 'Head-to-Head', icon: GitCompare },
      { to: '/ads', label: 'Paid Social Archive', icon: FileSpreadsheet },
      { to: '/screens/ux', label: 'Funnel Screens', icon: Smartphone },
      { to: '/studio', label: 'Brief Studio', icon: Wand2 },
    ],
  },
  {
    heading: 'Analyst Suite',
    items: [
      { to: '/local', label: 'Store X-Ray', icon: Layers },
      { to: '/assistant', label: 'Ask the Desk', icon: MessageSquareText },
      { to: '/analytics', label: 'Launch Funnel', icon: Activity },
      { to: '/mcp', label: 'MCP Protocol', icon: Terminal },
      { to: '/dashboard', label: 'Saved Ledger', icon: Bookmark },
      { to: '/billing', label: 'Billing & Plan', icon: CreditCard },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { followedIds, user, signOutDemo, ticker, theme, toggleTheme, subscription } = useAppMonkey();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between bg-graphite/95 backdrop-blur-xl border-r border-hair select-none overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Luminous Brand Masthead */}
        <div className="px-5 pt-4 pb-3.5 border-b border-hair shrink-0 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-8 w-36 h-28 rounded-full bg-vermilion/20 blur-2xl"
          />
          <Link to="/" className="relative flex items-center gap-3 group">
            <div className="relative shrink-0">
              <div className="absolute -inset-1 rounded-[8px] bg-gradient-to-tr from-vermilion via-cyan-400 to-emerald-400 opacity-55 blur-xs group-hover:opacity-90 transition-opacity" />
              <img
                src="/logo.svg"
                alt="AppLedger monogram"
                className="relative w-8.5 h-8.5 rounded-[6px] ring-1 ring-white/20"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-editorial text-[27px] leading-none text-snow tracking-tight">
                  AppLedger
                </span>
                <span className="px-1.5 py-0.5 rounded-[4px] bg-gain/15 border border-gain/35 font-mono-num text-[8.5px] font-bold uppercase tracking-wider text-gain">
                  LIVE
                </span>
              </div>
              <div className="font-mono-num text-[9.5px] uppercase tracking-[0.14em] text-ash mt-1">
                appledger.us · Store Radar
              </div>
            </div>
          </Link>
        </div>

        {/* Grouped Navigation Rail */}
        <nav aria-label="Workspace navigation" className="flex-1 min-h-0 px-3 py-3 space-y-3.5 overflow-y-auto no-scrollbar">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="px-2.5 mb-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ash/90">
                {group.heading}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `relative flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] text-[12.5px] font-medium transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-vermilion/20 via-vermilion/8 to-transparent text-snow font-semibold border border-vermilion/35 shadow-[0_0_20px_-6px_rgba(255,90,38,0.45)]'
                            : 'text-bone hover:text-snow hover:bg-card-sub/80 border border-transparent'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="inline-flex items-center gap-2.5 truncate">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-vermilion drop-shadow-[0_0_6px_rgba(255,90,38,0.7)]' : 'text-ash'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.to === '/opportunities' && (
                            <span className="font-mono-num text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-[3px] bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                              AI
                            </span>
                          )}
                          {item.to === '/dashboard' && followedIds.length > 0 && (
                            <span
                              className={`font-mono-num text-[10.5px] px-1.5 py-0.2 rounded-[3px] ${
                                isActive
                                  ? 'bg-vermilion text-white'
                                  : 'bg-card-sub text-snow border border-hair'
                              }`}
                            >
                              {followedIds.length}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Sidebar Bottom Dock: Paper / Night Toggle & User Account */}
      <div className="p-3.5 border-t border-hair space-y-2.5 bg-card-sub/45">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-[5px] bg-graphite border border-hair text-[12px] font-medium text-snow hover:border-hair-strong transition-colors cursor-pointer"
          >
            {theme === 'paper' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-ash" />
                <span>Night Ink</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber" />
                <span>Alabaster Paper</span>
              </>
            )}
          </button>

          <Link
            to="/help"
            title="Methodology & Notes"
            className="p-1.5 rounded-[5px] bg-graphite border border-hair text-ash hover:text-snow transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </Link>
        </div>

        {/* Live Subscription & Quota Meter Card */}
        {subscription && subscription.tier !== 'free' ? (
          <div className="rounded-[5px] bg-graphite border border-hair p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5 text-[11.5px]">
              <span className="font-semibold text-snow truncate">
                {subscription.tier === 'team' ? 'Research Team' : 'Desk Pro'}
              </span>
              <span
                className={`font-mono-num text-[9.5px] uppercase px-1.5 py-0.2 rounded-[3px] font-semibold ${
                  subscription.status === 'canceling'
                    ? 'bg-amber/15 text-amber'
                    : 'bg-gain/15 text-gain'
                }`}
              >
                {subscription.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-ash font-mono-num">
              <span>Unlimited X-Rays</span>
              <Link to="/billing" className="text-vermilion font-semibold hover:underline">
                Manage →
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-[5px] bg-graphite border border-hair p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono-num">
              <span className="font-semibold text-snow">Reader Free</span>
              <span className="text-ash">
                {Math.min(5, subscription?.usage.dossiersUsedToday ?? 2)}/5 X-Rays
              </span>
            </div>
            <div className="w-full h-1.5 rounded-[2px] bg-card-sub overflow-hidden">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    ((subscription?.usage.dossiersUsedToday ?? 2) / 5) * 100
                  )}%`,
                }}
                className="h-full bg-vermilion"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              {user ? (
                <button
                  type="button"
                  onClick={signOutDemo}
                  className="text-center py-1 rounded-[4px] bg-card-sub border border-hair text-[11.5px] font-medium text-bone hover:text-snow cursor-pointer"
                >
                  Sign out
                </button>
              ) : (
                <Link
                  to="/login"
                  className="text-center py-1 rounded-[4px] bg-card-sub border border-hair text-[11.5px] font-medium text-snow hover:border-hair-strong"
                >
                  Sign in
                </Link>
              )}
              <Link
                to="/upgrade"
                className="btn-flashy text-center py-1 rounded-[4px] text-[11.5px] font-semibold"
              >
                $1 Trial →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flashy-stage-bg text-snow">
      {/* Desktop Persistent Left Rail */}
      <aside className="hidden lg:block w-[242px] shrink-0 sticky top-0 h-screen z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Rail */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-[260px] h-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-3 z-10 p-1.5 rounded-[4px] bg-card-sub border border-hair text-snow"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Right Main Editorial Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Live Wire Ticker Strip */}
        {ticker.length > 0 && (
          <div
            aria-label="Live store wire"
            className="border-b border-hair bg-graphite/80 backdrop-blur-md px-4 py-1.5 overflow-hidden text-[11.5px] ticker-fade-mask"
          >
            <div className="animate-marquee flex items-center gap-8">
              {[...ticker, ...ticker].map((item, idx) => {
                const chipCls =
                  item.kind === 'AD SURGE'
                    ? 'bg-vermilion/15 border-vermilion/40 text-vermilion'
                    : item.kind === 'TECHCRUNCH' || item.kind === 'HACKER NEWS'
                    ? 'bg-cyan-400/15 border-cyan-400/35 text-cyan-300'
                    : 'bg-gain/15 border-gain/35 text-gain';
                const body = (
                  <span className="inline-flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono-num text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-[3px] border ${chipCls}`}
                    >
                      {item.kind === 'MOVING' ? '● WIRE' : item.kind}
                    </span>
                    <span className="text-snow font-medium">{item.label}</span>
                    {item.delta && (
                      <span className="font-mono-num font-semibold text-gain drop-shadow-[0_0_8px_rgba(16,245,160,0.4)]">
                        {item.delta}
                      </span>
                    )}
                  </span>
                );
                return item.appId ? (
                  <Link
                    key={`${item.id}-${idx}`}
                    to={`/apps/ios/${item.appId}`}
                    className="hover:underline shrink-0"
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={`${item.id}-${idx}`} className="shrink-0">
                    {body}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Top Architectural Command Bar */}
        <header className="sticky top-0 z-30 bg-obsidian/75 backdrop-blur-xl border-b border-hair px-4 sm:px-8 py-2.5">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 rounded-[5px] bg-graphite border border-hair text-snow"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Link to="/" className="lg:hidden font-editorial text-2xl text-snow">
                AppLedger
              </Link>
              <div className="hidden sm:flex items-center gap-2.5 font-mono-num text-[11px] uppercase tracking-[0.09em] text-bone">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gain opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gain" />
                </span>
                <span>iOS App Store + Google Play Live Telemetry</span>
              </div>
            </div>

            {/* Wide Architectural Search Trigger */}
            <div className="flex items-center gap-2.5 flex-1 max-w-md justify-end">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="w-full max-w-[340px] flex items-center justify-between gap-3 px-3 py-1.5 rounded-[6px] bg-graphite/90 border border-hair hover:border-vermilion/60 hover:shadow-[0_0_20px_-6px_rgba(255,90,38,0.4)] text-[12.5px] text-bone transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="w-3.5 h-3.5 text-vermilion shrink-0" />
                  <span className="truncate">Inspect any app, publisher, or wedge...</span>
                </span>
                <kbd className="font-mono-num text-[10.5px] px-1.5 py-0.5 rounded-[3px] bg-card-sub border border-hair text-snow shrink-0">
                  ⌘K
                </kbd>
              </button>

              <Link
                to="/upgrade"
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] btn-flashy text-[12px] font-semibold shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>$1 Pro Trial</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Desk Sheet */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 pb-20">
          {children}
        </main>

        {/* Editorial Colophon Footer */}
        <footer className="border-t border-hair bg-card-sub/50 py-6 px-4 sm:px-8">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-ash">
            <div>
              <strong className="font-editorial text-base text-snow mr-2">AppLedger · appledger.us</strong>
              Independent mobile app revenue &amp; download estimates, verified App Store review synthesis &amp; ad longevity archives. Revenue figures are modeled estimates, not actual publisher earnings.
            </div>
            <div className="flex flex-wrap items-center gap-5 font-medium">
              <Link to="/teardowns/scroll-the-bible-reviews" className="hover:text-snow transition-colors">
                Bible App Teardown
              </Link>
              <Link to="/analytics" className="hover:text-snow transition-colors">
                Launch Funnel
              </Link>
              <a href="/sitemap.xml" className="hover:text-snow transition-colors">
                Sitemap
              </a>
              <Link to="/help" className="hover:text-snow transition-colors">
                Methodology
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
