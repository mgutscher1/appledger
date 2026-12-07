import type { BillingInterval } from '../src/types/appmonkey.ts';

/**
 * Live Stripe Catalog & Hosted Checkout Configuration for AppLedger (appledger.us)
 * Connected Stripe Account: Promptattack (acct_1URCRtR9U9IrgAUI, Live Mode)
 * Note: Only public Stripe object IDs and hosted URLs live here — secrets stay in Worker env.
 */
export const STRIPE_LIVE_ACCOUNT_ID = 'acct_1URCRtR9U9IrgAUI';

export const STRIPE_LIVE_PORTAL_URL =
  'https://billing.stripe.com/p/login/dRmaEZ1JYgONgxk9IX3ZK00';

export const STRIPE_LIVE_PRODUCTS = {
  pro: 'prod_VlhiZCMsZWi6Er',
  team: 'prod_Vlhieuh3Qdoi8n',
  trialActivation: 'prod_VlhiMuK5HpL4E3',
} as const;

export const STRIPE_LIVE_PRICES = {
  proMonthly: 'price_1UkAKLR9U9IrgAUIneBbYxmS', // $39.00 / month
  proAnnual: 'price_1UkAKMR9U9IrgAUIxHAVZgJD', // $348.00 / year ($29/mo)
  teamMonthly: 'price_1UkAKMR9U9IrgAUIdiqxym9q', // $119.00 / month
  teamAnnual: 'price_1UkAKNR9U9IrgAUIGhEnc8R1', // $1,068.00 / year ($89/mo)
  trialActivationUsd1: 'price_1UkAJOR9U9IrgAUIRT6PgWii', // $1.00 one-time + 7-day trial
} as const;

export const STRIPE_LIVE_PAYMENT_LINKS = {
  pro_monthly_trial: 'https://buy.stripe.com/dRmaEZ1JYgONgxk9IX3ZK00',
  pro_annual_trial: 'https://buy.stripe.com/5kQ00l0FUeGFdl87AP3ZK01',
  pro_monthly_direct: 'https://buy.stripe.com/00w4gB74ieGFftgcV93ZK02',
  pro_annual_direct: 'https://buy.stripe.com/eVqeVfagueGF5SGg7l3ZK03',
  team_monthly_direct: 'https://buy.stripe.com/8x200l60e7ed4OCg7l3ZK04',
  team_annual_direct: 'https://buy.stripe.com/8x28wR74idCBftg1cr3ZK05',
} as const;

const PLACEHOLDER_EMAILS = new Set([
  'reader@appledger.us',
  'reader@storeledger.io',
  'founder@indie.studio',
]);

export function resolveLivePriceId(tier: 'pro' | 'team', interval: BillingInterval): string {
  if (tier === 'team') {
    return interval === 'annual' ? STRIPE_LIVE_PRICES.teamAnnual : STRIPE_LIVE_PRICES.teamMonthly;
  }
  return interval === 'annual' ? STRIPE_LIVE_PRICES.proAnnual : STRIPE_LIVE_PRICES.proMonthly;
}

export function buildLiveStripePaymentLinkUrl(opts: {
  tier: 'pro' | 'team';
  interval: BillingInterval;
  withTrial?: boolean;
  email?: string;
  clientReferenceId?: string;
  promoCode?: string;
}): string {
  const isProTrial = opts.tier === 'pro' && Boolean(opts.withTrial);
  const key =
    opts.tier === 'team'
      ? opts.interval === 'annual'
        ? 'team_annual_direct'
        : 'team_monthly_direct'
      : isProTrial
      ? opts.interval === 'annual'
        ? 'pro_annual_trial'
        : 'pro_monthly_trial'
      : opts.interval === 'annual'
      ? 'pro_annual_direct'
      : 'pro_monthly_direct';

  const url = new URL(STRIPE_LIVE_PAYMENT_LINKS[key]);
  if (opts.clientReferenceId) {
    url.searchParams.set('client_reference_id', opts.clientReferenceId);
  }
  const trimmedEmail = (opts.email || '').trim();
  if (trimmedEmail && trimmedEmail.includes('@') && !PLACEHOLDER_EMAILS.has(trimmedEmail.toLowerCase())) {
    url.searchParams.set('prefilled_email', trimmedEmail);
  }
  const promo = (opts.promoCode || '').trim().toUpperCase();
  if (promo === 'LAUNCH20' || promo === 'FOUNDER50') {
    url.searchParams.set('prefilled_promo_code', promo);
  }
  return url.toString();
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Stripe's `Stripe-Signature` HMAC-SHA256 header using standard Web Crypto
 * (compatible with both Cloudflare Workers and Node.js 20+).
 */
export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;
  const parts = signatureHeader.split(',').map((s) => s.trim());
  let timestamp = '';
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const k = part.slice(0, eqIdx);
    const v = part.slice(eqIdx + 1);
    if (k === 't') timestamp = v;
    if (k === 'v1' && v) v1Signatures.push(v.toLowerCase());
  }

  if (!timestamp || v1Signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > toleranceSeconds) return false;

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signedPayload = `${timestamp}.${rawBody}`;
  const macBuffer = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(signedPayload));
  const expectedHex = Array.from(new Uint8Array(macBuffer), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');

  return v1Signatures.some((candidate) => timingSafeHexEqual(candidate, expectedHex));
}
