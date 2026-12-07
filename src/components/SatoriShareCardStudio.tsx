import React, { useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import type { AppRecord } from '../types/appmonkey';
import { buildSatoriAppVNode } from '../../server/satoriOg';

let cachedFontBuf: ArrayBuffer | null = null;

async function loadJakartaFont(): Promise<ArrayBuffer> {
  if (cachedFontBuf) return cachedFontBuf;
  const res = await fetch(
    'https://cdn.jsdelivr.net/fontsource/fonts/plus-jakarta-sans@latest/latin-700-normal.ttf'
  );
  if (!res.ok) throw new Error(`Font HTTP ${res.status}`);
  cachedFontBuf = await res.arrayBuffer();
  return cachedFontBuf;
}

export const SatoriShareCardStudio: React.FC<{ app: AppRecord }> = ({ app }) => {
  const [renderingSatori, setRenderingSatori] = useState(false);
  const [satoriSvg, setSatoriSvg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [rendererMode, setRendererMode] = useState<'edge-og' | 'vercel-satori'>('edge-og');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const ogEndpointUrl = `https://appledger.us/api/v1/og/${app.platform}/${encodeURIComponent(
    app.id
  )}`;
  const relativeOgUrl = `/api/v1/og/${app.platform}/${encodeURIComponent(app.id)}`;

  const runVercelSatori = async () => {
    setRenderingSatori(true);
    setStatusNote('Loading Vercel Satori Yoga layout + Plus Jakarta Sans font…');
    try {
      const [{ default: satori }, fontData] = await Promise.all([
        import('satori'),
        loadJakartaFont(),
      ]);
      const svg = await satori(buildSatoriAppVNode(app), {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: 'Plus Jakarta Sans',
            data: fontData,
            weight: 700,
            style: 'normal',
          },
        ],
      });
      setSatoriSvg(svg);
      setRendererMode('vercel-satori');
      setStatusNote('Rendered vector glyph paths via vercel/satori & synced to edge OG cache.');

      // Warm Cloudflare KV cache so LinkedIn / Twitter / Slack bots receive the exact Satori glyph SVG
      fetch('/api/v1/og/cache', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: `${app.platform}:${app.id}`, svg }),
      }).catch(() => {});
    } catch (err) {
      setStatusNote(
        `Using server OG SVG endpoint (${err instanceof Error ? err.message : 'fallback'})`
      );
    } finally {
      setRenderingSatori(false);
    }
  };

  const downloadPng = async () => {
    try {
      let svgText = satoriSvg;
      if (!svgText) {
        const res = await fetch(relativeOgUrl);
        svgText = await res.text();
      }
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('SVG rasterize failed'));
        img.src = blobUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0A0D12';
        ctx.fillRect(0, 0, 1200, 630);
        ctx.drawImage(img, 0, 0, 1200, 630);
      }
      URL.revokeObjectURL(blobUrl);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${app.id}-appledger-satori-card.png`;
      a.click();
    } catch {
      window.open(relativeOgUrl, '_blank');
    }
  };

  const copyOgLink = () => {
    navigator.clipboard.writeText(ogEndpointUrl).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const previewSrc = satoriSvg
    ? `data:image/svg+xml;utf8,${encodeURIComponent(satoriSvg)}`
    : relativeOgUrl;

  return (
    <div className="rounded-[6px] bg-card-sub border border-hair p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-gain" />
          <span className="text-[12.5px] font-semibold text-snow">
            Social &amp; OpenGraph Share Card (Vercel Satori · 1200×630)
          </span>
          <span className="px-2 py-0.5 rounded-[4px] bg-obsidian border border-hair font-mono-num text-[10.5px] text-gain">
            {rendererMode === 'vercel-satori' ? 'Satori Vector Glyphs' : 'Live Edge OG'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runVercelSatori}
            disabled={renderingSatori}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-emerald-500/15 border border-emerald-500/35 text-[11.5px] font-semibold text-gain hover:bg-emerald-500/25 cursor-pointer disabled:opacity-60"
          >
            {renderingSatori ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{renderingSatori ? 'Rendering Satori…' : 'Vectorize with Satori'}</span>
          </button>

          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-obsidian border border-hair text-[11.5px] font-medium text-snow hover:border-hair-strong cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={copyOgLink}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-obsidian border border-hair text-[11.5px] font-medium text-bone hover:text-snow cursor-pointer"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-gain" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Copied OG URL' : 'Copy OG URL'}</span>
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="font-mono-num text-[11px] text-bone">{statusNote}</div>
      )}

      <div className="rounded-[5px] overflow-hidden border border-hair bg-obsidian aspect-[1200/630] max-w-xl">
        <img
          src={previewSrc}
          alt={`${app.name} OpenGraph card`}
          className="w-full h-full object-contain"
        />
      </div>
    </div>
  );
};
