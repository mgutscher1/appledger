declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import('./index');
  }
}
interface Env {
  ASSETS: {
    fetch(input: Request | URL | string): Promise<Response>;
  };
  APPLEDGER_KV: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  INNGEST_EVENT_KEY?: string;
  INNGEST_SIGNING_KEY?: string;
}
interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}
declare type ExportedHandler<E = unknown> = {
  fetch(request: Request, env: E, ctx: ExecutionContext): Response | Promise<Response>;
};
