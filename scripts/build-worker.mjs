import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'dist-worker');
fs.mkdirSync(outDir, { recursive: true });

/**
 * Edge-compatible shims so `app-store-scraper` and `google-play-scraper`
 * execute natively inside Cloudflare Workers using global `fetch()`.
 */
const dualScraperEdgePlugin = {
  name: 'dual-scraper-edge',
  setup(build) {
    const SHIMS = {
      request: `
        const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
        function req(opts, cb) {
          let url = typeof opts === 'string' ? opts : opts.url;
          if (url.startsWith('http://ax.itunes.apple.com')) {
            url = url.replace('http://ax.itunes.apple.com', 'https://itunes.apple.com').replace('//limit=', '/limit=');
          }
          const headers = Object.assign({ 'User-Agent': UA }, opts.headers || {});
          fetch(url, { method: opts.method || 'GET', headers, body: opts.body })
            .then(async (res) => {
              const body = await res.text();
              cb(null, { statusCode: res.status }, body);
            })
            .catch((err) => cb(err));
        }
        module.exports = req;
      `,
      got: `
        const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
        function gotReq(input) {
          const opts = typeof input === 'string' ? { url: input } : (input || {});
          const headers = Object.assign(
            { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
            opts.headers || {}
          );
          return fetch(opts.url, {
            method: opts.method || 'GET',
            headers,
            body: opts.body,
            redirect: 'follow',
          }).then(async (res) => {
            const body = await res.text();
            if (!res.ok) {
              const err = new Error('HTTP ' + res.status);
              err.response = { statusCode: res.status, body };
              throw err;
            }
            return { statusCode: res.status, body };
          });
        }
        module.exports = gotReq;
      `,
      'tough-cookie': `
        class CookieJar {}
        module.exports = { CookieJar };
      `,
      url: `
        module.exports = { URL: globalThis.URL };
      `,
      querystring: `
        module.exports = {
          stringify(obj) {
            const sp = new URLSearchParams();
            for (const [k, v] of Object.entries(obj || {})) {
              if (v !== undefined && v !== null) sp.set(k, String(v));
            }
            return sp.toString();
          },
        };
      `,
      'throttled-request': `
        module.exports = function(req) {
          const fn = function(opts, cb) { return req(opts, cb); };
          fn.configure = function() {};
          return fn;
        };
      `,
      debug: `module.exports = function() { return function() {}; };`,
      memoizee: `module.exports = function(fn) { return fn; };`,
      'temporal-polyfill': `module.exports = { Temporal: globalThis.Temporal || {} };`,
      cheerio: `
        function stripHtmlToText(str) {
          return String(str || '')
            .replace(/<br\\s*\\/?>/gi, '\\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>');
        }
        module.exports = {
          load(html) {
            const cleanHtml = String(html || '');
            return function $(sel) {
              if (sel === '.rating-count') {
                const m = cleanHtml.match(/class=["']rating-count["'][^>]*>([^<]*)</i);
                const digits = m ? m[1].replace(/,/g, '') : '';
                return { text: () => digits };
              }
              if (sel === '.vote .total') {
                const totals = [...cleanHtml.matchAll(/class=["']total["'][^>]*>([^<]*)</gi)].map((m) =>
                  m[1].replace(/,/g, '').trim()
                );
                return {
                  map: (fn) => ({
                    get: () => totals.map((t, i) => fn(i, t)),
                  }),
                };
              }
              if (sel === 'div') {
                return { text: () => stripHtmlToText(cleanHtml) };
              }
              if (typeof sel === 'string') {
                return { text: () => stripHtmlToText(sel) };
              }
              return { text: () => '' };
            };
          },
        };
      `,
      xml2js: `
        module.exports = {
          parseString(xml, cb) {
            const terms = [...String(xml || '').matchAll(/<key>term<\\/key>\\s*<string>([^<]+)<\\/string>/gi)].map((m) => ({
              string: [m[1].replace(/&amp;/g, '&')],
            }));
            cb(null, { plist: { dict: [{ array: [{ dict: terms }] }] } });
          },
        };
      `,
    };

    build.onResolve(
      {
        filter:
          /^(request|got|tough-cookie|url|querystring|throttled-request|debug|memoizee|temporal-polyfill|cheerio|xml2js)$/,
      },
      (args) => ({ path: args.path, namespace: 'edge-shim' })
    );
    build.onLoad({ filter: /.*/, namespace: 'edge-shim' }, (args) => ({
      contents: SHIMS[args.path],
      loader: 'js',
    }));
  },
};

const outfile = path.join(outDir, 'index.js');
await esbuild.build({
  entryPoints: [path.join(projectRoot, 'worker/index.ts')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  plugins: [dualScraperEdgePlugin],
  outfile,
});

const bytes = fs.statSync(outfile).size;
console.log(`Bundled Cloudflare Worker -> ${outfile} (${bytes} bytes)`);
