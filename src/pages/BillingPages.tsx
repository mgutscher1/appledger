import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { BillingInterval, InvoiceItem } from '../types/appmonkey';
import { trackFunnelEvent, useDocumentSeo } from '../utils/seoAndAnalytics';

const PROMO_MAP: Record<string, { pctOff: number; label: string }> = {
  LAUNCH20: { pctOff: 20, label: '20% Launch Discount' },
  FOUNDER50: { pctOff: 50, label: '50% Indie Founder Grant' },
};

// ============================================================================
// 1. /upgrade — Editorial Pricing & Plan Selection Desk + Embedded Checkout
// ============================================================================
export const PricingDeskPage: React.FC = () => {
  useDocumentSeo({
    title: 'Pricing & Desk Pro $1 Trial — AppLedger App Store Intelligence',
    description:
      'Start a $1 7-day Desk Pro trial on AppLedger for unlimited live App Store X-Rays, customer review wedge synthesis, Markdown teardown exports, and MCP API calls.',
    canonicalPath: '/upgrade',
  });

  const { subscription, checkoutSubscription } = useAppMonkey();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [interval, setInterval] = useState<BillingInterval>('annual');
  const [checkoutTarget, setCheckoutTarget] = useState<{
    tier: 'pro' | 'team';
    withTrial: boolean;
  } | null>(() => {
    const pre = searchParams.get('plan');
    if (pre === 'pro') return { tier: 'pro', withTrial: true };
    if (pre === 'team') return { tier: 'team', withTrial: false };
    return null;
  });

  // Checkout Modal State
  const [email, setEmail] = useState(subscription?.email || 'founder@indie.studio');
  const [name, setName] = useState(subscription?.name || 'Alex Rivera');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('08 / 29');
  const [cvc, setCvc] = useState('842');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const proDisplayMonthly = interval === 'annual' ? 29 : 39;
  const proBilledTotal = interval === 'annual' ? 348 : 39;
  const teamDisplayMonthly = interval === 'annual' ? 89 : 119;
  const teamBilledTotal = interval === 'annual' ? 1068 : 119;

  const activePromo = appliedPromo ? PROMO_MAP[appliedPromo] : null;

  const computeDueToday = () => {
    if (!checkoutTarget) return 0;
    if (checkoutTarget.withTrial) return 1;
    const base = checkoutTarget.tier === 'pro' ? proBilledTotal : teamBilledTotal;
    return activePromo ? Math.max(1, Math.round((base * (100 - activePromo.pctOff)) / 100)) : base;
  };

  const computeRecurring = () => {
    if (!checkoutTarget) return 0;
    const base = checkoutTarget.tier === 'pro' ? proBilledTotal : teamBilledTotal;
    return activePromo ? Math.max(1, Math.round((base * (100 - activePromo.pctOff)) / 100)) : base;
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (PROMO_MAP[code]) {
      setAppliedPromo(code);
    } else {
      setAppliedPromo(null);
    }
  };

  const submitCheckout = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!checkoutTarget || submitting) return;
    setSubmitting(true);
    try {
      trackFunnelEvent('trial_signup', {
        tier: checkoutTarget.tier,
        withTrial: checkoutTarget.withTrial,
      });
      const digits = cardNumber.replace(/\D/g, '');
      const last4 = digits.slice(-4) || '4242';
      const res = await checkoutSubscription({
        tier: checkoutTarget.tier,
        interval,
        withTrial: checkoutTarget.withTrial,
        email,
        name,
        cardLast4: last4,
        promoCode: appliedPromo || undefined,
      });

      if (res.mode === 'stripe' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      setCheckoutTarget(null);
      navigate('/billing?welcome=1');
    } finally {
      setSubmitting(false);
    }
  };

  const currentTier = subscription?.tier || 'free';

  return (
    <div className="space-y-10 pt-2">
      {/* Editorial Pricing Masthead */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-hair">
        <div className="max-w-2xl space-y-2">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-vermilion">
            Subscriptions &amp; Desk Access
          </div>
          <h1 className="font-editorial text-4xl sm:text-[46px] text-snow">
            Institutional store intelligence at indie-accessible rates.
          </h1>
          <p className="text-[14.5px] text-bone leading-relaxed">
            Start with a $1 7-day Desk Pro trial, or stay on the free Reader Edition for quick daily App Store X-Rays. Cancel or switch cadence in one click from your billing ledger.
          </p>
        </div>

        {/* Monthly / Annual Switcher */}
        <div className="inline-flex items-center p-1 rounded-[5px] bg-graphite border border-hair">
          <button
            type="button"
            onClick={() => setInterval('monthly')}
            className={`px-3.5 py-1.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer transition-colors ${
              interval === 'monthly' ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval('annual')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer transition-colors ${
              interval === 'annual' ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
            }`}
          >
            <span>Annual</span>
            <span
              className={`font-mono-num text-[10px] px-1.5 py-0.2 rounded-[3px] ${
                interval === 'annual'
                  ? 'bg-vermilion text-white'
                  : 'bg-gain/15 text-gain'
              }`}
            >
              -25%
            </span>
          </button>
        </div>
      </div>

      {/* 3 Architectural Plan Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Tier 1: Reader Free */}
        <div className="rounded-[6px] bg-graphite border border-hair p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-3xl text-snow">Reader Edition</h2>
              <span className="font-mono-num text-[10.5px] uppercase px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair text-ash">
                Free Forever
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 pt-1">
              <span className="font-mono-num text-4xl font-semibold text-snow">$0</span>
              <span className="text-[13px] text-ash">/ month</span>
            </div>

            <p className="text-[13px] text-bone leading-relaxed">
              Essential storefront X-Rays, live US Top Charts, and category rotation tracking for casual research.
            </p>

            <ul className="space-y-2.5 pt-3 border-t border-hair text-[13px] text-bone">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span><strong>5</strong> live App Store X-Ray dossiers / day</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span><strong>5</strong> Saved Ledger watchlist slots</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span>Live US App Store Top 24 Charts</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span><strong>25</strong> sandbox MCP JSON-RPC calls / mo</span>
              </li>
            </ul>
          </div>

          {currentTier === 'free' ? (
            <div className="w-full py-2.5 text-center rounded-[5px] bg-card-sub border border-hair font-mono-num text-[12px] font-semibold text-ash">
              Current Active Edition
            </div>
          ) : (
            <Link
              to="/billing"
              className="w-full py-2.5 text-center rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong"
            >
              Manage in Billing Ledger
            </Link>
          )}
        </div>

        {/* Tier 2: Desk Pro (Highlighted) */}
        <div
          style={{ borderTop: '4px solid var(--signal-vermilion)' }}
          className="rounded-[6px] bg-graphite border border-hair-strong p-6 flex flex-col justify-between gap-6 shadow-md"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-3xl text-snow">Desk Pro</h2>
              <span className="font-mono-num text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[3px] bg-vermilion text-white">
                $1 · 7-Day Trial
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-4xl font-semibold text-snow">
                  ${proDisplayMonthly}
                </span>
                <span className="text-[13px] text-ash">/ month</span>
              </div>
              <div className="font-mono-num text-[11.5px] text-ash mt-0.5">
                {interval === 'annual'
                  ? `Billed $${proBilledTotal}/yr after trial (save $120/yr)`
                  : 'Billed monthly · switch or cancel anytime'}
              </div>
            </div>

            <p className="text-[13px] text-bone leading-relaxed">
              Full revenue &amp; review friction synthesis, Meta ad longevity blueprints, Markdown teardown exports, and Claude MCP access.
            </p>

            <ul className="space-y-2.5 pt-3 border-t border-hair text-[13px] text-snow">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                <span><strong>Unlimited</strong> live App Store X-Rays &amp; RSS review wedges</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                <span><strong>Unlimited</strong> `.md` Investor &amp; Builder Brief exports</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                <span>Up to <strong>4-App Head-to-Head</strong> RPD &amp; friction matrix</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                <span>Personal MCP API Key (`2,500` JSON-RPC calls/mo)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                <span><strong>50</strong> Saved Ledger slots + Paid Social Brief Studio</span>
              </li>
            </ul>
          </div>

          {currentTier === 'pro' ? (
            <Link
              to="/billing"
              className="w-full py-2.5 text-center rounded-[5px] bg-gain/15 border border-gain/35 font-mono-num text-[12.5px] font-semibold text-gain"
            >
              ✓ Active Plan · Open Billing Portal
            </Link>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setCheckoutTarget({ tier: 'pro', withTrial: true })}
                className="w-full py-2.5 rounded-[5px] bg-vermilion text-white text-[13px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                Start $1 7-Day Trial →
              </button>
              <button
                type="button"
                onClick={() => setCheckoutTarget({ tier: 'pro', withTrial: false })}
                className="w-full py-2 rounded-[5px] bg-card-sub border border-hair text-[12px] font-semibold text-snow hover:border-hair-strong cursor-pointer"
              >
                Subscribe Directly (${proBilledTotal}/{interval === 'annual' ? 'yr' : 'mo'})
              </button>
            </div>
          )}
        </div>

        {/* Tier 3: Research Team */}
        <div className="rounded-[6px] bg-graphite border border-hair p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-3xl text-snow">Research Team</h2>
              <span className="font-mono-num text-[10.5px] uppercase px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair text-bone">
                5 Seats Included
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-4xl font-semibold text-snow">
                  ${teamDisplayMonthly}
                </span>
                <span className="text-[13px] text-ash">/ month</span>
              </div>
              <div className="font-mono-num text-[11.5px] text-ash mt-0.5">
                {interval === 'annual'
                  ? `Billed $${teamBilledTotal}/yr (save $360/yr)`
                  : 'Billed monthly for studios & UA agencies'}
              </div>
            </div>

            <p className="text-[13px] text-bone leading-relaxed">
              Built for multi-app studios, venture scouts, and paid-social agencies running automated MCP agent pipelines.
            </p>

            <ul className="space-y-2.5 pt-3 border-t border-hair text-[13px] text-bone">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span>Everything in Desk Pro + <strong>5 workspace seats</strong></span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span><strong>25,000</strong> MCP JSON-RPC calls / mo for agent swarms</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span><strong>Unlimited</strong> Saved Ledger competitor tracking</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                <span>Priority store cache refresh &amp; itemized tax invoices</span>
              </li>
            </ul>
          </div>

          {currentTier === 'team' ? (
            <Link
              to="/billing"
              className="w-full py-2.5 text-center rounded-[5px] bg-gain/15 border border-gain/35 font-mono-num text-[12.5px] font-semibold text-gain"
            >
              ✓ Active Team Plan · Manage
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setCheckoutTarget({ tier: 'team', withTrial: false })}
              className="w-full py-2.5 rounded-[5px] bg-snow text-obsidian text-[13px] font-semibold hover:opacity-90 cursor-pointer"
            >
              Activate Research Team →
            </button>
          )}
        </div>
      </div>

      {/* Promo Code Hint Strip */}
      <div className="rounded-[6px] bg-card-sub/70 border border-hair px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
        <div className="flex items-center gap-2 text-bone">
          <Tag className="w-4 h-4 text-vermilion shrink-0" />
          <span>
            Solo indie builder? Apply grant code{' '}
            <code className="font-mono-num font-semibold text-snow px-1.5 py-0.5 rounded-[3px] bg-graphite border border-hair">
              FOUNDER50
            </code>{' '}
            at checkout for <strong>50% off</strong> your first billing cycle.
          </span>
        </div>
        <Link to="/billing" className="font-mono-num text-[12px] font-semibold text-vermilion hover:underline">
          View Billing &amp; Usage Ledger →
        </Link>
      </div>

      {/* =====================================================================
          EMBEDDED CHECKOUT MODAL (or Auto-Stripe Redirect)
      ===================================================================== */}
      {checkoutTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCheckoutTarget(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[6px] bg-graphite border border-hair-strong shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-card-sub border-b border-hair flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/logo.svg" alt="AppLedger" className="w-6 h-6 rounded-[4px]" />
                <div>
                  <div className="font-editorial text-xl text-snow leading-none">
                    AppLedger Checkout
                  </div>
                  <div className="font-mono-num text-[10px] uppercase tracking-wider text-ash mt-0.5">
                    {subscription?.stripeConfigured
                      ? 'Stripe Live Checkout Connected'
                      : 'Encrypted Embedded Subscription Desk'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                className="p-1 rounded-[4px] bg-graphite border border-hair text-ash hover:text-snow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submitCheckout} className="p-6 space-y-4">
              {/* Order Summary Box */}
              <div className="rounded-[5px] bg-card-sub/65 border border-hair p-4 space-y-2 text-[13px]">
                <div className="flex items-center justify-between font-semibold text-snow">
                  <span>
                    {checkoutTarget.tier === 'pro' ? 'Desk Pro' : 'Research Team'} (
                    {interval === 'annual' ? 'Annual' : 'Monthly'})
                  </span>
                  <span className="font-mono-num">
                    ${computeDueToday()}.00 due today
                  </span>
                </div>
                {checkoutTarget.withTrial ? (
                  <div className="text-[12px] text-bone">
                    7-day full-access trial for <strong>$1.00</strong> today, then{' '}
                    <strong className="font-mono-num">
                      ${computeRecurring()}/{interval === 'annual' ? 'yr' : 'mo'}
                    </strong>{' '}
                    unless canceled in 1 click.
                  </div>
                ) : (
                  <div className="text-[12px] text-bone">
                    Renews at{' '}
                    <strong className="font-mono-num">
                      ${computeRecurring()}/{interval === 'annual' ? 'yr' : 'mo'}
                    </strong>
                    . Instant receipt &amp; MCP key activation.
                  </div>
                )}

                {activePromo && (
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-gain/15 text-gain font-mono-num text-[11px] font-semibold">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {appliedPromo}: {activePromo.label} applied
                    </span>
                  </div>
                )}
              </div>

              {/* Express 1-Click Pay */}
              <button
                type="button"
                onClick={() => submitCheckout()}
                disabled={submitting}
                className="w-full py-2.5 rounded-[5px] bg-snow text-obsidian text-[13px] font-semibold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-vermilion fill-current" />
                <span>Express 1-Click Activation (Demo Card •••• 4242)</span>
              </button>

              <div className="flex items-center gap-3 font-mono-num text-[10px] uppercase text-ash">
                <div className="h-px flex-1 bg-hair" />
                <span>Or enter billing details</span>
                <div className="h-px flex-1 bg-hair" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-num text-[10.5px] uppercase text-ash mb-1">
                    Account Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-[4px] bg-obsidian border border-hair px-3 py-2 text-[13px] text-snow"
                  />
                </div>
                <div>
                  <label className="block font-mono-num text-[10.5px] uppercase text-ash mb-1">
                    Subscriber Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-[4px] bg-obsidian border border-hair px-3 py-2 text-[13px] text-snow"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-num text-[10.5px] uppercase text-ash mb-1">
                  Card Details
                </label>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    aria-label="Card number"
                    className="col-span-7 rounded-[4px] bg-obsidian border border-hair px-3 py-2 font-mono-num text-[12.5px] text-snow"
                  />
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    aria-label="Expiration"
                    className="col-span-3 rounded-[4px] bg-obsidian border border-hair px-2.5 py-2 font-mono-num text-[12.5px] text-snow"
                  />
                  <input
                    type="text"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    aria-label="CVC"
                    className="col-span-2 rounded-[4px] bg-obsidian border border-hair px-2.5 py-2 font-mono-num text-[12.5px] text-snow"
                  />
                </div>
              </div>

              {/* Promo Code Box */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. FOUNDER50, LAUNCH20)"
                  className="flex-1 rounded-[4px] bg-obsidian border border-hair px-3 py-1.5 font-mono-num text-[12px] text-snow placeholder:text-ash"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3 py-1.5 rounded-[4px] bg-card-sub border border-hair text-[12px] font-semibold text-snow hover:border-hair-strong cursor-pointer"
                >
                  Apply
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-[5px] bg-vermilion text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Complete Subscription · Pay ${computeDueToday()}.00
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. /billing — Subscription Management, Live Quotas, MCP Key & Invoices
// ============================================================================
export const BillingPortalPage: React.FC = () => {
  useDocumentSeo({
    title: 'Account Quotas, MCP API Key & Billing Ledger | AppLedger',
    description:
      'Manage your AppLedger subscription, daily App Store X-Ray dossier quotas, personal MCP API key, and receipts.',
    canonicalPath: '/billing',
  });

  const {
    subscription,
    followedIds,
    refreshSubscription,
    changeSubscriptionPlan,
    cancelSubscription,
    resumeSubscription,
    rotateMcpKey,
  } = useAppMonkey();
  const [searchParams] = useSearchParams();
  const welcome = searchParams.get('welcome') === '1' || searchParams.get('checkout') === 'success';

  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    refreshSubscription();
  }, []);

  if (!subscription) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-vermilion" />
      </div>
    );
  }

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
  const authCli = `claude mcp add --transport http appledger ${origin}/api/mcp --header "Authorization: Bearer ${subscription.mcpApiKey}"`;

  const handlePlanSwitch = async (tier: 'free' | 'pro' | 'team', interval: BillingInterval) => {
    setBusyAction(true);
    await changeSubscriptionPlan(tier, interval);
    setBusyAction(false);
  };

  return (
    <div className="space-y-8 pt-2">
      {welcome && (
        <div className="rounded-[6px] bg-gain/12 border border-gain/35 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-gain shrink-0" />
            <div className="text-[13.5px] text-snow">
              <strong>Subscription activated!</strong> Your AppLedger{' '}
              <strong>{subscription.tier === 'team' ? 'Research Team' : 'Desk Pro'}</strong>{' '}
              quotas, Markdown brief exports, and personal MCP API key are now live.
            </div>
          </div>
          <Link
            to="/"
            className="shrink-0 px-3 py-1.5 rounded-[4px] bg-snow text-obsidian text-[12px] font-semibold"
          >
            Explore Desk →
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-hair">
        <div>
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-vermilion">
            Account &amp; Subscription Ledger
          </div>
          <h1 className="font-editorial text-4xl text-snow mt-0.5">
            Plan, Quotas, API Credentials &amp; Receipts
          </h1>
        </div>
        <Link
          to="/upgrade"
          className="px-4 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong"
        >
          Compare All Plans →
        </Link>
      </div>

      {/* Active Subscription Summary Card */}
      <div className="rounded-[6px] bg-graphite border border-hair p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-editorial text-3xl text-snow">
              {subscription.tier === 'team'
                ? 'Research Team Edition'
                : subscription.tier === 'pro'
                ? 'Desk Pro Edition'
                : 'Reader Free Edition'}
            </h2>
            <span
              className={`font-mono-num text-[10.5px] uppercase px-2 py-0.5 rounded-[3px] font-semibold ${
                subscription.status === 'canceling'
                  ? 'bg-amber/15 text-amber'
                  : subscription.tier === 'free'
                  ? 'bg-card-sub border border-hair text-ash'
                  : 'bg-gain/15 text-gain'
              }`}
            >
              {subscription.status === 'trialing'
                ? '7-Day Trial Active'
                : subscription.status === 'canceling'
                ? 'Cancels Period End'
                : subscription.status}
            </span>
          </div>

          <div className="font-mono-num text-[12.5px] text-bone">
            Subscriber: <strong>{subscription.name}</strong> ({subscription.email}) ·{' '}
            {subscription.seats} {subscription.seats > 1 ? 'seats' : 'seat'}
          </div>

          {subscription.tier !== 'free' ? (
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[12.5px] text-ash font-mono-num">
              <span className="inline-flex items-center gap-1.5 text-snow">
                <CreditCard className="w-3.5 h-3.5 text-vermilion" />
                {subscription.cardBrand} •••• {subscription.cardLast4}
              </span>
              <span>·</span>
              <span>Cadence: {subscription.interval}</span>
              {subscription.currentPeriodEnd && (
                <>
                  <span>·</span>
                  <span>
                    {subscription.status === 'canceling' ? 'Access until' : 'Next billing'}:{' '}
                    <strong className="text-snow">{subscription.currentPeriodEnd}</strong>
                  </span>
                </>
              )}
            </div>
          ) : (
            <p className="text-[13px] text-ash">
              Upgrade to Desk Pro ($1 7-day trial) to unlock unlimited live App Store X-Rays, `.md` brief exports, and 2,500 MCP tool calls/month.
            </p>
          )}
        </div>

        {/* Plan Lifecycle Action Buttons */}
        <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2">
          {subscription.tier === 'free' && (
            <Link
              to="/upgrade?plan=pro"
              className="px-4 py-2 rounded-[5px] bg-vermilion text-white text-[13px] font-semibold hover:opacity-95"
            >
              Start $1 Desk Pro Trial →
            </Link>
          )}

          {subscription.tier === 'pro' && subscription.interval === 'monthly' && (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handlePlanSwitch('pro', 'annual')}
              className="px-3.5 py-2 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold cursor-pointer"
            >
              Switch to Annual (-25%)
            </button>
          )}

          {subscription.tier === 'pro' && (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handlePlanSwitch('team', subscription.interval)}
              className="px-3.5 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong cursor-pointer"
            >
              Upgrade to Team (5 Seats)
            </button>
          )}

          {subscription.tier !== 'free' && subscription.status !== 'canceling' && (
            <button
              type="button"
              disabled={busyAction}
              onClick={cancelSubscription}
              className="px-3.5 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-medium text-loss hover:border-loss/40 cursor-pointer"
            >
              Cancel Subscription
            </button>
          )}

          {subscription.status === 'canceling' && (
            <>
              <button
                type="button"
                disabled={busyAction}
                onClick={resumeSubscription}
                className="px-4 py-2 rounded-[5px] bg-gain text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Resume Subscription
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => handlePlanSwitch('free', 'monthly')}
                className="px-3 py-2 rounded-[5px] bg-card-sub border border-hair text-[12px] text-ash hover:text-snow cursor-pointer"
              >
                Downgrade Now
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3 Live Usage Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-2.5">
          <div className="flex items-center justify-between font-mono-num text-[11px] uppercase text-ash">
            <span>Daily App X-Ray Dossiers</span>
            <span className="text-snow font-semibold">
              {subscription.usage.dossiersDailyLimit === null
                ? `${subscription.usage.dossiersUsedToday} · Unlimited`
                : `${subscription.usage.dossiersUsedToday} / ${subscription.usage.dossiersDailyLimit}`}
            </span>
          </div>
          <div className="w-full h-2 rounded-[2px] bg-card-sub overflow-hidden">
            <div
              style={{
                width:
                  subscription.usage.dossiersDailyLimit === null
                    ? '18%'
                    : `${Math.min(
                        100,
                        (subscription.usage.dossiersUsedToday /
                          subscription.usage.dossiersDailyLimit) *
                          100
                      )}%`,
              }}
              className={`h-full ${
                subscription.usage.dossiersDailyLimit === null ? 'bg-gain' : 'bg-vermilion'
              }`}
            />
          </div>
          <p className="text-[12px] text-ash">
            Counts live Apple iTunes + Customer Review RSS hydrations today.
          </p>
        </div>

        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-2.5">
          <div className="flex items-center justify-between font-mono-num text-[11px] uppercase text-ash">
            <span>Monthly MCP JSON-RPC Calls</span>
            <span className="text-snow font-semibold">
              {subscription.usage.mcpCallsUsedMonth.toLocaleString()} /{' '}
              {subscription.usage.mcpCallsMonthlyLimit.toLocaleString()}
            </span>
          </div>
          <div className="w-full h-2 rounded-[2px] bg-card-sub overflow-hidden">
            <div
              style={{
                width: `${Math.min(
                  100,
                  (subscription.usage.mcpCallsUsedMonth /
                    Math.max(1, subscription.usage.mcpCallsMonthlyLimit)) *
                    100
                )}%`,
              }}
              className="h-full bg-gain"
            />
          </div>
          <p className="text-[12px] text-ash">
            Metered across Claude Code, Claude Desktop, and `/mcp` workbench queries.
          </p>
        </div>

        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-2.5">
          <div className="flex items-center justify-between font-mono-num text-[11px] uppercase text-ash">
            <span>Saved Ledger &amp; Brief Exports</span>
            <span className="text-snow font-semibold">
              {followedIds.length} /{' '}
              {subscription.usage.watchlistLimit === null
                ? '∞'
                : subscription.usage.watchlistLimit}{' '}
              saved
            </span>
          </div>
          <div className="w-full h-2 rounded-[2px] bg-card-sub overflow-hidden">
            <div
              style={{
                width:
                  subscription.usage.watchlistLimit === null
                    ? '15%'
                    : `${Math.min(
                        100,
                        (followedIds.length / subscription.usage.watchlistLimit) * 100
                      )}%`,
              }}
              className="h-full bg-snow"
            />
          </div>
          <p className="text-[12px] text-ash">
            {subscription.usage.exportsUsedMonth} Markdown teardown briefs exported this month.
          </p>
        </div>
      </div>

      {/* Personal MCP API Key Vault */}
      <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4.5 h-4.5 text-vermilion" />
            <h3 className="font-editorial text-2xl text-snow">
              Personal MCP Bearer API Credential
            </h3>
          </div>
          <button
            type="button"
            onClick={rotateMcpKey}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-card-sub border border-hair text-[12px] font-medium text-bone hover:text-snow cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Rotate Secret Key</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-[5px] bg-card-sub border border-hair px-4 py-2.5">
          <code className="flex-1 font-mono-num text-[12.5px] text-snow truncate">
            {showKey
              ? subscription.mcpApiKey
              : `${subscription.mcpApiKey.slice(0, 12)}••••••••••••••••••••`}
          </code>
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="p-1.5 rounded-[4px] bg-graphite border border-hair text-bone hover:text-snow cursor-pointer"
            title={showKey ? 'Hide key' : 'Reveal key'}
          >
            {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(authCli);
              setCopiedKey(true);
              setTimeout(() => setCopiedKey(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-snow text-obsidian text-[12px] font-semibold cursor-pointer"
          >
            {copiedKey ? <Check className="w-3.5 h-3.5 text-gain" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey ? 'Copied CLI' : 'Copy Auth CLI'}</span>
          </button>
        </div>
      </div>

      {/* Invoices & Tax Receipts Table */}
      <div className="rounded-[6px] bg-graphite border border-hair overflow-hidden">
        <div className="px-6 py-4 border-b border-hair flex items-center justify-between">
          <h3 className="font-editorial text-2xl text-snow">Invoices &amp; Receipts</h3>
          <span className="font-mono-num text-[11px] text-ash">
            {subscription.stripeConfigured ? 'Stripe Live Ledger' : 'AppLedger Billing Archive'}
          </span>
        </div>

        {subscription.invoices.length === 0 ? (
          <div className="px-6 py-10 text-center text-[13px] text-ash">
            No paid invoices yet. Activate a Desk Pro trial or Research Team plan to generate official receipts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-hair bg-card-sub/50 font-mono-num text-[10.5px] uppercase text-ash">
                  <th className="py-3 px-6">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hair">
                {subscription.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-card-sub/40">
                    <td className="py-3.5 px-6 font-mono-num font-semibold text-snow">
                      {inv.number}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-bone">{inv.date}</td>
                    <td className="py-3.5 px-4 text-snow">
                      {inv.planName} ({inv.interval})
                      {inv.discountCode && (
                        <span className="ml-2 px-1.5 py-0.2 rounded-[3px] bg-gain/15 font-mono-num text-[10px] text-gain">
                          {inv.discountCode}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num font-semibold text-snow">
                      ${inv.amountPaidUsd}.00
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-[3px] bg-gain/15 font-mono-num text-[10.5px] font-semibold uppercase text-gain">
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="inline-flex items-center gap-1 font-mono-num text-[12px] font-semibold text-vermilion hover:underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Official Receipt Modal */}
      {selectedInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedInvoice(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[6px] bg-graphite border border-hair-strong p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-hair pb-4">
              <div>
                <div className="font-editorial text-2xl text-snow">AppLedger · appledger.us</div>
                <div className="font-mono-num text-[11px] text-ash">
                  Official Subscription Receipt · {selectedInvoice.number}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="p-1 rounded-[4px] bg-card-sub border border-hair text-ash hover:text-snow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ash">Billed To</dt>
                <dd className="font-medium text-snow">{subscription.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Date Paid</dt>
                <dd className="font-mono-num text-snow">{selectedInvoice.date}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Plan</dt>
                <dd className="text-snow">
                  {selectedInvoice.planName} ({selectedInvoice.interval})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Payment Method</dt>
                <dd className="font-mono-num text-snow">
                  Visa •••• {selectedInvoice.cardLast4}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-hair text-base font-semibold text-snow">
                <dt>Total Paid (USD)</dt>
                <dd className="font-mono-num">${selectedInvoice.amountPaidUsd}.00</dd>
              </div>
            </dl>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] text-bone hover:text-snow cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
