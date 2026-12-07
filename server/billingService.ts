import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import type {
  BillingInterval,
  InvoiceItem,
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
    cardBrand: 'Visa',
    cardLast4: '4242',
    mcpApiKey: generateMcpKey(),
    seats: 1,
    usage: buildLimitsForTier('free'),
    invoices: [],
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
  };
}

let accountState: SubscriptionAccount = defaultAccount();

try {
  if (fs.existsSync(SUB_FILE)) {
    const loaded = JSON.parse(fs.readFileSync(SUB_FILE, 'utf8')) as SubscriptionAccount;
    accountState = {
      ...defaultAccount(),
      ...loaded,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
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
  accountState.stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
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
  cardLast4?: string;
  promoCode?: string;
  originUrl?: string;
}

/**
 * If STRIPE_SECRET_KEY is present, creates a live Stripe Checkout Session via REST API.
 * Otherwise activates the subscription in AppLedger's persisted local billing ledger.
 */
export async function processSubscriptionCheckout(
  input: CheckoutInput
): Promise<{ mode: 'stripe' | 'embedded'; checkoutUrl?: string; account: SubscriptionAccount }> {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const plan = PLAN_CATALOG[input.tier];
  const rawBaseAmount =
    input.interval === 'annual' ? plan.annualTotalUsd : plan.monthlyUsd;

  const normalizedPromo = (input.promoCode || '').trim().toUpperCase();
  const promo = PROMO_CODES[normalizedPromo];
  const discountFactor = promo ? (100 - promo.pctOff) / 100 : 1;
  const finalAmount = input.withTrial
    ? 1
    : Math.max(1, Math.round(rawBaseAmount * discountFactor));

  if (stripeKey && input.originUrl) {
    const params = new URLSearchParams();
    params.set('mode', 'subscription');
    params.set('success_url', `${input.originUrl}/billing?checkout=success`);
    params.set('cancel_url', `${input.originUrl}/upgrade?checkout=canceled`);
    if (input.email) params.set('customer_email', input.email);
    params.set('line_items[0][quantity]', '1');
    params.set('line_items[0][price_data][currency]', 'usd');
    params.set(
      'line_items[0][price_data][unit_amount]',
      String(Math.round(rawBaseAmount * discountFactor * 100))
    );
    params.set(
      'line_items[0][price_data][recurring][interval]',
      input.interval === 'annual' ? 'year' : 'month'
    );
    params.set(
      'line_items[0][price_data][product_data][name]',
      `AppLedger ${plan.name} (${input.interval})`
    );
    if (input.withTrial) {
      params.set('subscription_data[trial_period_days]', '7');
    }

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
        return { mode: 'stripe', checkoutUrl: session.url, account: accountState };
      }
    }
  }

  // Embedded Ledger Activation
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 7 * 86400 * 1000);
  const periodEnd = new Date(
    now.getTime() + (input.interval === 'annual' ? 365 : 30) * 86400 * 1000
  );

  const last4 = (input.cardLast4 || '4242').slice(-4);
  const invNumber = `AL-${now.getFullYear()}-${String(1040 + accountState.invoices.length + 1)}`;

  const invoice: InvoiceItem = {
    id: crypto.randomUUID(),
    number: invNumber,
    date: now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    planName: input.withTrial ? `${plan.name} · 7-Day Trial` : plan.name,
    interval: input.interval,
    amountPaidUsd: finalAmount,
    discountCode: promo ? normalizedPromo : undefined,
    status: input.withTrial ? 'trial' : 'paid',
    cardLast4: last4,
  };

  accountState = {
    ...accountState,
    email: input.email?.trim() || accountState.email,
    name:
      input.name?.trim() ||
      input.email?.split('@')[0] ||
      (input.tier === 'team' ? 'Research Lead' : 'Pro Subscriber'),
    tier: input.tier,
    interval: input.interval,
    status: input.withTrial ? 'trialing' : 'active',
    trialEndsAt: input.withTrial
      ? trialEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : null,
    currentPeriodEnd: (input.withTrial ? trialEnd : periodEnd).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    cardLast4: last4,
    seats: plan.seats,
    usage: buildLimitsForTier(input.tier, accountState.usage),
    invoices: [invoice, ...accountState.invoices],
    stripeConfigured: Boolean(stripeKey),
  };

  persistAccount();
  return { mode: 'embedded', account: accountState };
}

export function updateSubscriptionPlan(
  tier: PlanTier,
  interval: BillingInterval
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
  const periodEnd = new Date(
    now.getTime() + (interval === 'annual' ? 365 : 30) * 86400 * 1000
  );

  accountState = {
    ...accountState,
    tier,
    interval,
    status: 'active',
    trialEndsAt: null,
    currentPeriodEnd: periodEnd.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    seats: plan.seats,
    usage: buildLimitsForTier(tier, accountState.usage),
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
