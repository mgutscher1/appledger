import type { AppReviewItem } from '../types/appmonkey';

export interface NeuralReviewScore {
  reviewId: string;
  label: 'POSITIVE' | 'NEGATIVE';
  confidencePct: number;
  starMismatch: boolean; // e.g. 4-5★ rating with NEGATIVE neural polarity (hidden churn signal)
}

export interface NeuralAuditSummary {
  modelId: string;
  backend: 'webgpu' | 'wasm-simd';
  inferenceMs: number;
  analyzedCount: number;
  positiveCount: number;
  negativeCount: number;
  hiddenChurnCount: number;
  avgConfidencePct: number;
  byReviewId: Record<string, NeuralReviewScore>;
}

// Singleton cached classifier pipeline across dossier switches
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedClassifierPromise: Promise<{ fn: any; backend: 'webgpu' | 'wasm-simd' }> | null = null;

export async function runTransformersReviewAudit(
  reviews: AppReviewItem[],
  onStatus?: (msg: string) => void
): Promise<NeuralAuditSummary> {
  const sample = reviews.slice(0, 16);
  if (sample.length === 0) {
    return {
      modelId: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
      backend: 'wasm-simd',
      inferenceMs: 0,
      analyzedCount: 0,
      positiveCount: 0,
      negativeCount: 0,
      hiddenChurnCount: 0,
      avgConfidencePct: 0,
      byReviewId: {},
    };
  }

  onStatus?.('Loading @huggingface/transformers runtime…');
  const { pipeline, env } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const hasWebGpu =
    typeof navigator !== 'undefined' && 'gpu' in navigator && Boolean((navigator as unknown as { gpu?: unknown }).gpu);

  if (!cachedClassifierPromise) {
    cachedClassifierPromise = (async () => {
      const modelId = 'Xenova/distilbert-base-uncased-finetuned-sst-2-english';
      if (hasWebGpu) {
        try {
          onStatus?.('Initializing WebGPU DistilBERT sentiment pipeline (q8)…');
          const fn = await pipeline('sentiment-analysis', modelId, {
            device: 'webgpu',
            dtype: 'q8',
            progress_callback: (p: { status?: string; progress?: number; file?: string }) => {
              if (typeof p?.progress === 'number') {
                onStatus?.(
                  `Downloading ${p.file || 'ONNX weights'}: ${Math.round(p.progress)}%`
                );
              }
            },
          });
          return { fn, backend: 'webgpu' as const };
        } catch {
          // Fall back cleanly to ONNX WASM SIMD
        }
      }
      onStatus?.('Initializing ONNX WASM SIMD DistilBERT pipeline (q8)…');
      const fn = await pipeline('sentiment-analysis', modelId, {
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (p: { status?: string; progress?: number; file?: string }) => {
          if (typeof p?.progress === 'number') {
            onStatus?.(`Downloading ${p.file || 'ONNX weights'}: ${Math.round(p.progress)}%`);
          }
        },
      });
      return { fn, backend: 'wasm-simd' as const };
    })().catch((err) => {
      cachedClassifierPromise = null;
      throw err;
    });
  }

  const { fn: classifier, backend } = await cachedClassifierPromise;
  onStatus?.(`Running neural inference on ${sample.length} live customer reviews…`);

  const texts = sample.map((r) => `${r.title}. ${r.body}`.slice(0, 420));
  const t0 = performance.now();
  const rawOutputs = (await classifier(texts)) as Array<{ label: string; score: number }>;
  const inferenceMs = Math.round(performance.now() - t0);

  const byReviewId: Record<string, NeuralReviewScore> = {};
  let positiveCount = 0;
  let negativeCount = 0;
  let hiddenChurnCount = 0;
  let confSum = 0;

  sample.forEach((rev, idx) => {
    const out = rawOutputs[idx] || { label: 'POSITIVE', score: 0.5 };
    const label: 'POSITIVE' | 'NEGATIVE' =
      String(out.label).toUpperCase().includes('NEG') ? 'NEGATIVE' : 'POSITIVE';
    const confidencePct = Number(((out.score || 0.5) * 100).toFixed(1));
    const starMismatch = rev.rating >= 4 && label === 'NEGATIVE';

    if (label === 'POSITIVE') positiveCount += 1;
    else negativeCount += 1;
    if (starMismatch) hiddenChurnCount += 1;
    confSum += confidencePct;

    byReviewId[rev.id] = {
      reviewId: rev.id,
      label,
      confidencePct,
      starMismatch,
    };
  });

  return {
    modelId: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
    backend,
    inferenceMs,
    analyzedCount: sample.length,
    positiveCount,
    negativeCount,
    hiddenChurnCount,
    avgConfidencePct: Number((confSum / sample.length).toFixed(1)),
    byReviewId,
  };
}
