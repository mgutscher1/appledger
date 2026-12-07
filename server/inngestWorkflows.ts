import { Inngest } from 'inngest';
import {
  androidTopChartsLive,
  hydrateAnyMarketApp,
  iosTopChartsLive,
  type KvLike,
} from './liveMarketScrapers.ts';

export interface WorkflowRunEntry {
  runId: string;
  workflowId: string;
  eventName: string;
  status: 'completed' | 'queued' | 'failed';
  startedAt: string;
  durationMs: number;
  summary: string;
  stepsCompleted: string[];
}

export interface WorkflowLedger {
  lastChartsSyncAt: string | null;
  totalRuns: number;
  recentRuns: WorkflowRunEntry[];
}

const WORKFLOW_LEDGER_KEY = 'inngest:runs:v1';

// Shared Inngest client (https://github.com/inngest/inngest-js)
export const inngest = new Inngest({
  id: 'appledger',
  isDev: true,
});

let activeKvRef: KvLike | undefined;
export function bindWorkflowKv(kv?: KvLike): void {
  activeKvRef = kv;
}

export async function loadWorkflowLedger(kv?: KvLike): Promise<WorkflowLedger> {
  const store = kv || activeKvRef;
  if (store) {
    try {
      const raw = await store.get(WORKFLOW_LEDGER_KEY);
      if (raw) return JSON.parse(raw) as WorkflowLedger;
    } catch {
      // ignore
    }
  }
  return {
    lastChartsSyncAt: null,
    totalRuns: 0,
    recentRuns: [],
  };
}

async function appendWorkflowRun(entry: WorkflowRunEntry, isChartSync = false, kv?: KvLike) {
  const store = kv || activeKvRef;
  if (!store) return;
  const ledger = await loadWorkflowLedger(store);
  ledger.totalRuns += 1;
  if (isChartSync) {
    ledger.lastChartsSyncAt = entry.startedAt;
  }
  ledger.recentRuns = [entry, ...ledger.recentRuns].slice(0, 20);
  await store.put(WORKFLOW_LEDGER_KEY, JSON.stringify(ledger), {
    expirationTtl: 60 * 60 * 24 * 30,
  });
}

/**
 * 1. Durable App Dossier Hydration Pipeline (app-store-scraper + google-play-scraper)
 */
export const hydrateMarketDossierFn = inngest.createFunction(
  {
    id: 'hydrate-market-dossier',
    name: 'Hydrate iOS & Android Market Dossier',
    triggers: [{ event: 'appledger/app.hydrate.requested' }],
  },
  async ({ event, step }) => {
    const t0 = Date.now();
    const evtData = (event.data || {}) as Record<string, unknown>;
    const platform: 'ios' | 'android' =
      evtData.platform === 'android' ? 'android' : 'ios';
    const appId = String(evtData.appId || '6756558351');

    const scraped = await step.run('scrape-live-store-dossier', async () => {
      const bundle = await hydrateAnyMarketApp(platform, appId, activeKvRef);
      return {
        found: Boolean(bundle),
        name: bundle?.app.name || appId,
        reviewsCount: bundle?.reviews.length || 0,
        competitorsCount: bundle?.competitors.length || 0,
        reviewSource: bundle?.synthesis.source || 'none',
      };
    });

    await step.run('record-pipeline-audit', async () => {
      await appendWorkflowRun({
        runId: `run_${Date.now().toString(36)}`,
        workflowId: 'hydrate-market-dossier',
        eventName: 'appledger/app.hydrate.requested',
        status: scraped.found ? 'completed' : 'failed',
        startedAt: new Date().toISOString(),
        durationMs: Date.now() - t0,
        summary: `${scraped.name} (${platform}:${appId}) · ${scraped.reviewsCount} live reviews (${scraped.reviewSource}), ${scraped.competitorsCount} competitors`,
        stepsCompleted: ['scrape-live-store-dossier', 'record-pipeline-audit'],
      });
      return { recorded: true };
    });

    return scraped;
  }
);

/**
 * 2. Scheduled & Event-Driven Dual-Market US Top Charts Sync (Cron every 6h + On-Demand)
 */
export const syncDualMarketChartsFn = inngest.createFunction(
  {
    id: 'sync-dual-market-top-charts',
    name: 'Sync Live US iOS & Google Play Top Charts',
    triggers: [
      { cron: 'TZ=America/Chicago 0 */6 * * *' },
      { event: 'appledger/charts.sync.requested' },
    ],
  },
  async ({ step }) => {
    const t0 = Date.now();

    const iosCounts = await step.run('sync-ios-app-store-charts', async () => {
      const [grossing, free] = await Promise.all([
        iosTopChartsLive('top-grossing', 15, activeKvRef),
        iosTopChartsLive('top-free', 15, activeKvRef),
      ]);
      return {
        grossingCount: grossing.length,
        freeCount: free.length,
        topGrossingLeader: grossing[0]?.name || 'N/A',
      };
    });

    const androidCounts = await step.run('sync-android-google-play-charts', async () => {
      const [grossing, free] = await Promise.all([
        androidTopChartsLive('top-grossing', 15, activeKvRef),
        androidTopChartsLive('top-free', 15, activeKvRef),
      ]);
      return {
        grossingCount: grossing.length,
        freeCount: free.length,
        topGrossingLeader: grossing[0]?.name || 'N/A',
      };
    });

    await step.run('record-charts-sync-ledger', async () => {
      await appendWorkflowRun(
        {
          runId: `sync_${Date.now().toString(36)}`,
          workflowId: 'sync-dual-market-top-charts',
          eventName: 'appledger/charts.sync.requested',
          status: 'completed',
          startedAt: new Date().toISOString(),
          durationMs: Date.now() - t0,
          summary: `Synced iOS (${iosCounts.grossingCount} grossing, #1 ${iosCounts.topGrossingLeader}) + Google Play (${androidCounts.grossingCount} grossing, #1 ${androidCounts.topGrossingLeader})`,
          stepsCompleted: [
            'sync-ios-app-store-charts',
            'sync-android-google-play-charts',
            'record-charts-sync-ledger',
          ],
        },
        true
      );
      return { ok: true };
    });

    return { ios: iosCounts, android: androidCounts };
  }
);

/**
 * 3. Durable Conversion Funnel Attribution Event Function
 */
export const recordConversionFunnelFn = inngest.createFunction(
  {
    id: 'record-conversion-funnel-event',
    name: 'Record Conversion Funnel Attribution',
    triggers: [{ event: 'appledger/funnel.event.recorded' }],
  },
  async ({ event, step }) => {
    const t0 = Date.now();
    const evtData = (event.data || {}) as Record<string, unknown>;
    await step.run('persist-funnel-attribution', async () => {
      await appendWorkflowRun({
        runId: `fnl_${Date.now().toString(36)}`,
        workflowId: 'record-conversion-funnel-event',
        eventName: 'appledger/funnel.event.recorded',
        status: 'completed',
        startedAt: new Date().toISOString(),
        durationMs: Date.now() - t0,
        summary: `${evtData.eventType || 'report_visit'} from ${evtData.source || 'direct'} (${evtData.detail || ''})`,
        stepsCompleted: ['persist-funnel-attribution'],
      });
      return { ok: true };
    });
    return { ok: true };
  }
);

export const inngestFunctions = [
  hydrateMarketDossierFn,
  syncDualMarketChartsFn,
  recordConversionFunnelFn,
];

/**
 * Executes a workflow on-demand from UI / API: dispatches to Inngest Cloud if INNGEST_EVENT_KEY
 * is present AND runs the durable step sequence into APPLEDGER_KV immediately so results are live.
 */
export async function triggerDurableWorkflow(
  opts:
    | { kind: 'sync-charts' }
    | { kind: 'hydrate-app'; platform: 'ios' | 'android'; appId: string },
  kv?: KvLike,
  inngestEventKey?: string
): Promise<{ entry: WorkflowRunEntry; ledger: WorkflowLedger }> {
  bindWorkflowKv(kv);
  const t0 = Date.now();

  if (inngestEventKey) {
    try {
      const clientWithKey = new Inngest({ id: 'appledger', eventKey: inngestEventKey });
      await clientWithKey.send(
        opts.kind === 'sync-charts'
          ? { name: 'appledger/charts.sync.requested', data: {} }
          : {
              name: 'appledger/app.hydrate.requested',
              data: { platform: opts.platform, appId: opts.appId },
            }
      );
    } catch {
      // continue with local/edge step execution
    }
  }

  let entry: WorkflowRunEntry;
  if (opts.kind === 'sync-charts') {
    const [iosG, iosF, gpG, gpF] = await Promise.all([
      iosTopChartsLive('top-grossing', 15, kv),
      iosTopChartsLive('top-free', 15, kv),
      androidTopChartsLive('top-grossing', 15, kv),
      androidTopChartsLive('top-free', 15, kv),
    ]);
    entry = {
      runId: `sync_${Date.now().toString(36)}`,
      workflowId: 'sync-dual-market-top-charts',
      eventName: 'appledger/charts.sync.requested',
      status: 'completed',
      startedAt: new Date().toISOString(),
      durationMs: Date.now() - t0,
      summary: `iOS (${iosG.length} grossing / ${iosF.length} free · #1 ${
        iosG[0]?.name || 'ChatGPT'
      }) + Google Play (${gpG.length} grossing / ${gpF.length} free · #1 ${
        gpG[0]?.name || 'Google One'
      })`,
      stepsCompleted: [
        'sync-ios-app-store-charts',
        'sync-android-google-play-charts',
        'record-charts-sync-ledger',
      ],
    };
    await appendWorkflowRun(entry, true, kv);
  } else {
    const bundle = await hydrateAnyMarketApp(opts.platform, opts.appId, kv);
    entry = {
      runId: `hyd_${Date.now().toString(36)}`,
      workflowId: 'hydrate-market-dossier',
      eventName: 'appledger/app.hydrate.requested',
      status: bundle ? 'completed' : 'failed',
      startedAt: new Date().toISOString(),
      durationMs: Date.now() - t0,
      summary: bundle
        ? `${bundle.app.name} (${opts.platform}:${opts.appId}) · ${bundle.reviews.length} live reviews (${bundle.synthesis.source}), ${bundle.competitors.length} similar apps`
        : `Could not hydrate ${opts.platform}:${opts.appId}`,
      stepsCompleted: ['scrape-live-store-dossier', 'record-pipeline-audit'],
    };
    await appendWorkflowRun(entry, false, kv);
  }

  const ledger = await loadWorkflowLedger(kv);
  return { entry, ledger };
}
