import { useEffect } from 'react';

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
}

export function useDocumentSeo({ title, description, canonicalPath }: SeoConfig) {
  useEffect(() => {
    document.title = title;

    const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = `https://appledger.us${cleanPath}`;

    let descTag = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    descTag.setAttribute('content', description);

    let canonicalTag = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalTag) {
      canonicalTag = document.createElement('link');
      canonicalTag.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalTag);
    }
    canonicalTag.setAttribute('href', canonicalUrl);

    const setOg = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    setOg('og:title', title);
    setOg('og:description', description);
    setOg('og:url', canonicalUrl);
  }, [title, description, canonicalPath]);
}

const UTM_STORAGE_KEY = 'appledger_first_touch_source_v1';

export function captureAttributionSource(): string {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim().toLowerCase();
    const utmCampaign = params.get('utm_campaign')?.trim().toLowerCase();
    if (utmSource) {
      const label = utmCampaign ? `${utmSource} (${utmCampaign})` : utmSource;
      sessionStorage.setItem(UTM_STORAGE_KEY, label);
      return label;
    }
    const existing = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (existing) return existing;

    if (document.referrer) {
      try {
        const refHost = new URL(document.referrer).hostname.replace(/^www\./, '').toLowerCase();
        if (refHost && !refHost.includes('appledger.us') && !refHost.includes('workers.dev')) {
          sessionStorage.setItem(UTM_STORAGE_KEY, refHost);
          return refHost;
        }
      } catch {
        // ignore malformed referrer
      }
    }
  } catch {
    // ignore storage restrictions
  }
  return 'direct';
}

const sentEventKeys = new Set<string>();

export function trackFunnelEvent(
  eventType: 'report_visit' | 'comparison_start' | 'trial_signup',
  meta: {
    appId?: string;
    appName?: string;
    comparedIds?: string;
    tier?: string;
    withTrial?: boolean;
    dedupeKey?: string;
  } = {}
): void {
  if (typeof window === 'undefined') return;
  const key = meta.dedupeKey || `${eventType}:${meta.appId || meta.comparedIds || meta.tier || 'now'}`;
  if (meta.dedupeKey && sentEventKeys.has(key)) return;
  if (meta.dedupeKey) sentEventKeys.add(key);

  const source = captureAttributionSource();
  const payload = {
    eventType,
    source,
    path: window.location.pathname,
    appId: meta.appId,
    appName: meta.appName,
    comparedIds: meta.comparedIds,
    tier: meta.tier,
    withTrial: meta.withTrial,
  };

  fetch('/api/v1/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // non-blocking telemetry
  });
}
