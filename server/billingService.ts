import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  buildLiveStripePaymentLinkUrl,
  resolveLivePriceId,
  STRIPE_LIVE_PORTAL_URL,
  STRIPE_LIVE_PRICES,
} from './stripeCatalog.ts';
import type {
  BillingInterval,
  PlanTier,
  SubscriptionAccount,
  UsageMeters,
} from '../src/types/appmonkey.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, 'cache');
const SUB_FILE = path.join(CACHE_DIR, 'subscriptions.json');

export const PLAN_CATALOG: Record<
  PlanTier,
  {
    name: string;
    monthlyUsd: number;
    annualMonthlyUsd: number;
    annualTotalUsd: number;
    seats: number;
    dossiersDailyLimit: number | null;
    watchlistLimit: number | null;
    mcpCallsMonthlyLimit: number;
  }
> = {
  free: {
    name: 'Reader Edition',
    monthlyUsd: 0,
    annualMonthlyUsd: 0,
    annualTotalUsd: 0,
    seats: 1,
    dossiersDailyLimit: 5,
    watchlistLimit: 5,
    mcpCallsMonthlyLimit: 25,
  },
  pro: {
    name: 'Desk Pro',
    monthlyUsd: 39,
    annualMonthlyUsd: 29,
    annualTotalUsd: 348,
    seats: 1,
    dossiersDailyLimit: null,
    watchlistLimit: 50,
    mcpCallsMonthlyLimit: 2500,
  },
  team: {
    name: 'Research Team',
    monthlyUsd: 119,
    annualMonthlyUsd: 89,
    annualTotalUsd: 1068,
    seats: 5,
    dossiersDailyLimit: null,
    watchlistLimit: null,
    mcpCallsMonthlyLimit: 25000,
  },
};

export const PROMO_CODES: Record<string, { pctOff: number; label: string }> = {
  LAUNCH20: { pctOff: 20, label: '20% Launch Discount' },
  FOUNDER50: { pctOff: 50, label: '50% Indie Founder Grant' },
};

function generateMcpKey(): string {
  return `al_live_${crypto.randomBytes(14).toString('hex')}`;
}

function buildLimitsForTier(tier: PlanTier, prev?: UsageMeters): UsageMeters {
  const cfg = PLAN_CATALOG[tier];
  return {
    dossiersUsedToday: prev?.dossiersUsedToday ?? 2,
    dossiersDailyLimit: cfg.dossiersDailyLimit,
    watchlistLimit: cfg.watchlistLimit,
    mcpCallsUsedMonth: prev?.mcpCallsUsedMonth ?? 4,
    mcpCallsMonthlyLimit: cfg.mcpCallsMonthlyLimit,
    exportsUsedMonth: prev?.exportsUsedMonth ?? 0,
  };
}

function defaultAccount(): SubscriptionAccount {
  return {
    email: 'reader@appledger.us',
    name: 'Desk Reader',
    tier: 'free',
    interval: 'monthly',
    status: 'free',
    trialEndsAt: null,
    currentPeriodEnd: null,
    cardBrand: 'Stripe',
    cardLast4: 'LIVE',
    mcpApiKey: generateMcpKey(),
    seats: 1,
    usage: buildLimitsForTier('free'),
    invoices: [],
    stripeConfigured: true,
    stripeLiveMode: true,
    stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
  };
}

let accountState: SubscriptionAccount = defaultAccount();

try {
  if (fs.existsSync(SUB_FILE)) {
    const loaded = JSON.parse(fs.readFileSync(SUB_FILE, 'utf8')) as SubscriptionAccount;
    accountState = {
      ...defaultAccount(),
      ...loaded,
      stripeConfigured: true,
      stripeLiveMode: true,
      stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
    };
  }
} catch {
  accountState = defaultAccount();
}

function persistAccount() {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(SUB_FILE, JSON.stringify(accountState, null, 2), 'utf8');
  } catch {
    // ignore disk write errors
  }
}

export function getSubscriptionAccount(): SubscriptionAccount {
  accountState.stripeConfigured = true;
  accountState.stripeLiveMode = true;
  accountState.stripePortalUrl = STRIPE_LIVE_PORTAL_URL;
  return accountState;
}

export function recordDossierView(): void {
  accountState.usage.dossiersUsedToday += 1;
  persistAccount();
}

export function recordMcpCall(): void {
  accountState.usage.mcpCallsUsedMonth += 1;
  persistAccount();
}

export function recordExport(): void {
  accountState.usage.exportsUsedMonth += 1;
  persistAccount();
}

export function rotateMcpApiKey(): SubscriptionAccount {
  accountState.mcpApiKey = generateMcpKey();
  persistAccount();
  return accountState;
}

export interface CheckoutInput {
  tier: 'pro' | 'team';
  interval: BillingInterval;
  withTrial?: boolean;
  email?: string;
  name?: string;
  promoCode?: string;
  originUrl?: string;
  clientReferenceId?: string;
}

/**
 * Always routes checkout through Live Stripe Hosted Checkout:
 * - Uses dynamic Checkout Sessions API when STRIPE_SECRET_KEY is set, or
 * - Uses AppLedger's live Stripe Payment Links (buy.stripe.com) created on Promptattack.
 */
export async function processSubscriptionCheckout(
  input: CheckoutInput
): Promise<{
  mode: 'stripe';
  checkoutUrl: string;
  portalUrl: string;
  account: SubscriptionAccount;
}> {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const isProTrial = input.tier === 'pro' && Boolean(input.withTrial);
  const recurringPriceId = resolveLivePriceId(input.tier, input.interval);

  if (stripeKey && input.originUrl) {
    const params = new URLSearchParams();
    params.set('mode', 'subscription');
    params.set('allow_promotion_codes', 'true');
    params.set(
      'success_url',
      `${input.originUrl}/billing?checkout=success&tier=${input.tier}&interval=${input.interval}&trial=${isProTrial ? '1' : '0'}&session_id={CHECKOUT_SESSION_ID}`
    );
    params.set('cancel_url', `${input.originUrl}/upgrade?checkout=canceled`);
    if (input.clientReferenceId) params.set('client_reference_id', input.clientReferenceId);
    if (input.email && !input.email.endsWith('@appledger.us')) {
      params.set('customer_email', input.email);
    }

    if (isProTrial) {
      params.set('line_items[0][price]', STRIPE_LIVE_PRICES.trialActivationUsd1);
      params.set('line_items[0][quantity]', '1');
      params.set('line_items[1][price]', recurringPriceId);
      params.set('line_items[1][quantity]', '1');
      params.set('subscription_data[trial_period_days]', '7');
    } else {
      params.set('line_items[0][price]', recurringPriceId);
      params.set('line_items[0][quantity]', '1');
    }
    params.set('metadata[tier]', input.tier);
    params.set('metadata[interval]', input.interval);
    params.set('metadata[trial]', isProTrial ? '1' : '0');

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (res.ok) {
      const session = (await res.json()) as { url?: string };
      if (session.url) {
        return {
          mode: 'stripe',
          checkoutUrl: session.url,
          portalUrl: STRIPE_LIVE_PORTAL_URL,
          account: getSubscriptionAccount(),
        };
      }
    }
  }

  const checkoutUrl = buildLiveStripePaymentLinkUrl({
    tier: input.tier,
    interval: input.interval,
    withTrial: isProTrial,
    email: input.email,
    clientReferenceId: input.clientReferenceId,
    promoCode: input.promoCode,
  });

  return {
    mode: 'stripe',
    checkoutUrl,
    portalUrl: STRIPE_LIVE_PORTAL_URL,
    account: getSubscriptionAccount(),
  };
}

export function updateSubscriptionPlan(
  tier: PlanTier,
  interval: BillingInterval,
  opts?: {
    email?: string;
    name?: string;
    withTrial?: boolean;
    stripeCustomerId?: string | null;
    stripeSubscriptionId?: string | null;
  }
): SubscriptionAccount {
  if (tier === 'free') {
    accountState = {
      ...accountState,
      tier: 'free',
      status: 'free',
      trialEndsAt: null,
      currentPeriodEnd: null,
      seats: 1,
      usage: buildLimitsForTier('free', accountState.usage),
    };
    persistAccount();
    return accountState;
  }

  const plan = PLAN_CATALOG[tier];
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 7 * 86400 * 1000);
  const periodEnd = new Date(
    now.getTime() + (interval === 'annual' ? 365 : 30) * 86400 * 1000
  );
  const isTrial = Boolean(opts?.withTrial);

  accountState = {
    ...accountState,
    email: opts?.email || accountState.email,
    name: opts?.name || accountState.name,
    tier,
    interval,
    status: isTrial ? 'trialing' : 'active',
    trialEndsAt: isTrial
      ? trialEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : null,
    currentPeriodEnd: (isTrial ? trialEnd : periodEnd).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    seats: plan.seats,
    usage: buildLimitsForTier(tier, accountState.usage),
    stripeCustomerId: opts?.stripeCustomerId ?? accountState.stripeCustomerId,
    stripeSubscriptionId: opts?.stripeSubscriptionId ?? accountState.stripeSubscriptionId,
  };
  persistAccount();
  return accountState;
}

export function cancelSubscriptionAtPeriodEnd(): SubscriptionAccount {
  if (accountState.tier !== 'free') {
    accountState.status = 'canceling';
    persistAccount();
  }
  return accountState;
}

export function resumeSubscription(): SubscriptionAccount {
  if (accountState.tier !== 'free') {
    accountState.status = accountState.trialEndsAt ? 'trialing' : 'active';
    persistAccount();
  }
  return accountState;
}
