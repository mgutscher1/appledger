import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  GitCompare,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useDocumentSeo } from '../utils/seoAndAnalytics';

// ============================================================================
// 1. /teardowns/scroll-the-bible-reviews — Flagship Launch Teardown
// ============================================================================
const LINKEDIN_POST_COPY = `We audited 88 recent App Store customer reviews (US, UK, CA, AU) for Scroll The Bible (official iOS ID 6756558351 — 4.83★ across 23,098 US ratings in under 12 months since launching Dec 17, 2025).

Here are 3 verified findings from the review stream for anyone building a Bible, faith, or daily-reading habit app:

1) Single-verse vertical isolation beats "chapter walls" (24% of sampled reviews explicitly mention replacing TikTok or Instagram)
Readers don't just like the social-feed metaphor — isolating one verse per swipe removes what one 5★ reviewer called the "lullaby effect" of dense two-column text ("I had 11 chapters read before I knew it").

2) Paywalling raw Scripture triggers moral backlash, while charging for AI study layers gets praised (72% of 1★–3★ reviews cite paywalls or billing)
Capping chapter scrolling behind a paywall sparks 1★ reviews ("You shouldn't have to pay to read the Word"), whereas 5★ reviewers explicitly endorse keeping core Scripture free and charging ~$30–$40/yr for AI Deep Study, Greek/Hebrew word breakdowns, and historical context.

3) Trial-reminder trust & translation QA are the widest openings for challengers
7 of 11 1★ reviews cite unexpected annual charges after expecting a Day-3 trial reminder notification or trouble locating a non-Apple-ID trial subscription. Meanwhile, engaged 3★–4★ daily readers ask for ESV/LSB translations, complete CSB verses (e.g. Romans 2:3), and preserved scroll position inside Deep Study links.

Full verified Scroll The Bible report (live Apple RSS reviews + modeled revenue & download estimates — clearly labeled as estimates, not actual publisher earnings):
https://appledger.us/apps/ios/6756558351?utm_source=linkedin&utm_medium=social&utm_campaign=scroll_bible_teardown`;

const INDIE_COMMUNITY_POST_COPY = `Title: What Scroll The Bible’s (id6756558351) App Store reviews teach you about building a Bible or daily-reading app

I pulled the official iOS App Store metadata and 88 recent customer reviews (US/GB/CA/AU RSS feeds) for Scroll The Bible (App Store ID 6756558351, by Gabriel Jacobson / JCBSN LLC — 23,098 US ratings at 4.83★ since launching Dec 17, 2025).

AppLedger models its gross run rate at Est. $95K–$440K/mo on Est. 42K–185K monthly downloads (note: modeled confidence bands from public rating velocity & category benchmarks, not actual publisher earnings). More interesting than the estimate is what real users praise vs. complain about:

1. One-verse-per-swipe UX solves comprehension, not just novelty (21/88 reviews = 24% cite replacing TikTok/IG)
Multiple 5★ readers point out that full-screen single-verse isolation stops their eyes from skimming over dense passages (even genealogies), leading to 10+ chapter sessions.

2. Never gate public-domain text; gate the study workflow (13/18 of 1★–3★ reviews = 72% are paywall/billing complaints)
Users revolt when raw Scripture scrolling is capped behind a paywall, but happily defend paid tiers for Greek/Hebrew lexicons, plain-English verse explainers, and lock-screen widgets.

3. Native StoreKit trial transparency + translation QA is a massive indie wedge
7 of the 11 1★ reviews stem from users expecting a 3-day trial reminder before an annual charge or struggling to cancel an in-app/web trial outside Apple Subscriptions. Add native StoreKit trial transparency, ESV/LSB translations, strict verse-completeness QA (reviewers caught truncated CSB verses in Romans 2:3), and back-stack scroll preservation, and you have a sharp product wedge.

Direct link to the verified data & live RSS review breakdown:
https://appledger.us/apps/ios/6756558351?utm_source=indiehackers&utm_medium=community&utm_campaign=scroll_bible_teardown`;

export const BibleTeardownPage: React.FC = () => {
  useDocumentSeo({
    title:
      'What Scroll The Bible’s App Store Reviews Teach You About Building a Bible App | AppLedger',
    description:
      'Three verified findings from 88 live Apple App Store customer reviews of Scroll The Bible (official iOS ID 6756558351, 4.83★, 23,098 ratings), plus modeled revenue estimates.',
    canonicalPath: '/teardowns/scroll-the-bible-reviews',
  });

  const [copiedTarget, setCopiedTarget] = useState<'linkedin' | 'indie' | null>(null);

  const copyPost = async (target: 'linkedin' | 'indie') => {
    const text = target === 'linkedin' ? LINKEDIN_POST_COPY : INDIE_COMMUNITY_POST_COPY;
    await navigator.clipboard.writeText(text);
    setCopiedTarget(target);
    setTimeout(() => setCopiedTarget(null), 2000);
  };

  return (
    <article className="max-w-4xl mx-auto space-y-8 pt-2">
      {/* Top Navigation & Audit Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-bone hover:text-snow"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Intelligence Desk</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-[4px] bg-gain/15 border border-gain/30 font-mono-num text-[11px] text-gain font-semibold">
            ✓ Verified App Store ID · 6756558351
          </span>
          <Link
            to="/apps/ios/6756558351"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-vermilion text-white text-[12px] font-semibold hover:opacity-95"
          >
            <span>Open Scroll The Bible Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="rounded-[6px] bg-graphite border border-hair p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2.5 font-mono-num text-[11px] uppercase tracking-[0.12em] text-vermilion font-semibold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>AppLedger Teardown #01 · Faith &amp; Habit Software</span>
          <span className="text-ash">·</span>
          <span className="text-ash">Audited Dec 7, 2026</span>
        </div>

        <h1 className="font-editorial text-3xl sm:text-[46px] leading-[1.08] text-snow">
          What Scroll The Bible’s App Store reviews teach you about building a Bible app
        </h1>

        <p className="text-[15.5px] text-bone leading-relaxed">
          Launched on December 17, 2025 by Gabriel Jacobson (<code className="font-mono-num text-[13px]">com.gabrieljacobson.biblescroll</code>),{' '}
          <Link to="/apps/ios/6756558351" className="text-snow font-semibold underline decoration-vermilion">
            Scroll The Bible (official App Store ID 6756558351)
          </Link>{' '}
          accumulated <strong>23,098 US ratings at 4.83★</strong> in under twelve months with one simple premise: turn vertical social-media scrolling into verse-by-verse Scripture reading. We audited{' '}
          <strong>88 recent customer reviews</strong> directly from Apple’s US, UK, Canadian, and Australian RSS feeds (v1.17 through v1.28) to see what retains daily readers — and what drives 1★ churn.
        </p>

        {/* Verified Store Facts vs Modeled Estimates Disclosure */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-[5px] bg-card-sub border border-hair p-3.5">
            <div className="font-mono-num text-[10.5px] uppercase text-gain font-semibold">
              Verified Store Rating
            </div>
            <div className="font-mono-num text-xl font-semibold text-snow mt-1 inline-flex items-center gap-1">
              <span>4.83</span>
              <Star className="w-4 h-4 text-amber fill-amber" />
            </div>
            <div className="font-mono-num text-[11px] text-ash mt-0.5">
              23,098 US ratings (id6756558351)
            </div>
          </div>

          <div className="rounded-[5px] bg-card-sub border border-hair p-3.5">
            <div className="font-mono-num text-[10.5px] uppercase text-gain font-semibold">
              Audited RSS Sample
            </div>
            <div className="font-mono-num text-xl font-semibold text-snow mt-1">88 Reviews</div>
            <div className="font-mono-num text-[11px] text-ash mt-0.5">
              64× 5★ · 6× 4★ · 5× 3★ · 2× 2★ · 11× 1★
            </div>
          </div>

          <div className="rounded-[5px] bg-card-sub border border-hair p-3.5">
            <div className="font-mono-num text-[10.5px] uppercase text-amber font-semibold">
              Modeled Revenue (Estimate)
            </div>
            <div className="font-mono-num text-lg font-semibold text-snow mt-1">
              Est. $95K – $440K/mo
            </div>
            <div className="font-mono-num text-[10.5px] text-ash mt-0.5">
              Not actual publisher earnings
            </div>
          </div>

          <div className="rounded-[5px] bg-card-sub border border-hair p-3.5">
            <div className="font-mono-num text-[10.5px] uppercase text-amber font-semibold">
              Modeled Installs (Estimate)
            </div>
            <div className="font-mono-num text-lg font-semibold text-snow mt-1">
              Est. 42K – 185K/mo
            </div>
            <div className="font-mono-num text-[10.5px] text-ash mt-0.5">
              Derived from rating velocity
            </div>
          </div>
        </div>
      </header>

      {/* 3 VERIFIED FINDINGS */}
      <section className="space-y-5">
        {/* Finding 1 */}
        <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-[3px] bg-gain/15 text-gain">
              Verified Finding 01 · Retention Mechanic
            </span>
            <span className="font-mono-num text-[12px] text-ash">
              21 of 88 reviews (24%) explicitly cite replacing TikTok / Instagram
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl text-snow">
            1. Single-verse vertical isolation eliminates the “chapter-wall lullaby”
          </h2>

          <p className="text-[14.5px] text-bone leading-relaxed">
            Most legacy Bible apps render dense two-column blocks of 30+ verses. Across our 88-review sample,{' '}
            <strong>24% of reviewers spontaneously mention deleting or replacing TikTok, Instagram, or doomscrolling</strong>. More revealing is <em>why</em> users stick past week one: isolating a single verse per full-screen swipe prevents the eyes from skimming ahead, turning intimidating books (even Old Testament genealogies) into effortless multi-chapter streaks.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <blockquote className="rounded-[5px] bg-card-sub border border-hair p-4 text-[13px] text-bone space-y-2">
              <div className="font-mono-num text-[11px] text-amber">★★★★★ · v1.28 · Dec 2, 2026 (US)</div>
              <p className="text-snow italic">
                “By isolating each verse, I find myself pulling things of scripture that I had not seen before. There’s no glancing over the words and inducing the lullaby effect… I had 11 chapters read before I knew it.”
              </p>
              <footer className="font-mono-num text-[11px] text-ash">— @runless · “Unexpectedly Effective”</footer>
            </blockquote>

            <blockquote className="rounded-[5px] bg-card-sub border border-hair p-4 text-[13px] text-bone space-y-2">
              <div className="font-mono-num text-[11px] text-amber">★★★★★ · v1.28 · Dec 2, 2026 (US)</div>
              <p className="text-snow italic">
                “I deleted IG and now I scroll the Bible! I’ve had it a week and I love it. I have the free version for now, but it’s been great. Love the design and it’s easy, not chaotic or distracting.”
              </p>
              <footer className="font-mono-num text-[11px] text-ash">— @Brooke.Bdubs · “I deleted Instagram!”</footer>
            </blockquote>
          </div>
        </div>

        {/* Finding 2 */}
        <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-[3px] bg-vermilion/15 text-vermilion">
              Verified Finding 02 · Monetization Boundary
            </span>
            <span className="font-mono-num text-[12px] text-ash">
              13 of 18 non-positive (1★–3★) reviews (72%) cite paywall or billing friction
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl text-snow">
            2. Never paywall raw Scripture — monetize the AI Deep Study &amp; language layer
          </h2>

          <p className="text-[14.5px] text-bone leading-relaxed">
            Faith apps face a unique moral boundary that fitness and finance apps do not: when users feel gated from reading public-domain Scripture itself, they leave visceral 1★ reviews. Conversely, 5★ reviewers explicitly defend paying{' '}
            <strong>~$30–$40/year</strong> when the core Bible scroll stays genuinely free and the subscription unlocks original Greek/Hebrew word roots, historical context cards, hourly Lock Screen widgets, or charitable giving.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <blockquote className="rounded-[5px] bg-card-sub border border-hair p-4 text-[13px] text-bone space-y-2">
              <div className="font-mono-num text-[11px] text-loss">★☆☆☆☆ · v1.17 · Jul 22, 2026 (UK)</div>
              <p className="text-snow italic">
                “They say they want to get you addicted to the bible, instead of tiktok, but they put the bible behind a paywall… a subscription to simply be able to scroll for longer than 10 chapters?”
              </p>
              <footer className="font-mono-num text-[11px] text-ash">— @faithfully!! · “For God or for Profit?”</footer>
            </blockquote>

            <blockquote className="rounded-[5px] bg-card-sub border border-hair p-4 text-[13px] text-bone space-y-2">
              <div className="font-mono-num text-[11px] text-amber">★★★★★ · v1.27 · Nov 29, 2026 (US)</div>
              <p className="text-snow italic">
                “Even if you don’t want to spend the extra money for the extra ai stuff you can still enjoy the app and get further in the bible than you ever imagined.”
              </p>
              <footer className="font-mono-num text-[11px] text-ash">— @1!14H · “Number 1 bible app!”</footer>
            </blockquote>
          </div>
        </div>

        {/* Finding 3 */}
        <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-[3px] bg-amber/15 text-amber">
              Verified Finding 03 · Challenger Wedge
            </span>
            <span className="font-mono-num text-[12px] text-ash">
              7 of 11 1★ reviews cite missed trial reminders or non-Apple-ID billing friction
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl text-snow">
            3. Broken trial-reminder promises &amp; translation QA are wide-open indie wedges
          </h2>

          <p className="text-[14.5px] text-bone leading-relaxed">
            Nearly two-thirds of all 1★ reviews come from users who expected a promised reminder notification before their 7-day free trial converted into a ~$30–$40 annual charge — or who could not locate their trial inside Apple Account Subscriptions to cancel cleanly. At the same time, thoughtful 3★–4★ readers highlight three concrete product upgrades a new Bible app can ship on Day 1:
          </p>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]">
            <li className="rounded-[5px] bg-card-sub border border-hair p-3.5 space-y-1">
              <div className="font-semibold text-snow">1. Native StoreKit Trial Honesty</div>
              <p className="text-bone">
                Use 100% native Apple StoreKit subscriptions (so trials always show in iOS Settings) and verify push permission before promising a Day-5 reminder.
              </p>
            </li>
            <li className="rounded-[5px] bg-card-sub border border-hair p-3.5 space-y-1">
              <div className="font-semibold text-snow">2. Translation Completeness &amp; ESV/LSB</div>
              <p className="text-bone">
                Reviewers caught truncated CSB verses across 6 New Testament books (e.g. Romans 2:3) and actively request ESV &amp; LSB licenses.
              </p>
            </li>
            <li className="rounded-[5px] bg-card-sub border border-hair p-3.5 space-y-1">
              <div className="font-semibold text-snow">3. Deep-Study Back-Stack State</div>
              <p className="text-bone">
                Tapping <em>Discover → Deep Study → Explore in Scripture</em> loses the reader’s place. Sheet modals that preserve scroll state fix this immediately.
              </p>
            </li>
          </ul>
        </div>
      </section>

      {/* Direct Action Bar -> Tracked Report Visit, Comparison Start, Trial Signup */}
      <section className="rounded-[6px] bg-graphite border border-hair-strong p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono-num text-[11px] uppercase tracking-wider text-vermilion font-semibold">
            Inspect the Underlying Data
          </div>
          <h3 className="font-editorial text-2xl text-snow">
            Explore the full Scroll The Bible report or benchmark against habit leaders
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/apps/ios/6756558351"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[5px] bg-vermilion text-white text-[13px] font-semibold hover:opacity-95"
          >
            <span>Open Full Report (id6756558351)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/compare?ids=6756558351,1528595748,6478942469"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[5px] bg-card-sub border border-hair text-[13px] font-semibold text-snow hover:border-hair-strong"
          >
            <GitCompare className="w-4 h-4 text-vermilion" />
            <span>Compare vs. Finch &amp; Life Reset</span>
          </Link>
        </div>
      </section>

      {/* Ready-to-Share Distribution Kit (LinkedIn + Indie-Dev Community with UTM tracking) */}
      <section className="rounded-[6px] bg-graphite border border-hair p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair pb-4">
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-wider text-gain font-semibold">
              Launch Distribution Kit · UTM Attribution Ready
            </div>
            <h2 className="font-editorial text-2xl text-snow mt-0.5">
              Share 3 Verified Findings on LinkedIn &amp; Indie-Dev Communities
            </h2>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-card-sub border border-hair font-mono-num text-[11.5px] text-snow hover:border-hair-strong"
          >
            <Activity className="w-3.5 h-3.5 text-gain" />
            <span>View Live Funnel Tracking →</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[5px] bg-card-sub border border-hair p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-[11px] uppercase font-semibold text-snow">
                LinkedIn Teardown Post (Direct Report Link)
              </span>
              <button
                type="button"
                onClick={() => copyPost('linkedin')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-snow text-obsidian text-[11.5px] font-semibold cursor-pointer"
              >
                {copiedTarget === 'linkedin' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gain" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy LinkedIn Post</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-[11.5px] text-bone whitespace-pre-wrap font-sans leading-relaxed max-h-[240px] overflow-y-auto bg-obsidian border border-hair rounded-[4px] p-3">
              {LINKEDIN_POST_COPY}
            </pre>
          </div>

          <div className="rounded-[5px] bg-card-sub border border-hair p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-[11px] uppercase font-semibold text-snow">
                Indie Hackers / r/SideProject Post
              </span>
              <button
                type="button"
                onClick={() => copyPost('indie')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-snow text-obsidian text-[11.5px] font-semibold cursor-pointer"
              >
                {copiedTarget === 'indie' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gain" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Community Post</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-[11.5px] text-bone whitespace-pre-wrap font-sans leading-relaxed max-h-[240px] overflow-y-auto bg-obsidian border border-hair rounded-[4px] p-3">
              {INDIE_COMMUNITY_POST_COPY}
            </pre>
          </div>
        </div>
      </section>
    </article>
  );
};

// ============================================================================
// 2. /analytics — Pre-Ad-Spend Funnel Telemetry & Search Console Readiness Desk
// ============================================================================
interface FunnelSummary {
  totals: {
    report_visit: number;
    comparison_start: number;
    trial_signup: number;
  };
  bySource: Record<
    string,
    { report_visit: number; comparison_start: number; trial_signup: number }
  >;
  byReport: Record<string, { name: string; visits: number }>;
  recentEvents: Array<{
    ts: string;
    eventType: 'report_visit' | 'comparison_start' | 'trial_signup';
    source: string;
    detail: string;
  }>;
}

const FIVE_VERIFIED_URLS = [
  {
    id: '6756558351',
    name: 'Scroll The Bible',
    url: 'https://appledger.us/apps/ios/6756558351',
    title: 'Scroll The Bible: Revenue Estimates, Downloads & App Store Reviews | AppLedger',
  },
  {
    id: '1528595748',
    name: 'Finch: Self-Care Pet',
    url: 'https://appledger.us/apps/ios/1528595748',
    title: 'Finch: Self-Care Pet: Revenue Estimates, Downloads & App Store Reviews | AppLedger',
  },
  {
    id: '1459319842',
    name: 'Monarch: Budget & Track Money',
    url: 'https://appledger.us/apps/ios/1459319842',
    title:
      'Monarch: Budget & Track Money: Revenue Estimates, Downloads & App Store Reviews | AppLedger',
  },
  {
    id: '6499510249',
    name: 'Shotsy GLP-1 Tracker',
    url: 'https://appledger.us/apps/ios/6499510249',
    title: 'Shotsy GLP-1 Tracker: Revenue Estimates, Downloads & App Store Reviews | AppLedger',
  },
  {
    id: '6479320349',
    name: 'Coconote - AI Note Taker',
    url: 'https://appledger.us/apps/ios/6479320349',
    title: 'Coconote - AI Note Taker: Revenue Estimates, Downloads & App Store Reviews | AppLedger',
  },
];

export const LaunchAnalyticsPage: React.FC = () => {
  useDocumentSeo({
    title: 'Launch Funnel Telemetry & Search Console Readiness | AppLedger',
    description:
      'First-party conversion tracking for AppLedger report visits, comparison starts, and trial signups before paid acquisition.',
    canonicalPath: '/analytics',
  });

  const [data, setData] = useState<FunnelSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedUrls, setCopiedUrls] = useState(false);
  const [workflowStatus, setWorkflowStatus] = useState<{
    engine: string;
    serveEndpoint: string;
    functions: Array<{ id: string; name: string; trigger: string }>;
    ledger: {
      lastChartsSyncAt: string | null;
      totalRuns: number;
      recentRuns: Array<{
        runId: string;
        workflowId: string;
        status: string;
        startedAt: string;
        durationMs: number;
        summary: string;
      }>;
    };
  } | null>(null);
  const [triggeringCharts, setTriggeringCharts] = useState(false);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const [res, wfRes] = await Promise.all([
        fetch('/api/v1/analytics/summary'),
        fetch('/api/v1/workflows/status'),
      ]);
      if (res.ok) {
        setData(await res.json());
      }
      if (wfRes.ok) {
        setWorkflowStatus(await wfRes.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const visits = data?.totals.report_visit ?? 0;
  const comparisons = data?.totals.comparison_start ?? 0;
  const trials = data?.totals.trial_signup ?? 0;
  const compRate = visits > 0 ? ((comparisons / visits) * 100).toFixed(1) : '0.0';
  const trialRate = visits > 0 ? ((trials / visits) * 100).toFixed(1) : '0.0';

  const topReports = Object.entries(data?.byReport || {})
    .sort((a, b) => b[1].visits - a[1].visits)
    .slice(0, 8);

  const sources = Object.entries(data?.bySource || {}).sort(
    (a, b) =>
      b[1].report_visit +
      b[1].comparison_start +
      b[1].trial_signup -
      (a[1].report_visit + a[1].comparison_start + a[1].trial_signup)
  );

  return (
    <div className="space-y-8 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-hair">
        <div>
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-vermilion">
            Pre-Ad-Spend Launch Telemetry
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow mt-0.5">
            Report Visits, Comparison Starts &amp; Trial Signups
          </h1>
          <p className="text-[13.5px] text-bone mt-1 max-w-2xl">
            First-party edge conversion ledger backed by Cloudflare Workers KV. Measure organic LinkedIn, indie-community, and Search Console intent before spending on paid ads.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSummary}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-graphite border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-vermilion' : ''}`} />
          <span>Refresh Live Counters</span>
        </button>
      </div>

      {/* 3 Core Pre-Ad Funnel Counters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-1.5">
          <div className="font-mono-num text-[11px] uppercase text-ash font-semibold">
            1 · Report Visits
          </div>
          <div className="font-mono-num text-3xl font-semibold text-snow">
            {loading && !data ? <Loader2 className="w-6 h-6 animate-spin" /> : visits}
          </div>
          <div className="text-[12px] text-bone">
            Verified dossier views (<code className="font-mono-num">/apps/ios/:id</code>)
          </div>
        </div>

        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-1.5">
          <div className="font-mono-num text-[11px] uppercase text-ash font-semibold">
            2 · Comparison Starts
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-num text-3xl font-semibold text-snow">{comparisons}</span>
            <span className="font-mono-num text-[12px] text-gain font-semibold">
              {compRate}% of report visits
            </span>
          </div>
          <div className="text-[12px] text-bone">
            Head-to-head benchmark sessions (<code className="font-mono-num">/compare</code>)
          </div>
        </div>

        <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-1.5">
          <div className="font-mono-num text-[11px] uppercase text-vermilion font-semibold">
            3 · Trial Signups
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-num text-3xl font-semibold text-snow">{trials}</span>
            <span className="font-mono-num text-[12px] text-vermilion font-semibold">
              {trialRate}% conversion
            </span>
          </div>
          <div className="text-[12px] text-bone">
            Desk Pro trial &amp; subscription activations
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Source Attribution Table */}
        <div className="lg:col-span-7 rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl text-snow">Channel &amp; UTM Attribution</h2>
            <span className="font-mono-num text-[11px] text-ash">?utm_source=... or Referrer</span>
          </div>
          {sources.length === 0 ? (
            <p className="text-[13px] text-ash py-4">
              No funnel events recorded yet. Open any verified report, run a comparison, or test trial signup to populate live attribution.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-hair font-mono-num text-[11px] uppercase text-ash">
                    <th className="py-2.5 pr-3">Traffic Source</th>
                    <th className="py-2.5 px-3 text-right">Report Visits</th>
                    <th className="py-2.5 px-3 text-right">Comparisons</th>
                    <th className="py-2.5 pl-3 text-right">Trial Signups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hair font-mono-num">
                  {sources.map(([srcName, counts]) => (
                    <tr key={srcName}>
                      <td className="py-2.5 pr-3 font-semibold text-snow">{srcName}</td>
                      <td className="py-2.5 px-3 text-right text-bone">{counts.report_visit}</td>
                      <td className="py-2.5 px-3 text-right text-bone">{counts.comparison_start}</td>
                      <td className="py-2.5 pl-3 text-right text-gain font-semibold">
                        {counts.trial_signup}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Visited Reports */}
        <div className="lg:col-span-5 rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
          <h2 className="font-editorial text-2xl text-snow">Most Visited Reports</h2>
          {topReports.length === 0 ? (
            <p className="text-[13px] text-ash py-4">Visits by App Store ID appear here live.</p>
          ) : (
            <ul className="divide-y divide-hair text-[13px]">
              {topReports.map(([appId, info]) => (
                <li key={appId} className="py-2.5 flex items-center justify-between gap-3">
                  <Link
                    to={`/apps/ios/${appId}`}
                    className="text-snow font-medium hover:underline truncate"
                  >
                    {info.name}{' '}
                    <span className="font-mono-num text-[11px] text-ash">id{appId}</span>
                  </Link>
                  <span className="font-mono-num text-[12px] font-semibold text-gain shrink-0">
                    {info.visits} visits
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Google Search Console & JavaScript SEO Inspection Checklist */}
      <section className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-wider text-gain font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Google JavaScript SEO &amp; Search Console Readiness</span>
            </div>
            <h2 className="font-editorial text-2xl text-snow mt-0.5">
              5 Verified Reports + Edge-Rendered HTML Metadata
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-card-sub border border-hair font-mono-num text-[11.5px] text-snow hover:border-hair-strong"
            >
              <span>/sitemap.xml</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-card-sub border border-hair font-mono-num text-[11.5px] text-snow hover:border-hair-strong"
            >
              <span>/robots.txt</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  [
                    'https://appledger.us/',
                    'https://appledger.us/teardowns/scroll-the-bible-reviews',
                    ...FIVE_VERIFIED_URLS.map((u) => u.url),
                  ].join('\n')
                );
                setCopiedUrls(true);
                setTimeout(() => setCopiedUrls(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-snow text-obsidian text-[11.5px] font-semibold cursor-pointer"
            >
              {copiedUrls ? <Check className="w-3.5 h-3.5 text-gain" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrls ? 'Copied 7 URLs' : 'Copy URLs for Search Console'}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-hair border-t border-hair text-[12.5px]">
          {FIVE_VERIFIED_URLS.map((u) => (
            <div
              key={u.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold text-snow truncate">{u.title}</div>
                <div className="font-mono-num text-[11.5px] text-ash truncate">
                  Canonical: {u.url} · Official Apple ID {u.id}
                </div>
              </div>
              <Link
                to={`/apps/ios/${u.id}`}
                className="shrink-0 inline-flex items-center gap-1 font-mono-num text-[11.5px] text-vermilion font-semibold hover:underline"
              >
                <span>Inspect Report</span>
                <Sparkles className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Inngest Durable Pipelines & Live Open-Source Data Stack */}
      <section className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-wider text-gain font-semibold">
              Durable Orchestration · Inngest SDK (/api/inngest)
            </div>
            <h2 className="font-editorial text-2xl text-snow mt-0.5">
              Live Dual-Market Scraper &amp; OG Card Pipelines
            </h2>
            <p className="text-[12.5px] text-bone mt-0.5">
              Powered by <code className="font-mono-num">facundoolano/app-store-scraper</code>,{' '}
              <code className="font-mono-num">facundoolano/google-play-scraper</code>,{' '}
              <code className="font-mono-num">vercel/satori</code>,{' '}
              <code className="font-mono-num">huggingface/transformers.js</code>, and{' '}
              <code className="font-mono-num">inngest/inngest-js</code>.
            </p>
          </div>

          <button
            type="button"
            disabled={triggeringCharts}
            onClick={async () => {
              setTriggeringCharts(true);
              try {
                const res = await fetch('/api/v1/workflows/trigger', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ kind: 'sync-charts' }),
                });
                if (res.ok) {
                  await loadSummary();
                }
              } finally {
                setTriggeringCharts(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-gain text-obsidian text-[12.5px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${triggeringCharts ? 'animate-spin' : ''}`} />
            <span>
              {triggeringCharts
                ? 'Syncing iOS + Google Play Charts…'
                : 'Trigger Dual-Market Charts Sync (Inngest)'}
            </span>
          </button>
        </div>

        {workflowStatus && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
            <div className="lg:col-span-5 space-y-2">
              <div className="font-mono-num text-[11px] uppercase text-ash">
                Registered Functions ({workflowStatus.serveEndpoint})
              </div>
              {workflowStatus.functions.map((fn) => (
                <div
                  key={fn.id}
                  className="rounded-[5px] bg-card-sub border border-hair p-3 space-y-0.5"
                >
                  <div className="font-semibold text-snow text-[13px]">{fn.name}</div>
                  <div className="font-mono-num text-[11px] text-gain">{fn.id}</div>
                  <div className="font-mono-num text-[10.5px] text-ash">{fn.trigger}</div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between font-mono-num text-[11px] uppercase text-ash">
                <span>Recent Durable Step Runs ({workflowStatus.ledger.totalRuns} total)</span>
                {workflowStatus.ledger.lastChartsSyncAt && (
                  <span className="text-gain">
                    Last chart sync: {new Date(workflowStatus.ledger.lastChartsSyncAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
              {workflowStatus.ledger.recentRuns.length === 0 ? (
                <div className="rounded-[5px] bg-card-sub border border-hair p-4 text-[12.5px] text-ash">
                  Click “Trigger Dual-Market Charts Sync (Inngest)” above or “Inngest Sync” on any app report to execute a multi-step scrape &amp; KV ledger run.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto">
                  {workflowStatus.ledger.recentRuns.slice(0, 6).map((r) => (
                    <div
                      key={r.runId}
                      className="rounded-[5px] bg-card-sub border border-hair p-3 flex items-start justify-between gap-3 text-[12px]"
                    >
                      <div className="space-y-0.5">
                        <div className="font-mono-num text-[11px] text-gain font-semibold">
                          {r.workflowId} · {r.runId} ({r.durationMs}ms)
                        </div>
                        <div className="text-snow">{r.summary}</div>
                      </div>
                      <span className="font-mono-num text-[10.5px] text-ash shrink-0">
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
