import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppRecord,
  BillingInterval,
  CategoryMarketItem,
  NicheItem,
  PlanTier,
  SubscriptionAccount,
  TickerItem,
} from '../types/appmonkey';

interface DemoUser {
  email: string;
  name: string;
  plan: string;
}

interface CheckoutPayload {
  tier: 'pro' | 'team';
  interval: BillingInterval;
  withTrial?: boolean;
  email?: string;
  name?: string;
  cardLast4?: string;
  promoCode?: string;
}

interface AppMonkeyContextValue {
  apps: AppRecord[];
  categories: CategoryMarketItem[];
  niches: NicheItem[];
  ticker: TickerItem[];
  loading: boolean;
  followedIds: string[];
  toggleFollow: (appId: string) => void;
  isFollowed: (appId: string) => boolean;
  user: DemoUser | null;
  signInDemo: (email: string, name?: string) => void;
  signOutDemo: () => void;
  theme: 'paper' | 'night';
  toggleTheme: () => void;
  subscription: SubscriptionAccount | null;
  setSubscription: React.Dispatch<React.SetStateAction<SubscriptionAccount | null>>;
  refreshSubscription: () => Promise<void>;
  checkoutSubscription: (
    payload: CheckoutPayload
  ) => Promise<{
    mode: 'stripe' | 'embedded';
    checkoutUrl?: string;
    portalUrl?: string;
    account: SubscriptionAccount;
  }>;
  confirmStripeSession: (
    sessionId: string
  ) => Promise<{ verified: boolean; pendingWebhook?: boolean; account?: SubscriptionAccount }>;
  syncSubscriptionByEmail: (
    email: string
  ) => Promise<{ matched: boolean; account?: SubscriptionAccount }>;
  openStripeBillingPortal: () => Promise<void>;
  changeSubscriptionPlan: (tier: PlanTier, interval: BillingInterval) => Promise<void>;
  cancelSubscription: () => Promise<void>;
  resumeSubscription: () => Promise<void>;
  rotateMcpKey: () => Promise<void>;
  recordBriefExport: () => Promise<void>;
  searchApps: (
    query: string,
    platform?: 'all' | 'ios' | 'android'
  ) => Promise<{ results: AppRecord[]; source: string }>;
  hydrateIosFromBrowser: (trackId: string) => Promise<AppRecord | null>;
  registerAppInState: (app: AppRecord) => void;
}

const AppMonkeyContext = createContext<AppMonkeyContextValue | null>(null);

const FOLLOW_STORAGE_KEY = 'appledger_followed_ids_v1';
const USER_STORAGE_KEY = 'appledger_demo_user_v1';
const THEME_STORAGE_KEY = 'appledger_theme_v2';

export const AppMonkeyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [categories, setCategories] = useState<CategoryMarketItem[]>([]);
  const [niches, setNiches] = useState<NicheItem[]>([]);
  const [ticker, setTicker] = useState<TickerItem[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const [followedIds, setFollowedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FOLLOW_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        return parsed.map((id) =>
          id === '6499018231' ? '6756558351' : id === '6504882109' ? '6499510249' : id
        );
      }
      return ['6756558351', '1528595748', '1459319842'];
    } catch {
      return ['6756558351', '1528595748', '1459319842'];
    }
  });

  const [user, setUser] = useState<DemoUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [theme, setTheme] = useState<'paper' | 'night'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'paper' ? 'paper' : 'night';
    } catch {
      return 'night';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('night');
    } else {
      root.classList.remove('night');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'paper' ? 'night' : 'paper'));

  useEffect(() => {
    let active = true;
    fetch('/api/v1/public/bootstrap')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setApps(data.apps || []);
        setCategories(data.categories || []);
        setNiches(data.niches || []);
        setTicker(data.ticker || []);
        if (data.subscription) setSubscription(data.subscription);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshSubscription = async () => {
    try {
      const res = await fetch('/api/v1/billing/status');
      if (res.ok) {
        const data = await res.json();
        if (data.account) setSubscription(data.account);
      }
    } catch {
      // ignore
    }
  };

  const checkoutSubscription = async (payload: CheckoutPayload) => {
    const res = await fetch('/api/v1/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.account && data.mode !== 'stripe') {
      setSubscription(data.account);
      signInDemo(
        data.account.email,
        data.account.name,
        data.account.tier === 'team' ? 'Research Team' : 'Desk Pro'
      );
    }
    return data as {
      mode: 'stripe' | 'embedded';
      checkoutUrl?: string;
      portalUrl?: string;
      account: SubscriptionAccount;
    };
  };

  const confirmStripeSession = async (sessionId: string) => {
    const res = await fetch('/api/v1/billing/confirm-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    const data = (await res.json()) as {
      verified: boolean;
      pendingWebhook?: boolean;
      account?: SubscriptionAccount;
    };
    if (data.verified && data.account) {
      setSubscription(data.account);
      signInDemo(
        data.account.email,
        data.account.name,
        data.account.tier === 'team' ? 'Research Team' : 'Desk Pro'
      );
    }
    return data;
  };

  const syncSubscriptionByEmail = async (email: string) => {
    const res = await fetch('/api/v1/billing/sync-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json()) as { matched: boolean; account?: SubscriptionAccount };
    if (data.matched && data.account) {
      setSubscription(data.account);
      signInDemo(
        data.account.email,
        data.account.name,
        data.account.tier === 'team' ? 'Research Team' : 'Desk Pro'
      );
    }
    return data;
  };

  const openStripeBillingPortal = async () => {
    try {
      const res = await fetch('/api/v1/billing/portal', { method: 'POST' });
      const data = (await res.json()) as { portalUrl?: string };
      if (data.portalUrl) {
        window.location.href = data.portalUrl;
        return;
      }
    } catch {
      // fall back to account portal url
    }
    if (subscription?.stripePortalUrl) {
      window.location.href = subscription.stripePortalUrl;
    }
  };

  const changeSubscriptionPlan = async (tier: PlanTier, interval: BillingInterval) => {
    const res = await fetch('/api/v1/billing/change-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier, interval }),
    });
    const data = await res.json();
    if (data.account) setSubscription(data.account);
  };

  const cancelSubscription = async () => {
    const res = await fetch('/api/v1/billing/cancel', { method: 'POST' });
    const data = await res.json();
    if (data.account) setSubscription(data.account);
  };

  const resumeSubscription = async () => {
    const res = await fetch('/api/v1/billing/resume', { method: 'POST' });
    const data = await res.json();
    if (data.account) setSubscription(data.account);
  };

  const rotateMcpKey = async () => {
    const res = await fetch('/api/v1/billing/rotate-key', { method: 'POST' });
    const data = await res.json();
    if (data.account) setSubscription(data.account);
  };

  const recordBriefExport = async () => {
    const res = await fetch('/api/v1/billing/record-export', { method: 'POST' });
    const data = await res.json();
    if (data.account) setSubscription(data.account);
  };

  const toggleFollow = (appId: string) => {
    setFollowedIds((prev) => {
      const next = prev.includes(appId) ? prev.filter((id) => id !== appId) : [appId, ...prev];
      try {
        localStorage.setItem(FOLLOW_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isFollowed = (appId: string) => followedIds.includes(appId);

  const signInDemo = (email: string, name?: string, planLabel = 'Desk Pro') => {
    const u: DemoUser = {
      email,
      name: name || email.split('@')[0] || 'Builder',
      plan: planLabel,
    };
    setUser(u);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
    } catch {
      // ignore
    }
  };

  const signOutDemo = () => {
    setUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const registerAppInState = (incoming: AppRecord) => {
    setApps((prev) => {
      if (prev.some((a) => a.id === incoming.id && a.platform === incoming.platform)) {
        return prev.map((a) =>
          a.id === incoming.id && a.platform === incoming.platform ? incoming : a
        );
      }
      return [...prev, incoming];
    });
  };

  const cacheItunesRawOnServer = async (rawItems: unknown[]): Promise<AppRecord[]> => {
    if (!rawItems.length) return [];
    try {
      const res = await fetch('/api/v1/apps/cache-itunes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: rawItems }),
      });
      if (res.ok) {
        const j = await res.json();
        return Array.isArray(j.results) ? (j.results as AppRecord[]) : [];
      }
    } catch {
      // ignore
    }
    return [];
  };

  const hydrateIosFromBrowser = async (trackId: string): Promise<AppRecord | null> => {
    if (!/^\d+$/.test(trackId)) return null;
    try {
      const r = await fetch(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(trackId)}&country=us&entity=software`
      );
      if (!r.ok) return null;
      const data = await r.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const mapped = await cacheItunesRawOnServer(data.results.slice(0, 1));
        if (mapped[0]) {
          registerAppInState(mapped[0]);
          return mapped[0];
        }
      }
    } catch {
      // ignore
    }
    return null;
  };

  const searchApps = async (
    query: string,
    platform: 'all' | 'ios' | 'android' = 'all'
  ): Promise<{ results: AppRecord[]; source: string }> => {
    const res = await fetch(
      `/api/v1/apps/search?q=${encodeURIComponent(query)}&platform=${platform}`
    );
    if (!res.ok) return { results: [], source: 'error' };
    const data = (await res.json()) as {
      results: AppRecord[];
      source: string;
      iosLiveCount?: number;
      androidLiveCount?: number;
      iosFallbackIds?: string[];
    };

    let finalResults = Array.isArray(data.results) ? data.results : [];
    let finalSource = data.source || 'live';

    // Resilient browser-direct iTunes hydration (ACAO: *) if Worker shared IP hit Apple 429 on lookup
    const trimmed = query.trim();
    if ((platform === 'all' || platform === 'ios') && trimmed.length >= 2) {
      if (Array.isArray(data.iosFallbackIds) && data.iosFallbackIds.length > 0) {
        try {
          const r = await fetch(
            `https://itunes.apple.com/lookup?id=${data.iosFallbackIds
              .slice(0, 10)
              .join(',')}&country=us&entity=software`
          );
          if (r.ok) {
            const lj = await r.json();
            if (Array.isArray(lj.results) && lj.results.length > 0) {
              const hydratedIos = await cacheItunesRawOnServer(lj.results);
              if (hydratedIos.length > 0) {
                const seen = new Set(finalResults.map((a) => `${a.platform}:${a.id}`));
                const merged: AppRecord[] = [];
                const androidOnly = finalResults.filter((a) => a.platform === 'android');
                const others = finalResults.filter((a) => a.platform !== 'android');
                const maxL = Math.max(hydratedIos.length, androidOnly.length);
                for (let i = 0; i < maxL; i++) {
                  if (hydratedIos[i]) merged.push(hydratedIos[i]);
                  if (androidOnly[i]) merged.push(androidOnly[i]);
                }
                for (const o of others) {
                  if (!seen.has(`${o.platform}:${o.id}`) || !merged.some((m) => m.id === o.id)) {
                    merged.push(o);
                  }
                }
                finalResults = merged.slice(0, 18);
                finalSource =
                  platform === 'ios'
                    ? 'app-store-scraper (iOS)'
                    : 'app-store-scraper (iOS) + Google Play (Android)';
              }
            }
          }
        } catch {
          // ignore
        }
      } else if ((data.iosLiveCount ?? 0) === 0) {
        try {
          const r = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(
              trimmed
            )}&entity=software&country=us&limit=8`
          );
          if (r.ok) {
            const sj = await r.json();
            if (Array.isArray(sj.results) && sj.results.length > 0) {
              const hydratedIos = await cacheItunesRawOnServer(sj.results);
              if (hydratedIos.length > 0) {
                const androidOnly = finalResults.filter((a) => a.platform === 'android');
                const merged: AppRecord[] = [];
                const maxL = Math.max(hydratedIos.length, androidOnly.length);
                for (let i = 0; i < maxL; i++) {
                  if (hydratedIos[i]) merged.push(hydratedIos[i]);
                  if (androidOnly[i]) merged.push(androidOnly[i]);
                }
                finalResults = merged.slice(0, 18);
                finalSource =
                  androidOnly.length > 0
                    ? 'Apple Storefront (iOS) + Google Play (Android)'
                    : 'Apple Storefront (iOS)';
              }
            }
          }
        } catch {
          // ignore
        }
      }
    }

    if (finalResults.length > 0) {
      setApps((prev) => {
        const map = new Map(prev.map((a) => [`${a.platform}:${a.id}`, a]));
        for (const item of finalResults) {
          map.set(`${item.platform}:${item.id}`, item);
        }
        return Array.from(map.values());
      });
    }

    return { results: finalResults, source: finalSource };
  };

  const value = useMemo(
    () => ({
      apps,
      categories,
      niches,
      ticker,
      loading,
      followedIds,
      toggleFollow,
      isFollowed,
      user,
      signInDemo,
      signOutDemo,
      theme,
      toggleTheme,
      subscription,
      setSubscription,
      refreshSubscription,
      checkoutSubscription,
      confirmStripeSession,
      syncSubscriptionByEmail,
      openStripeBillingPortal,
      changeSubscriptionPlan,
      cancelSubscription,
      resumeSubscription,
      rotateMcpKey,
      recordBriefExport,
      searchApps,
      hydrateIosFromBrowser,
      registerAppInState,
    }),
    [apps, categories, niches, ticker, loading, followedIds, user, theme, subscription]
  );

  return <AppMonkeyContext.Provider value={value}>{children}</AppMonkeyContext.Provider>;
};

export function useAppMonkey() {
  const ctx = useContext(AppMonkeyContext);
  if (!ctx) throw new Error('useAppMonkey must be used inside AppMonkeyProvider');
  return ctx;
}
