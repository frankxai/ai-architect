import { timingSafeEqual } from 'node:crypto';

export const MAX_PAYLOAD_BYTES = 8192;
export const DEFAULT_MAX_TOKENS = 1024;
export const DEFAULT_COST_CEILING_USD = 0.05;

export interface VercelAiOpsEnv {
  STARLIGHT_OPERATOR_TOKEN?: string;
  STARLIGHT_EXECUTION_ENABLED?: string;
  STARLIGHT_MAX_TOKENS?: string;
  STARLIGHT_COST_CEILING_USD?: string;
}

export interface VercelOpsReceipt {
  schema: 'starlight.frontier.vercel-ai-ops-receipt.v1';
  ok: boolean;
  mode: 'dry_run' | 'live';
  execution_enabled: boolean;
  action: string;
  max_tokens: number;
  cost_ceiling_usd: number;
  estimated_cost_usd: number;
  message: string;
}

function buildSecurityHeaders(maxTokens: number, costCeilingUsd: number, mode: 'dry_run' | 'live'): Record<string, string> {
  return {
    'content-type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
    'X-Starlight-Max-Tokens': String(maxTokens),
    'X-Starlight-Cost-Ceiling-Usd': costCeilingUsd.toFixed(4),
    'X-Starlight-Execution-Mode': mode,
  };
}

function tokensMatch(authHeader: string | null, expectedToken: string): boolean {
  if (!authHeader || !expectedToken) return false;
  const prefix = 'Bearer ';
  if (!authHeader.startsWith(prefix)) return false;
  const supplied = Buffer.from(authHeader.slice(prefix.length), 'utf8');
  const expected = Buffer.from(expectedToken, 'utf8');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function resolveCeilings(env: VercelAiOpsEnv): { maxTokens: number; costCeilingUsd: number; executionEnabled: boolean } {
  const parsedTokens = Number(env.STARLIGHT_MAX_TOKENS ?? DEFAULT_MAX_TOKENS);
  const maxTokens = Number.isFinite(parsedTokens) && parsedTokens > 0 ? Math.min(parsedTokens, 4096) : DEFAULT_MAX_TOKENS;

  const parsedCost = Number(env.STARLIGHT_COST_CEILING_USD ?? DEFAULT_COST_CEILING_USD);
  const costCeilingUsd = Number.isFinite(parsedCost) && parsedCost > 0 ? parsedCost : DEFAULT_COST_CEILING_USD;

  const executionEnabled = env.STARLIGHT_EXECUTION_ENABLED === 'true';
  return { maxTokens, costCeilingUsd, executionEnabled };
}

export async function handleVercelHealth(env: VercelAiOpsEnv = process.env): Promise<Response> {
  const { maxTokens, costCeilingUsd, executionEnabled } = resolveCeilings(env);
  const mode = executionEnabled ? 'live' : 'dry_run';
  return new Response(
    JSON.stringify({
      ok: true,
      runtime: 'vercel-nextjs-app-router',
      execution_enabled: executionEnabled,
      mode,
      token_configured: typeof env.STARLIGHT_OPERATOR_TOKEN === 'string' && env.STARLIGHT_OPERATOR_TOKEN.trim().length > 0,
    }),
    { status: 200, headers: buildSecurityHeaders(maxTokens, costCeilingUsd, mode) },
  );
}

export async function handleVercelAiOpsPost(
  request: Request,
  options: { env?: VercelAiOpsEnv } = {},
): Promise<Response> {
  const env = options.env ?? process.env;
  const { maxTokens, costCeilingUsd, executionEnabled } = resolveCeilings(env);
  const mode: 'dry_run' | 'live' = executionEnabled ? 'live' : 'dry_run';
  const headers = buildSecurityHeaders(maxTokens, costCeilingUsd, mode);

  const operatorToken = typeof env.STARLIGHT_OPERATOR_TOKEN === 'string' ? env.STARLIGHT_OPERATOR_TOKEN.trim() : '';
  if (!operatorToken) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'operator_token_unconfigured',
        message: 'STARLIGHT_OPERATOR_TOKEN is not configured.',
        execution_enabled: false,
      }),
      { status: 503, headers },
    );
  }

  if (!tokensMatch(request.headers.get('authorization'), operatorToken)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'unauthorized',
        message: 'Valid Bearer STARLIGHT_OPERATOR_TOKEN required.',
        execution_enabled: false,
      }),
      { status: 401, headers },
    );
  }

  const rawBody = await request.text();
  const byteLength = new TextEncoder().encode(rawBody).byteLength;
  if (byteLength > MAX_PAYLOAD_BYTES) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'payload_too_large',
        max_bytes: MAX_PAYLOAD_BYTES,
        execution_enabled: false,
      }),
      { status: 413, headers },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid_json_object', execution_enabled: false }), {
        status: 400,
        headers,
      });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_json', execution_enabled: false }), {
      status: 400,
      headers,
    });
  }

  const action = typeof body.action === 'string' ? body.action.trim() : '';
  if (!action) {
    return new Response(JSON.stringify({ ok: false, error: 'missing_action', execution_enabled: false }), {
      status: 400,
      headers,
    });
  }

  let requestedCostUsd = 0;
  if (body.estimated_cost_usd !== undefined) {
    if (typeof body.estimated_cost_usd !== 'number' || !Number.isFinite(body.estimated_cost_usd) || body.estimated_cost_usd < 0) {
      return new Response(
        JSON.stringify({ ok: false, error: 'invalid_estimated_cost_usd', execution_enabled: false }),
        { status: 400, headers },
      );
    }
    requestedCostUsd = body.estimated_cost_usd;
  }
  if (requestedCostUsd > costCeilingUsd) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'cost_ceiling_exceeded',
        cost_ceiling_usd: costCeilingUsd,
        estimated_cost_usd: requestedCostUsd,
        execution_enabled: false,
      }),
      { status: 403, headers },
    );
  }

  const receipt: VercelOpsReceipt = {
    schema: 'starlight.frontier.vercel-ai-ops-receipt.v1',
    ok: true,
    mode: executionEnabled ? 'live' : 'dry_run',
    execution_enabled: executionEnabled,
    action,
    max_tokens: maxTokens,
    cost_ceiling_usd: costCeilingUsd,
    estimated_cost_usd: requestedCostUsd,
    message: executionEnabled
      ? `Action '${action}' accepted within cost ceiling.`
      : `Dry-run receipt for '${action}'. Set STARLIGHT_EXECUTION_ENABLED="true" for live execution.`,
  };

  return new Response(JSON.stringify(receipt), { status: 200, headers });
}

export async function GET(): Promise<Response> {
  return handleVercelHealth(process.env);
}

export async function POST(request: Request): Promise<Response> {
  return handleVercelAiOpsPost(request, { env: process.env });
}
