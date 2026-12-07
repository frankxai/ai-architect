import { timingSafeEqual } from 'node:crypto';

export type ToolRiskTier = 'read_only' | 'write_or_external_send';

export interface ToolPolicyEntry {
  action: string;
  tier: ToolRiskTier;
  requiresHumanGate: boolean;
  gateCategory: 'none' | 'github_merge' | 'external_send' | 'spend';
  description: string;
}

export interface HumanApprovalGrant {
  approved: boolean;
  approverId: string;
  approvalToken: string;
  approvedAt?: string;
}

export interface ComposioGatewayRequest {
  action: string;
  actor: string;
  params?: Record<string, unknown>;
  humanApproval?: HumanApprovalGrant;
  execution_enabled?: boolean;
  correlationId?: string;
}

export interface ComposioGatewayReceipt {
  schema: 'starlight.frontier.composio-receipt.v1';
  ok: boolean;
  httpStatus: 200 | 400 | 401 | 403 | 503;
  status:
    | 'dry_run_allowed'
    | 'executed'
    | 'blocked_human_gate'
    | 'denied_unknown_tool'
    | 'denied_missing_credential'
    | 'invalid_request';
  action: string;
  tier: ToolRiskTier | 'unknown';
  requires_human_gate: boolean;
  execution_enabled: boolean;
  mode: 'dry_run' | 'live';
  actor: string;
  correlation_id: string;
  message: string;
  timestamp: string;
  redacted_params_keys: string[];
}

export const READ_ONLY_TOOLS = [
  'GITHUB_LIST_PULL_REQUESTS',
  'NOTION_QUERY_DATABASE',
] as const;

export const HUMAN_GATED_TOOLS = [
  'GITHUB_MERGE_PULL_REQUEST',
  'SLACK_SEND_MESSAGE',
  'BILLING_CHANGE',
] as const;

export const TOOL_POLICY: Readonly<Record<string, ToolPolicyEntry>> = {
  GITHUB_LIST_PULL_REQUESTS: {
    action: 'GITHUB_LIST_PULL_REQUESTS',
    tier: 'read_only',
    requiresHumanGate: false,
    gateCategory: 'none',
    description: 'Read-only repository pull request listing.',
  },
  NOTION_QUERY_DATABASE: {
    action: 'NOTION_QUERY_DATABASE',
    tier: 'read_only',
    requiresHumanGate: false,
    gateCategory: 'none',
    description: 'Read-only Notion database query.',
  },
  GITHUB_MERGE_PULL_REQUEST: {
    action: 'GITHUB_MERGE_PULL_REQUEST',
    tier: 'write_or_external_send',
    requiresHumanGate: true,
    gateCategory: 'github_merge',
    description: 'Irreversible branch merge; requires explicit human approval.',
  },
  SLACK_SEND_MESSAGE: {
    action: 'SLACK_SEND_MESSAGE',
    tier: 'write_or_external_send',
    requiresHumanGate: true,
    gateCategory: 'external_send',
    description: 'External communication; requires explicit human approval.',
  },
  BILLING_CHANGE: {
    action: 'BILLING_CHANGE',
    tier: 'write_or_external_send',
    requiresHumanGate: true,
    gateCategory: 'spend',
    description: 'Billing/spend mutation; requires explicit human approval.',
  },
};

export const DEFAULT_GATEWAY_CONFIG = {
  execution_enabled: false,
  default_scope: 'read_only',
  env_var_name: 'COMPOSIO_API_KEY',
} as const;

export interface ComposioEnv {
  COMPOSIO_API_KEY?: string;
  STARLIGHT_HUMAN_APPROVAL_SECRET?: string;
  EXECUTION_ENABLED?: string;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

export function resolveComposioApiKey(env: ComposioEnv = process.env): string | null {
  const raw = env.COMPOSIO_API_KEY;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function hasValidHumanApproval(
  grant: HumanApprovalGrant | undefined,
  env: ComposioEnv = process.env,
): boolean {
  if (!grant || grant.approved !== true) return false;
  if (typeof grant.approverId !== 'string' || grant.approverId.trim().length === 0) return false;
  if (typeof grant.approvalToken !== 'string' || grant.approvalToken.trim().length === 0) return false;

  // Fail closed: human-gated operations require STARLIGHT_HUMAN_APPROVAL_SECRET to be configured in env.
  const expectedSecret = env.STARLIGHT_HUMAN_APPROVAL_SECRET;
  if (typeof expectedSecret !== 'string' || expectedSecret.trim().length === 0) {
    return false;
  }
  return safeEqual(grant.approvalToken.trim(), expectedSecret.trim());
}

export async function routeComposioAction(
  request: ComposioGatewayRequest,
  options: {
    env?: ComposioEnv;
    executeTool?: (action: string, params: Record<string, unknown>, apiKey: string) => Promise<unknown>;
    now?: () => string;
  } = {},
): Promise<ComposioGatewayReceipt> {
  const env = options.env ?? process.env;
  const timestamp = options.now ? options.now() : new Date().toISOString();
  const correlationId = request.correlationId ?? 'dry-run-correlation';
  const executionEnabled =
    request.execution_enabled === true &&
    env.EXECUTION_ENABLED === 'true' &&
    DEFAULT_GATEWAY_CONFIG.execution_enabled === false
      ? true
      : false;
  const redactedKeys = Object.keys(request.params ?? {}).sort();

  if (!request || typeof request.action !== 'string' || !request.action.trim() || typeof request.actor !== 'string' || !request.actor.trim()) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: false,
      httpStatus: 400,
      status: 'invalid_request',
      action: String(request?.action ?? ''),
      tier: 'unknown',
      requires_human_gate: true,
      execution_enabled: false,
      mode: 'dry_run',
      actor: String(request?.actor ?? ''),
      correlation_id: correlationId,
      message: 'Request must include non-empty action and actor.',
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  const apiKey = resolveComposioApiKey(env);
  if (!apiKey) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: false,
      httpStatus: 503,
      status: 'denied_missing_credential',
      action: request.action,
      tier: TOOL_POLICY[request.action]?.tier ?? 'unknown',
      requires_human_gate: TOOL_POLICY[request.action]?.requiresHumanGate ?? true,
      execution_enabled: false,
      mode: 'dry_run',
      actor: request.actor,
      correlation_id: correlationId,
      message: 'Fail-closed: COMPOSIO_API_KEY environment variable is unset.',
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  // Own property only. `toString`, `constructor` and `__proto__` resolve through the prototype
  // chain, so a plain index made them look allowlisted; with live execution on they also skipped the
  // human gate and reached executeTool with an undefined action.
  const policy = Object.prototype.hasOwnProperty.call(TOOL_POLICY, request.action)
    ? TOOL_POLICY[request.action]
    : undefined;
  if (!policy) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: false,
      httpStatus: 403,
      status: 'denied_unknown_tool',
      action: request.action,
      tier: 'unknown',
      requires_human_gate: true,
      execution_enabled: false,
      mode: 'dry_run',
      actor: request.actor,
      correlation_id: correlationId,
      message: `Tool '${request.action}' is not in the least-privilege allowlist.`,
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  if (policy.requiresHumanGate && !hasValidHumanApproval(request.humanApproval, env)) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: false,
      httpStatus: 403,
      status: 'blocked_human_gate',
      action: policy.action,
      tier: policy.tier,
      requires_human_gate: true,
      execution_enabled: false,
      mode: 'dry_run',
      actor: request.actor,
      correlation_id: correlationId,
      message: `Action '${policy.action}' requires explicit human gate approval (${policy.gateCategory}).`,
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  if (!executionEnabled) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: true,
      httpStatus: 200,
      status: 'dry_run_allowed',
      action: policy.action,
      tier: policy.tier,
      requires_human_gate: policy.requiresHumanGate,
      execution_enabled: false,
      mode: 'dry_run',
      actor: request.actor,
      correlation_id: correlationId,
      message: `Dry-run receipt generated for '${policy.action}'. No external tool executed because execution_enabled is false.`,
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  if (!options.executeTool) {
    return {
      schema: 'starlight.frontier.composio-receipt.v1',
      ok: false,
      httpStatus: 503,
      status: 'denied_missing_credential',
      action: policy.action,
      tier: policy.tier,
      requires_human_gate: policy.requiresHumanGate,
      execution_enabled: false,
      mode: 'dry_run',
      actor: request.actor,
      correlation_id: correlationId,
      message: 'Live execution requested without a bound Composio SDK transport.',
      timestamp,
      redacted_params_keys: redactedKeys,
    };
  }

  await options.executeTool(policy.action, request.params ?? {}, apiKey);
  return {
    schema: 'starlight.frontier.composio-receipt.v1',
    ok: true,
    httpStatus: 200,
    status: 'executed',
    action: policy.action,
    tier: policy.tier,
    requires_human_gate: policy.requiresHumanGate,
    execution_enabled: true,
    mode: 'live',
    actor: request.actor,
    correlation_id: correlationId,
    message: `Action '${policy.action}' executed through least-privilege Composio gateway.`,
    timestamp,
    redacted_params_keys: redactedKeys,
  };
}
