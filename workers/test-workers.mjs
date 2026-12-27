#!/usr/bin/env node
/**
 * Zero-dependency contract tests for the three public flagship Workers.
 * Run after: node workers/build-workers.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import zlib from "node:zlib";

const workersDir = path.dirname(fileURLToPath(import.meta.url));
const VERSION = "2026.12.27";
const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cache-control": "public, max-age=300",
};

const targets = [
  {
    dir: "ai-architect-studio-hub",
    name: "ai-architect-studio-hub",
    title: "AI Architect Studio Hub",
    useCaseId: "UC-01",
    routes: ["/"],
  },
  {
    dir: "starlight-customer-zero",
    name: "starlight-customer-zero",
    title: "Customer #0",
    useCaseId: "CZ-01",
    routes: ["/"],
  },
  {
    dir: "amsterdam-enterprise-ai",
    name: "amsterdam-enterprise-ai",
    title: "Amsterdam",
    useCaseId: "FS-01",
    routes: [
      "/",
      "/index.html",
      "/high-tech",
      "/high-tech.html",
      "/telecom",
      "/telecom.html",
      "/financial-services",
      "/financial-services.html",
    ],
  },
];

let tests = 0;
let failures = 0;
const sizes = [];

async function test(name, fn) {
  tests++;
  try {
    await fn();
    console.log(`  PASS ${name}`);
  } catch (error) {
    failures++;
    console.error(`  FAIL ${name}`);
    console.error(`       ${error?.stack || error}`);
  }
}

function checkSecurity(response) {
  for (const [name, expected] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(response.headers.get(name), expected, `header ${name}`);
  }
}

function rpcRequest(method, params, id = 1) {
  return new Request("https://worker.test/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) }),
  });
}

for (const target of targets) {
  const bundlePath = path.join(workersDir, target.dir, "worker.mjs");
  const configPath = path.join(workersDir, target.dir, "wrangler.jsonc");
  const exists = fs.existsSync(bundlePath);
  const rawBytes = exists ? fs.statSync(bundlePath).size : 0;
  const gzipBytes = exists ? zlib.gzipSync(fs.readFileSync(bundlePath), { level: 9 }).length : 0;
  sizes.push({ worker: target.name, rawBytes, gzipBytes });

  await test(`${target.name}: bundle and wrangler config exist`, async () => {
    assert.ok(exists, `missing ${bundlePath}`);
    assert.ok(fs.existsSync(configPath), `missing ${configPath}`);
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    assert.equal(config.name, target.name);
    assert.equal(config.main, "worker.mjs");
    assert.equal(config.compatibility_date, "2026-12-01");
  });

  if (!exists) continue;
  const { default: worker } = await import(pathToFileURL(bundlePath).href);
  assert.equal(typeof worker.fetch, "function", "default export exposes fetch");

  for (const route of target.routes) {
    await test(`${target.name}: GET ${route} serves HTML with security headers`, async () => {
      const response = await worker.fetch(new Request(`https://worker.test${route}`));
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") || "", /^text\/html; charset=utf-8/);
      checkSecurity(response);
      const html = await response.text();
      assert.match(html, /<!doctype html>/i);
      assert.match(html, new RegExp(target.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
      assert.ok(html.length > 50_000, "serves complete portal, not a stub");
    });

    await test(`${target.name}: GET ${route} negotiates structured Markdown`, async () => {
      const response = await worker.fetch(
        new Request(`https://worker.test${route}`, { headers: { accept: "text/markdown" } }),
      );
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") || "", /^text\/markdown; charset=utf-8/);
      checkSecurity(response);
      const markdown = await response.text();
      assert.match(markdown, /^# /m);
      assert.match(markdown, /Provenance/i);
      assert.match(markdown, /MCP/i);
      assert.match(markdown, /get_portal_summary/);
      assert.match(markdown, /get_use_case_architecture/);
      assert.match(markdown, /get_codex_squad/);
    });
  }

  await test(`${target.name}: HTML wins when explicitly preferred over Markdown`, async () => {
    const response = await worker.fetch(
      new Request("https://worker.test/", {
        headers: { accept: "text/markdown;q=0.5, text/html;q=1.0" },
      }),
    );
    assert.match(response.headers.get("content-type") || "", /^text\/html/);
  });

  await test(`${target.name}: /llms.txt names routes, methodology, provenance and MCP`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/llms.txt"));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /^text\/plain; charset=utf-8/);
    checkSecurity(response);
    const text = await response.text();
    assert.match(text, /8-stage|8 stage/i);
    assert.match(text, /\[MEASURED\]/);
    assert.match(text, /\[MODELED\]/);
    assert.match(text, /\[OPEN\]/);
    assert.match(text, /\/api\/mcp/);
    for (const route of target.routes) assert.ok(text.includes(route), `missing route ${route}`);
  });

  await test(`${target.name}: agent card is valid read-only discovery JSON with CORS`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/.well-known/agent-card.json"));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /^application\/json/);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    checkSecurity(response);
    const card = await response.json();
    assert.equal(card.name, target.name);
    assert.equal(card.readOnly, true);
    assert.match(card.url, /^https:\/\//);
    assert.ok(card.capabilities);
    assert.equal(card.mcp.endpoint, "/api/mcp");
    assert.equal(card.mcp.transport, "streamable-http");
    assert.ok(Array.isArray(card.routes));
    assert.ok(card.routes.includes("/api/mcp"));
    assert.equal(card.tools.length, 4);
  });

  await test(`${target.name}: /health returns exact read-only status`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/health"));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /^application\/json/);
    checkSecurity(response);
    assert.deepEqual(await response.json(), {
      ok: true,
      worker: target.name,
      version: VERSION,
      readOnly: true,
    });
  });

  await test(`${target.name}: GET /api/mcp fails closed with a POST hint`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/api/mcp"));
    assert.equal(response.status, 405);
    assert.match(response.headers.get("allow") || "", /POST/);
    checkSecurity(response);
    const body = await response.json();
    assert.match(body.hint, /POST with JSON-RPC 2\.0/);
  });

  await test(`${target.name}: OPTIONS /api/mcp handles CORS preflight`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/api/mcp", { method: "OPTIONS" }));
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.match(response.headers.get("access-control-allow-methods") || "", /POST/);
    checkSecurity(response);
  });

  await test(`${target.name}: MCP initialize`, async () => {
    const response = await worker.fetch(rpcRequest("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1" } }));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /^application\/json/);
    const body = await response.json();
    assert.equal(body.jsonrpc, "2.0");
    assert.equal(body.id, 1);
    assert.equal(body.result.protocolVersion, "2025-03-26");
    assert.deepEqual(body.result.capabilities, { tools: {} });
    assert.equal(body.result.serverInfo.name, target.name);
  });

  await test(`${target.name}: MCP initialized notification is accepted`, async () => {
    const response = await worker.fetch(
      new Request("https://worker.test/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      }),
    );
    assert.equal(response.status, 202);
  });

  await test(`${target.name}: MCP tools/list exposes exactly 4 read-only tools`, async () => {
    const response = await worker.fetch(rpcRequest("tools/list", undefined, 2));
    const body = await response.json();
    assert.equal(body.id, 2);
    const tools = body.result.tools;
    assert.deepEqual(
      tools.map((tool) => tool.name),
      ["get_portal_summary", "list_use_cases", "get_use_case_architecture", "get_codex_squad"],
    );
    for (const tool of tools) {
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
      assert.ok(tool.description.length > 20);
      assert.equal(tool.inputSchema.type, "object");
    }
  });

  async function callTool(name, args, id = 10) {
    const response = await worker.fetch(rpcRequest("tools/call", { name, arguments: args }, id));
    assert.equal(response.status, 200);
    return response.json();
  }

  await test(`${target.name}: tool get_portal_summary`, async () => {
    const body = await callTool("get_portal_summary", {});
    assert.equal(body.error, undefined);
    assert.equal(body.result.isError, undefined);
    const payload = JSON.parse(body.result.content[0].text);
    assert.equal(payload.worker, target.name);
    assert.equal(payload.readOnly, true);
    assert.ok(payload.title);
    assert.ok(payload.headlineStats.length >= 4);
    assert.ok(payload.provenance.rules.includes("[MEASURED]"));
    assert.ok(payload.links.length >= 1);
  });

  await test(`${target.name}: tool list_use_cases`, async () => {
    const body = await callTool("list_use_cases", {});
    const payload = JSON.parse(body.result.content[0].text);
    assert.ok(payload.useCases.length >= 3);
    assert.ok(payload.useCases.some((useCase) => useCase.id === target.useCaseId));
    for (const useCase of payload.useCases) {
      assert.ok(useCase.id && useCase.title && useCase.priority && useCase.headlineMetric);
      assert.equal(useCase.architecture, undefined, "list stays compact");
    }
  });

  await test(`${target.name}: tool get_use_case_architecture returns all 9 layers`, async () => {
    const body = await callTool("get_use_case_architecture", { useCaseId: target.useCaseId });
    const payload = JSON.parse(body.result.content[0].text);
    assert.equal(payload.id, target.useCaseId);
    assert.equal(Object.keys(payload.architecture.layers).length, 9);
    for (const layer of ["models", "apps", "data", "integration", "security", "privacy", "governance", "evals", "deployment"]) {
      assert.ok(payload.architecture.layers[layer], `missing ${layer}`);
    }
    assert.ok(payload.review.standard);
    assert.ok(payload.review.findings.length >= 1);
  });

  for (const tier of [1, 7, 12, 24]) {
    await test(`${target.name}: tool get_codex_squad tier ${tier}`, async () => {
      const body = await callTool("get_codex_squad", { useCaseId: target.useCaseId, tier });
      const payload = JSON.parse(body.result.content[0].text);
      assert.equal(payload.useCaseId, target.useCaseId);
      assert.equal(payload.tier, tier);
      assert.equal(payload.agents.length, tier);
      assert.ok(payload.humans.length >= 1 && payload.humans.length <= 3);
      assert.equal(payload.humanCore, "1-3 accountable human roles remain fixed at every tier.");
      for (const agent of payload.agents) {
        if (agent.repoUrl) {
          assert.match(agent.repoUrl, /^https:\/\/github\.com\//);
          assert.equal(typeof agent.stars, "number");
          assert.ok(payload.officialSources.some((source) => source.url === agent.repoUrl));
        } else {
          assert.equal(agent.stars, null);
        }
      }
    });
  }

  await test(`${target.name}: invalid useCaseId fails closed with isError`, async () => {
    const body = await callTool("get_use_case_architecture", { useCaseId: "NOT-A-REAL-USE-CASE" });
    assert.equal(body.result.isError, true);
    assert.match(body.result.content[0].text, /Unknown useCaseId/);
  });

  await test(`${target.name}: invalid squad tier fails closed with isError`, async () => {
    const body = await callTool("get_codex_squad", { useCaseId: target.useCaseId, tier: 2 });
    assert.equal(body.result.isError, true);
    assert.match(body.result.content[0].text, /tier/i);
  });

  await test(`${target.name}: unknown tool fails closed with isError`, async () => {
    const body = await callTool("delete_everything", {});
    assert.equal(body.result.isError, true);
    assert.match(body.result.content[0].text, /Unknown tool/);
  });

  await test(`${target.name}: unknown method returns JSON-RPC -32601`, async () => {
    const response = await worker.fetch(rpcRequest("resources/list", {}, 99));
    const body = await response.json();
    assert.equal(body.error.code, -32601);
  });

  await test(`${target.name}: malformed JSON returns JSON-RPC -32700`, async () => {
    const response = await worker.fetch(
      new Request("https://worker.test/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error.code, -32700);
  });

  await test(`${target.name}: unknown route returns 404`, async () => {
    const response = await worker.fetch(new Request("https://worker.test/not-a-route"));
    assert.equal(response.status, 404);
    checkSecurity(response);
  });
}

console.log("\nBundle sizes (single-file ES modules):");
for (const size of sizes) {
  const rawMiB = (size.rawBytes / 1024 / 1024).toFixed(3);
  const gzipKiB = (size.gzipBytes / 1024).toFixed(1);
  console.log(`  ${size.worker}: raw=${size.rawBytes} bytes (${rawMiB} MiB), gzip=${size.gzipBytes} bytes (${gzipKiB} KiB)`);
  assert.ok(size.rawBytes > 0 && size.rawBytes < 10 * 1024 * 1024, `${size.worker} must stay below 10 MB`);
}

console.log(`\n${tests - failures}/${tests} tests passed.`);
if (failures) {
  console.error(`${failures} test(s) failed.`);
  process.exit(1);
}
console.log("PASS: Worker route, MCP, security, fail-closed, and size contracts.");