import { mkdtempSync, mkdirSync, symlinkSync, existsSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = path.join(pluginRoot, 'mcp', 'server.mjs');

function rpc(messages) {
  const input = messages.map((m) => `${JSON.stringify(m)}\n`).join('');
  return spawnSync(process.execPath, [server], {
    input,
    encoding: 'utf8',
    timeout: 15000,
  });
}

function parseLines(stdout) {
  return stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

test('initialize + tools/list includes init and card', () => {
  const result = rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
  ]);
  assert.equal(result.status, 0);
  const messages = parseLines(result.stdout);
  const init = messages.find((m) => m.id === 1);
  assert.equal(init.result.serverInfo.name, 'ai-architect');
  const list = messages.find((m) => m.id === 2);
  const names = list.result.tools.map((t) => t.name);
  for (const name of ['architect_status', 'architect_init', 'architect_card', 'architect_next_stage']) {
    assert.ok(names.includes(name), `missing ${name}`);
  }
});

test('architect_init copies SOP and WORKFLOW once', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'aa-mcp-'));
  mkdirSync(path.join(root, 'docs'), { recursive: true });
  const result = rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '0' } } },
    {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'architect_init', arguments: { root } },
    },
  ]);
  assert.equal(result.status, 0);
  const call = parseLines(result.stdout).find((m) => m.id === 2);
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.exit, 0, payload.stderr);
  const start = payload.stdout.indexOf('{');
  const end = payload.stdout.lastIndexOf('}');
  assert.ok(start >= 0 && end > start, payload.stdout);
  const body = JSON.parse(payload.stdout.slice(start, end + 1));
  assert.deepEqual(body.written.sort(), ['SOP.md', 'WORKFLOW.md']);
});

test('malformed input does not crash or corrupt subsequent requests', () => {
  const result = spawnSync(process.execPath, [server], {
    input: 'null\n{broken\n[]\n' + JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'ping' }) + '\n',
    encoding: 'utf8', timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  const messages = parseLines(result.stdout);
  assert.deepEqual(messages.slice(0, 3).map((message) => message.error.code), [-32600, -32700, -32600]);
  assert.deepEqual(messages[3].result, {});
});

test('notifications do not execute tools or emit responses', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'aa-mcp-notification-'));
  try {
    const result = rpc([{ jsonrpc: '2.0', method: 'tools/call', params: { name: 'architect_init', arguments: { root } } }]);
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
    assert.equal(existsSync(path.join(root, 'docs')), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('invalid tool arguments and unsuccessful subprocesses are marked as tool errors', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'aa-mcp-corrupt-'));
  mkdirSync(path.join(root, 'docs', 'architecture'), { recursive: true });
  writeFileSync(path.join(root, 'docs', 'architecture', 'WORKFLOW.md'), '# invalid workflow');
  try {
    const result = rpc([
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'architect_card', arguments: { root: 8 } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'architect_card', arguments: { root: '/does-not-exist/aa-customer' } } },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'unknown_tool' } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'architect_card', arguments: { root } } },
    ]);
    assert.equal(result.status, 0);
    const messages = parseLines(result.stdout);
    assert.equal(messages[0].result.isError, true);
    assert.equal(messages[1].result.isError, true);
    assert.equal(messages[2].error.code, -32602);
    assert.equal(messages[3].result.isError, true);
    assert.equal(JSON.parse(messages[3].result.content[0].text).exit, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('initialization rejects symlink paths without writing outside the repository', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'aa-mcp-symlink-'));
  const outside = mkdtempSync(path.join(tmpdir(), 'aa-mcp-outside-'));
  try {
    symlinkSync(outside, path.join(root, 'docs'), 'dir');
    const result = rpc([{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'architect_init', arguments: { root } } }]);
    const message = parseLines(result.stdout)[0];
    assert.equal(message.result.isError, true);
    assert.equal(existsSync(path.join(outside, 'architecture')), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test('catalog tools list patterns, resolve a realization and return views', () => {
  const call = (id, name, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const result = rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '0' } } },
    call(2, 'catalog_patterns', {}),
    call(3, 'catalog_realization', { pattern: 'grounded-research-desk', provider: 'cloudflare' }),
    call(4, 'catalog_view', { pattern: 'support-resolution-agent', format: 'structurizr' }),
    call(5, 'catalog_view', { pattern: 'support-resolution-agent', format: 'mermaid' }),
    call(6, 'catalog_realization', { pattern: 'nope', provider: 'gcp' }),
  ]);
  assert.equal(result.status, 0);
  const byId = Object.fromEntries(parseLines(result.stdout).map((m) => [m.id, m]));
  const list = JSON.parse(byId[2].result.content[0].text);
  assert.equal(list.patterns.length, 7);
  const real = JSON.parse(byId[3].result.content[0].text);
  assert.equal(real.components.find((c) => c.id === 'index').service.id, 'cf.ai-search');
  assert.match(real.template.deploy_url, /^https:\/\/deploy\.workers\.cloudflare\.com\//);
  assert.match(JSON.parse(byId[4].result.content[0].text).text, /deploymentEnvironment "Google Cloud"/);
  assert.equal(byId[5].result.isError, true);
  assert.equal(byId[6].result.isError, true);
});

test('decision_brief returns a brief for a valid intake and a tool error for a bad one', () => {
  const { intake } = JSON.parse(readFileSync(path.join(pluginRoot, 'decide', 'cases', '02-faq-40-pages.json'), 'utf8'));
  const call = (id, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'decision_brief', arguments: args } });
  const result = rpc([
    { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} },
    call(2, { intake, today: '2026-12-22' }),
    call(3, { intake: { ...intake, side_effects: 'maybe' } }),
    call(4, {}),
  ]);
  assert.equal(result.status, 0, result.stderr);
  const byId = Object.fromEntries(parseLines(result.stdout).map((m) => [m.id, m]));
  const tool = byId[1].result.tools.find((t) => t.name === 'decision_brief');
  assert.equal(tool.annotations.readOnlyHint, true);
  // An assistant with no file access has to be able to fill the intake from the tool alone.
  const fields = JSON.parse(readFileSync(path.join(pluginRoot, 'decide', 'intake.schema.json'), 'utf8'));
  assert.deepEqual(tool.inputSchema.properties.intake.required, fields.required);
  assert.deepEqual(Object.keys(tool.inputSchema.properties.intake.properties), Object.keys(fields.properties));
  const payload = JSON.parse(byId[2].result.content[0].text);
  assert.equal(payload.result.decisions.agent_team.choice, 'single model call');
  assert.match(payload.brief_markdown, /^# Architecture decision brief/);
  assert.equal(byId[3].result.isError, true);
  assert.match(byId[3].result.content[0].text, /side_effects/);
  assert.equal(byId[4].result.isError, true);
});

// Claude Code moves a large tool result into a file, which a caller without file access never reads.
test('decision_brief results are small enough to stay in the conversation', () => {
  const dir = path.join(pluginRoot, 'decide', 'cases');
  const intakes = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')).intake);
  intakes.push({ ...intakes[0], rules_expressible_in_code: false, steps_known: false, harm: { who: 'patients', severity: 'severe' }, side_effects: 'irreversible', reads_outsider_content: true, parallel_subtasks: 3, external_systems: 3, existing_cloud: 'azure', residency: 'eu' });
  const result = rpc(intakes.map((intake, n) => ({ jsonrpc: '2.0', id: n + 1, method: 'tools/call', params: { name: 'decision_brief', arguments: { intake, today: '2026-12-22' } } })));
  assert.equal(result.status, 0, result.stderr);
  for (const message of parseLines(result.stdout)) {
    const { text } = message.result.content[0];
    assert.ok(text.length < 30000, `intake ${message.id}: ${text.length} characters`);
    assert.match(JSON.parse(text).brief_markdown, /## Implementation plan/);
  }
});
