import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Terminal } from 'lucide-react';

export const McpConnectSection: React.FC = () => {
  const [assistant, setAssistant] = useState<'claude' | 'chatgpt'>('claude');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
  const mcpUrl = `${origin}/api/mcp`;
  const cliSnippet = `claude mcp add --transport http appledger ${mcpUrl}`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section>
      <div className="ledger-rule-double py-3 mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-num text-[11.5px] font-semibold text-vermilion">§ 07</span>
          <h2 className="font-editorial text-3xl text-snow">
            Wire AppLedger Directly Into {assistant === 'claude' ? 'Claude' : 'ChatGPT'} via MCP
          </h2>
        </div>

        <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
          <button
            type="button"
            onClick={() => setAssistant('claude')}
            className={`px-3.5 py-1 rounded-[3px] text-[12px] font-semibold cursor-pointer ${
              assistant === 'claude' ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
            }`}
          >
            Claude / Claude Code
          </button>
          <button
            type="button"
            onClick={() => setAssistant('chatgpt')}
            className={`px-3.5 py-1 rounded-[3px] text-[12px] font-semibold cursor-pointer ${
              assistant === 'chatgpt' ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
            }`}
          >
            ChatGPT
          </button>
        </div>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-[14px] text-bone leading-relaxed">
            Query live Apple App Store telemetry, recent RSS customer complaints, head-to-head RPD matrices, and US Top Charts directly inside your coding agent or research chat.
          </p>

          <div className="space-y-1.5">
            <label className="block font-mono-num text-[10.5px] uppercase tracking-wider text-ash font-semibold">
              Streamable HTTP MCP Endpoint
            </label>
            <div className="flex items-center justify-between gap-2 rounded-[5px] bg-card-sub border border-hair px-3.5 py-2">
              <code className="font-mono-num text-[12px] text-snow truncate">{mcpUrl}</code>
              <button
                type="button"
                onClick={() => copyText('url', mcpUrl)}
                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-graphite border border-hair text-[11.5px] font-semibold text-snow cursor-pointer"
              >
                {copiedKey === 'url' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gain" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-ash" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-mono-num text-[10.5px] uppercase tracking-wider text-ash font-semibold">
              Terminal Registration Command
            </label>
            <div className="flex items-center justify-between gap-2 rounded-[5px] bg-card-sub border border-hair px-3.5 py-2">
              <code className="font-mono-num text-[12px] text-vermilion truncate">{cliSnippet}</code>
              <button
                type="button"
                onClick={() => copyText('cli', cliSnippet)}
                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-graphite border border-hair text-[11.5px] font-semibold text-snow cursor-pointer"
              >
                {copiedKey === 'cli' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gain" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-ash" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Link
              to="/mcp"
              className="px-4 py-2 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold hover:opacity-90"
            >
              Open Live JSON-RPC Workbench →
            </Link>
          </div>
        </div>

        {/* Right: Editorial Tool Execution Transcript */}
        <div className="lg:col-span-6 rounded-[5px] bg-card-sub/65 border border-hair p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between font-mono-num text-[11px] text-ash pb-2.5 border-b border-hair">
            <span className="inline-flex items-center gap-1.5 font-semibold text-snow">
              <Terminal className="w-3.5 h-3.5 text-vermilion" />
              appledger-mcp · v2.0
            </span>
            <span className="text-gain font-semibold">● 6 LIVE TOOLS</span>
          </div>

          <div className="rounded-[4px] bg-graphite border border-hair px-3.5 py-2.5 text-[13px] text-snow font-medium">
            “Pull live App Store customer complaints on Scroll The Bible and compare its RPD against Finch.”
          </div>

          <div className="rounded-[4px] bg-graphite border border-hair px-3.5 py-2.5 font-mono-num text-[11px] text-bone space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-vermilion font-semibold truncate">
                → appledger.get_live_app_reviews(&#123; app_id: &quot;6499018231&quot; &#125;)
              </span>
              <span className="text-gain font-semibold whitespace-nowrap shrink-0">200 OK</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-snow font-semibold truncate">
                → appledger.compare_apps(&#123; app_ids: [&quot;6499018231&quot;, &quot;1528595748&quot;] &#125;)
              </span>
              <span className="text-gain font-semibold whitespace-nowrap shrink-0">200 OK</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
            <div className="rounded-[4px] bg-graphite border border-hair p-3">
              <div className="font-semibold text-snow">GLP-1 &amp; Metabolic</div>
              <div className="font-mono-num text-[11.5px] text-gain mt-0.5">
                $3.4M/mo · median $6.4K/mo
              </div>
              <div className="text-[11px] text-ash mt-0.5">31 apps · #1 holds 16% share</div>
            </div>
            <div className="rounded-[4px] bg-graphite border border-hair p-3">
              <div className="font-semibold text-snow">Habit &amp; Self-Care</div>
              <div className="font-mono-num text-[11.5px] text-gain mt-0.5">
                $14.2M/mo · median $2.1K/mo
              </div>
              <div className="text-[11px] text-ash mt-0.5">146 apps · #1 holds 26% share</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
