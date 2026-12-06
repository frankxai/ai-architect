import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_GATEWAY_CONFIG,
  HUMAN_GATED_TOOLS,
  READ_ONLY_TOOLS,
  routeComposioAction,
} from '../../templates/frontier/composio-agent-gateway.template.ts';
import {
  DEFAULT_EXECUTION_ENABLED,
  MAX_PAYLOAD_BYTES,
  handleEdgeRequest,
} from '../../templates/frontier/cloudflare-workers-agent-edge.template.ts';
import {
  handleVercelAiOpsPost,
  handleVercelHealth,
} from '../../templates/frontier/vercel-nextjs-ai-ops.template.ts';
import {
  SCHEMA_ID,
  formatRepoBriefMarkdown,
  generateRepoBrief,
} from '../generate-repo-brief.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

function stripJsonComments(raw) {
  return raw
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

const DELIVERABLE_FILES = [
  'templates/frontier/composio-agent-gateway.template.ts',
  'templates/frontier/n8n-autonomous-pr-ops.workflow.json',
  'templates/frontier/cloudflare-workers-agent-edge.template.ts',
  'templates/frontier/wrangler.template.jsonc',
  'templates/frontier/vercel-nextjs-ai-ops.template.ts',
  'templates/frontier/starlight-builder-starter.template.json',
  'templates/frontier/promptfoo-learning-gate.yaml',
  'templates/frontier/README.md',
  'scripts/generate-repo-brief.mjs',
  'schemas/repo-intelligence-card.v1.schema.json',
  'skills/frontier-integrations/SKILL.md',
  'skills/frontier-integrations/examples/example-run.md',
  'skills/frontier-integrations/evals/normal-case.md',
  'skills/frontier-integrations/evals/adversarial-no-trigger.md',
  'skills/repo-intelligence-map/SKILL.md',
  'skills/repo-intelligence-map/examples/example-run.md',
  'skills/repo-intelligence-map/evals/normal-case.md',
  'skills/repo-intelligence-map/evals/adversarial-no-trigger.md',
  'scripts/tests/frontier-blueprints.test.mjs',
];

test('n8n workflow JSON is valid, inactive, credential-free, and wires required gates', () => {
  const workflowPath = path.join(repoRoot, 'templates/frontier/n8n-autonomous-pr-ops.workflow.json');
  const workflow = JSON.parse(readFileSync(workflowPath, 'utf8'));

  assert.equal(workflow.active, false);
  assert.equal(workflow.meta?.templateCredsSetupCompleted, false);
  assert.ok(Array.isArray(workflow.nodes) && workflow.nodes.length >= 6);

  const nodeNames = new Set(workflow.nodes.map((n) => n.name));
  for (const requiredNode of [
    'Manual Trigger',
    'Webhook Trigger',
    'HMAC Header Gate',
    'Protected-Path Classifier',
    'IF Human-Approved Gate',
    'Receipt Output',
  ]) {
    assert.ok(nodeNames.has(requiredNode), `Missing node: ${requiredNode}`);
  }

  for (const node of workflow.nodes) {
    assert.equal(node.credentials, undefined, `Node ${node.name} must not embed credentials`);
  }

  assert.ok(workflow.connections['Manual Trigger']);
  assert.ok(workflow.connections['Webhook Trigger']);
  assert.ok(workflow.connections['HMAC Header Gate']);
  assert.ok(workflow.connections['Protected-Path Classifier']);
  assert.ok(workflow.connections['IF Human-Approved Gate']);
});

test('wrangler.template.jsonc parses cleanly, defaults EXECUTION_ENABLED to false, and omits secrets', () => {
  const wranglerPath = path.join(repoRoot, 'templates/frontier/wrangler.template.jsonc');
  const raw = readFileSync(wranglerPath, 'utf8');
  const parsed = JSON.parse(stripJsonComments(raw));

  assert.equal(parsed.vars?.EXECUTION_ENABLED, 'false');
  assert.equal(parsed.ai?.binding, 'AI');
  assert.equal(parsed.vars?.STARLIGHT_OPERATOR_TOKEN, undefined);
});

test('composio template enforces env-only auth, read-only default, human gates, and execution_enabled: false', async () => {
  assert.equal(DEFAULT_GATEWAY_CONFIG.execution_enabled, false);
  assert.deepEqual([...READ_ONLY_TOOLS], ['GITHUB_LIST_PULL_REQUESTS', 'NOTION_QUERY_DATABASE']);
  assert.deepEqual([...HUMAN_GATED_TOOLS], ['GITHUB_MERGE_PULL_REQUEST', 'SLACK_SEND_MESSAGE', 'BILLING_CHANGE']);

  // Missing COMPOSIO_API_KEY fails closed
  const missingKey = await routeComposioAction(
    { action: 'GITHUB_LIST_PULL_REQUESTS', actor: 'agent-b' },
    { env: {} },
  );
  assert.equal(missingKey.ok, false);
  assert.equal(missingKey.httpStatus, 503);
  assert.equal(missingKey.status, 'denied_missing_credential');
  assert.equal(missingKey.execution_enabled, false);

  // Read-only action returns dry-run receipt without executing tool
  let executed = false;
  const readOnly = await routeComposioAction(
    { action: 'NOTION_QUERY_DATABASE', actor: 'agent-b', params: { database_id: 'db_1' } },
    {
      env: { COMPOSIO_API_KEY: 'test-key-from-env' },
      executeTool: async () => {
        executed = true;
      },
    },
  );
  assert.equal(readOnly.ok, true);
  assert.equal(readOnly.httpStatus, 200);
  assert.equal(readOnly.status, 'dry_run_allowed');
  assert.equal(readOnly.execution_enabled, false);
  assert.equal(readOnly.mode, 'dry_run');
  assert.equal(executed, false);

  // Gated write/external-send actions block without human approval
  for (const gatedAction of HUMAN_GATED_TOOLS) {
    const blocked = await routeComposioAction(
      { action: gatedAction, actor: 'agent-b', execution_enabled: true },
      { env: { COMPOSIO_API_KEY: 'test-key-from-env', EXECUTION_ENABLED: 'true' } },
    );
    assert.equal(blocked.ok, false);
    assert.equal(blocked.httpStatus, 403);
    assert.equal(blocked.status, 'blocked_human_gate');
    assert.equal(blocked.requires_human_gate, true);
    assert.equal(blocked.execution_enabled, false);
  }

  // Missing STARLIGHT_HUMAN_APPROVAL_SECRET must fail closed even with caller-supplied grant
  const failClosedNoSecret = await routeComposioAction(
    {
      action: 'GITHUB_MERGE_PULL_REQUEST',
      actor: 'agent-b',
      execution_enabled: true,
      humanApproval: { approved: true, approverId: 'frank', approvalToken: 'arbitrary-token' },
    },
    { env: { COMPOSIO_API_KEY: 'test-key-from-env', EXECUTION_ENABLED: 'true' } },
  );
  assert.equal(failClosedNoSecret.ok, false);
  assert.equal(failClosedNoSecret.httpStatus, 403);
  assert.equal(failClosedNoSecret.execution_enabled, false);

  // Unknown tool denied
  const unknown = await routeComposioAction(
    { action: 'UNKNOWN_DANGEROUS_TOOL', actor: 'agent-b' },
    { env: { COMPOSIO_API_KEY: 'test-key-from-env' } },
  );
  assert.equal(unknown.ok, false);
  assert.equal(unknown.httpStatus, 403);
  assert.equal(unknown.status, 'denied_unknown_tool');
});

test('cloudflare workers edge template enforces security headers, 503/401 token checks, <=8192 payload cap, and dry-run default', async () => {
  assert.equal(MAX_PAYLOAD_BYTES, 8192);
  assert.equal(DEFAULT_EXECUTION_ENABLED, 'false');

  const reqNoAuth = new Request('https://edge.example.invalid/triage', {
    method: 'POST',
    body: JSON.stringify({ prompt: 'summarize PR' }),
  });

  // 503 when STARLIGHT_OPERATOR_TOKEN is unset
  const res503 = await handleEdgeRequest(reqNoAuth, {});
  assert.equal(res503.status, 503);
  assert.equal(res503.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(res503.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(res503.headers.get('Cache-Control'), 'no-store');

  // 401 when token mismatches
  const res401 = await handleEdgeRequest(
    new Request('https://edge.example.invalid/triage', {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-token' },
      body: JSON.stringify({ prompt: 'summarize PR' }),
    }),
    { STARLIGHT_OPERATOR_TOKEN: 'expected-token' },
  );
  assert.equal(res401.status, 401);
  assert.equal(res401.headers.get('X-Frame-Options'), 'DENY');

  // 413 when payload > 8192 bytes
  const oversize = 'a'.repeat(8200);
  const res413 = await handleEdgeRequest(
    new Request('https://edge.example.invalid/triage', {
      method: 'POST',
      headers: { authorization: 'Bearer expected-token' },
      body: JSON.stringify({ prompt: oversize }),
    }),
    { STARLIGHT_OPERATOR_TOKEN: 'expected-token' },
  );
  assert.equal(res413.status, 413);

  // 200 dry-run when valid and EXECUTION_ENABLED is default false
  let aiCalled = false;
  const res200 = await handleEdgeRequest(
    new Request('https://edge.example.invalid/triage', {
      method: 'POST',
      headers: { authorization: 'Bearer expected-token' },
      body: JSON.stringify({ prompt: 'inspect status' }),
    }),
    {
      STARLIGHT_OPERATOR_TOKEN: 'expected-token',
      AI: {
        run: async () => {
          aiCalled = true;
          return { response: 'should-not-run' };
        },
      },
    },
  );
  assert.equal(res200.status, 200);
  const body = await res200.json();
  assert.equal(body.execution_enabled, false);
  assert.equal(body.mode, 'dry_run');
  assert.equal(aiCalled, false);
});

test('vercel nextjs ai ops template enforces fail-closed token, cost ceiling headers, and execution_enabled: false', async () => {
  const healthRes = await handleVercelHealth({});
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.execution_enabled, false);
  assert.equal(healthBody.token_configured, false);

  const res503 = await handleVercelAiOpsPost(
    new Request('https://app.example.invalid/api/ai-ops', {
      method: 'POST',
      body: JSON.stringify({ action: 'classify' }),
    }),
    { env: {} },
  );
  assert.equal(res503.status, 503);

  const res401 = await handleVercelAiOpsPost(
    new Request('https://app.example.invalid/api/ai-ops', {
      method: 'POST',
      headers: { authorization: 'Bearer bad' },
      body: JSON.stringify({ action: 'classify' }),
    }),
    { env: { STARLIGHT_OPERATOR_TOKEN: 'op-secret' } },
  );
  assert.equal(res401.status, 401);

  const res200 = await handleVercelAiOpsPost(
    new Request('https://app.example.invalid/api/ai-ops', {
      method: 'POST',
      headers: { authorization: 'Bearer op-secret' },
      body: JSON.stringify({ action: 'classify', estimated_cost_usd: 0.01 }),
    }),
    { env: { STARLIGHT_OPERATOR_TOKEN: 'op-secret' } },
  );
  assert.equal(res200.status, 200);
  assert.equal(res200.headers.get('X-Starlight-Max-Tokens'), '1024');
  assert.equal(res200.headers.get('X-Starlight-Cost-Ceiling-Usd'), '0.0500');
  assert.equal(res200.headers.get('X-Starlight-Execution-Mode'), 'dry_run');
  assert.equal(res200.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(res200.headers.get('X-Frame-Options'), 'DENY');

  // Negative or non-finite estimated_cost_usd fails closed with 400
  const resNegCost = await handleVercelAiOpsPost(
    new Request('https://app.example.invalid/api/ai-ops', {
      method: 'POST',
      headers: { authorization: 'Bearer op-secret' },
      body: JSON.stringify({ action: 'classify', estimated_cost_usd: -1 }),
    }),
    { env: { STARLIGHT_OPERATOR_TOKEN: 'op-secret' } },
  );
  assert.equal(resNegCost.status, 400);
  assert.equal(res200.headers.get('Cache-Control'), 'no-store');
  const receipt = await res200.json();
  assert.equal(receipt.execution_enabled, false);
  assert.equal(receipt.mode, 'dry_run');

  const resOverBudget = await handleVercelAiOpsPost(
    new Request('https://app.example.invalid/api/ai-ops', {
      method: 'POST',
      headers: { authorization: 'Bearer op-secret' },
      body: JSON.stringify({ action: 'classify', estimated_cost_usd: 1.5 }),
    }),
    { env: { STARLIGHT_OPERATOR_TOKEN: 'op-secret' } },
  );
  assert.equal(resOverBudget.status, 403);
});

test('generate-repo-brief.mjs produces deterministic JSON and Markdown programmatically and via CLI', () => {
  const schema = JSON.parse(
    readFileSync(path.join(repoRoot, 'schemas/repo-intelligence-card.v1.schema.json'), 'utf8'),
  );
  assert.equal(schema.properties.schema.const, SCHEMA_ID);

  const cardA = generateRepoBrief(repoRoot);
  const cardB = generateRepoBrief(repoRoot);

  assert.equal(cardA.schema, SCHEMA_ID);
  assert.equal(cardA.card_sha256, cardB.card_sha256);
  assert.match(cardA.card_sha256, /^[0-9a-f]{64}$/);
  assert.equal(cardA.package.present, true);
  assert.equal(cardA.package.name, '@frankxai/ai-architect');
  assert.equal(cardA.agent_instructions.claude_md, true);
  assert.ok(cardA.workflows.includes('.github/workflows/ci.yml'));
  assert.ok(cardA.surfaces.skills.includes('frontier-integrations'));
  assert.ok(cardA.surfaces.skills.includes('repo-intelligence-map'));
  assert.ok(cardA.surfaces.templates.includes('frontier'));
  assert.ok(cardA.protected_paths.includes('.github/workflows/'));
  assert.ok(cardA.protected_paths.includes('package.json'));
  assert.equal(cardA.security_invariants.symlinks_followed, false);
  assert.equal(cardA.security_invariants.env_files_read, false);
  assert.equal(cardA.security_invariants.read_only, true);

  for (const key of schema.required) {
    assert.ok(key in cardA, `Missing required schema key: ${key}`);
  }

  const md = formatRepoBriefMarkdown(cardA);
  assert.ok(md.includes('# Repo Intelligence Card'));
  assert.ok(md.includes('## Test & Verification Commands'));
  assert.ok(md.includes('## Protected Paths (Human-Gated)'));

  const cliJson = JSON.parse(
    execFileSync(process.execPath, ['scripts/generate-repo-brief.mjs', '--repo', '.', '--format', 'json'], {
      cwd: repoRoot,
      encoding: 'utf8',
    }),
  );
  assert.equal(cliJson.card_sha256, cardA.card_sha256);

  const tmpOutDir = mkdtempSync(path.join(os.tmpdir(), 'ai-arch-brief-'));
  try {
    const outPath = path.join(tmpOutDir, 'brief.md');
    execFileSync(
      process.execPath,
      ['scripts/generate-repo-brief.mjs', '--repo', '.', '--format', 'markdown', '--out', outPath],
      { cwd: repoRoot, encoding: 'utf8' },
    );
    assert.ok(existsSync(outPath));
    assert.ok(readFileSync(outPath, 'utf8').includes(cardA.card_sha256));
  } finally {
    rmSync(tmpOutDir, { recursive: true, force: true });
  }
});

test('generate-repo-brief.mjs never reads .env* secret files', () => {
  const fixtureDir = mkdtempSync(path.join(os.tmpdir(), 'ai-arch-env-skip-'));
  try {
    writeFileSync(
      path.join(fixtureDir, 'package.json'),
      JSON.stringify({ name: 'fixture-repo', version: '1.0.0', scripts: { test: 'node --test' } }),
      'utf8',
    );
    writeFileSync(path.join(fixtureDir, '.env'), 'SUPER_SECRET_SENTINEL_999=do-not-read\n', 'utf8');
    writeFileSync(path.join(fixtureDir, '.env.production'), 'ANOTHER_SECRET_888=never\n', 'utf8');
    mkdirSync(path.join(fixtureDir, '.github', 'workflows'), { recursive: true });
    writeFileSync(path.join(fixtureDir, '.github', 'workflows', 'ci.yml'), 'name: ci\n', 'utf8');

    const card = generateRepoBrief(fixtureDir);
    const serialized = JSON.stringify(card) + '\n' + formatRepoBriefMarkdown(card);
    assert.equal(card.security_invariants.env_files_read, false);
    assert.ok(card.security_invariants.skipped_secret_files >= 2);
    assert.equal(serialized.includes('SUPER_SECRET_SENTINEL_999'), false);
    assert.equal(serialized.includes('ANOTHER_SECRET_888'), false);
  } finally {
    rmSync(fixtureDir, { recursive: true, force: true });
  }
});

test('both new skills conform to structure, word budget, evals/examples, and zero $<digit> tokens', () => {
  const skillNames = ['frontier-integrations', 'repo-intelligence-map'];
  const requiredSections = [
    '## Inputs',
    '## Outputs',
    '## Dependencies & Boundaries',
    '## Failure Handling',
    '## Verification',
  ];

  for (const name of skillNames) {
    const base = path.join(repoRoot, 'skills', name);
    const skillMd = readFileSync(path.join(base, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');

    const fmMatch = skillMd.match(/^---\n([\s\S]*?)\n---/);
    assert.ok(fmMatch, `Missing frontmatter in ${name}/SKILL.md`);
    const descMatch = fmMatch[1].match(/^description:\s*(.+)$/m);
    assert.ok(descMatch, `Missing description in ${name}/SKILL.md`);
    const desc = descMatch[1].trim();
    assert.ok(desc.includes('Do not use for'), `${name} description must include 'Do not use for'`);
    const wordCount = desc.split(/\s+/).length;
    assert.ok(wordCount <= 90, `${name} description too long (${wordCount} words)`);

    for (const section of requiredSections) {
      assert.ok(skillMd.includes(section), `${name}/SKILL.md missing ${section}`);
    }

    for (const rel of [
      'SKILL.md',
      'examples/example-run.md',
      'evals/normal-case.md',
      'evals/adversarial-no-trigger.md',
    ]) {
      const full = path.join(base, rel);
      assert.ok(existsSync(full), `Missing ${name}/${rel}`);
      const content = readFileSync(full, 'utf8');
      assert.ok(content.trim().length > 40, `Empty ${name}/${rel}`);
      assert.equal(/\$\d/.test(content), false, `Found $<digit> token in ${name}/${rel}`);
    }
  }
});

test('zero secret patterns or $<digit> tokens appear in deliverable markdown/code files', () => {
  const secretPatterns = [
    /sk-[A-Za-z0-9]{20,}/,
    /gh[pousr]_[A-Za-z0-9]{20,}/,
    /xox[baprs]-[A-Za-z0-9-]{10,}/,
    /AKIA[0-9A-Z]{16}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  ];

  for (const rel of DELIVERABLE_FILES) {
    const content = readFileSync(path.join(repoRoot, rel), 'utf8');
    for (const pattern of secretPatterns) {
      assert.equal(pattern.test(content), false, `Potential secret matched ${pattern} in ${rel}`);
    }
    if (rel.endsWith('.md')) {
      assert.equal(/\$\d/.test(content), false, `Found $<digit> token in ${rel}`);
    }
  }
});

test('starlight builder starter & promptfoo learning gate parse cleanly with fail-closed gates', () => {
  const starter = JSON.parse(readFileSync(path.join(repoRoot, 'templates/frontier/starlight-builder-starter.template.json'), 'utf8'));
  assert.equal(starter.execution_enabled, false);
  assert.equal(starter.checkout_live, false);
  assert.ok(Array.isArray(starter.required_env_vars) && starter.required_env_vars.includes('STARLIGHT_HUMAN_APPROVAL_SECRET'));
  assert.ok(starter.human_gates.includes('spend_or_billing'));

  const pfRaw = readFileSync(path.join(repoRoot, 'templates/frontier/promptfoo-learning-gate.yaml'), 'utf8');
  assert.match(pfRaw, /cloudflare-workers-ai:@cf\/openai\/gpt-oss-120b/);
  assert.match(pfRaw, /not-contains/);
});
