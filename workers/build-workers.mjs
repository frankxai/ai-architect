#!/usr/bin/env node
/**
 * Deterministic, zero-dependency build for the three public flagship Workers.
 *
 * Reads only public artifacts in this worktree and emits one self-contained
 * ES module per Worker plus a wrangler.jsonc. No npm install, bundler, network
 * call, secret, binding, or runtime asset lookup is required.
 *
 * Atomic API upload shape: metadata.main_module = "worker.mjs" and one module
 * part named worker.mjs (application/javascript+module).
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const VERSION = "2026.12.27";
const COMPATIBILITY_DATE = "2026-12-01";
const MAX_WORKER_BYTES = 10 * 1024 * 1024;
const HUMAN_CORE = "1-3 accountable human roles remain fixed at every tier.";
const workersDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(workersDir, "..");

const inputPaths = {
  publicFlagships: "data/public-flagships.json",
  amsterdam: "data/amsterdam-enterprise.json",
  officialSources: "codex-squads/github-official-sources.json",
  studioHtml: "portals/public/studio-hub/index.html",
  customerHtml: "portals/public/customer-zero/index.html",
  amsterdamHubHtml: "portals/public/amsterdam-enterprise/index.html",
  highTechHtml: "portals/public/amsterdam-enterprise/high-tech.html",
  telecomHtml: "portals/public/amsterdam-enterprise/telecom.html",
  financialServicesHtml: "portals/public/amsterdam-enterprise/financial-services.html",
};

function readText(relativePath) {
  const fullPath = path.join(root, relativePath);
  assert.ok(fs.existsSync(fullPath), `Missing public input: ${relativePath}`);
  return fs.readFileSync(fullPath, "utf8");
}

function readJson(relativePath) {
  return JSON.parse(readText(relativePath));
}

function serialize(value) {
  return JSON.stringify(value).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function compactLinks(links) {
  return links.filter((link) => link && link.url).map((link) => ({
    name: link.name || link.label || link.title || link.url,
    url: link.url,
    ...(link.type ? { type: link.type } : {}),
    ...(link.handle ? { handle: link.handle } : {}),
    ...(link.tagline ? { tagline: link.tagline } : {}),
  }));
}

function compactCase(item) {
  return {
    id: item.id,
    title: item.title,
    publisher: item.publisher,
    published: item.published,
    verifiedOn: item.verifiedOn,
    region: item.region,
    sourceUrls: item.sourceUrls || [],
    summary: item.summary,
  };
}

function compactUseCase(useCase, route, vertical) {
  assert.ok(useCase.architecture?.layers, `${useCase.id}: missing architecture layers`);
  assert.equal(Object.keys(useCase.architecture.layers).length, 9, `${useCase.id}: expected 9 layers`);
  assert.ok(useCase.review?.standard, `${useCase.id}: missing technical review`);
  for (const tier of [1, 7, 12, 24]) {
    const tierData = useCase.squad?.tiers?.[String(tier)];
    assert.ok(tierData, `${useCase.id}: missing squad tier ${tier}`);
    assert.equal(tierData.count, tier, `${useCase.id}: tier ${tier} count mismatch`);
    assert.equal(tierData.agents.length, tier, `${useCase.id}: tier ${tier} roster mismatch`);
  }
  return {
    id: useCase.id,
    title: useCase.title,
    priority: useCase.priority,
    status: useCase.status,
    statusTag: useCase.statusTag,
    summary: useCase.summary,
    headlineMetric: useCase.headlineMetric,
    route,
    vertical,
    discoverySources: useCase.discovery?.sources || [],
    architecture: useCase.architecture,
    review: useCase.review,
    killCriterion: useCase.roadmap?.killCriterion || null,
    squad: useCase.squad,
  };
}

function makePage({ route, title, eyebrow, subtitle, provenance, headlineStats, useCaseIds, links, sourceCases, html }) {
  assert.ok(html.includes("<!doctype html>") || html.includes("<!DOCTYPE html>"), `${route}: invalid HTML input`);
  return {
    route,
    title,
    eyebrow,
    subtitle,
    provenance,
    headlineStats,
    useCaseIds,
    links: compactLinks(links),
    sourceCases: sourceCases.map(compactCase),
    html,
  };
}

function assertUniqueUseCases(useCases) {
  const ids = useCases.map((useCase) => useCase.id);
  assert.equal(new Set(ids).size, ids.length, "Use-case IDs must be unique within a Worker");
}

function validateOfficialCitations(useCases, officialRepos) {
  const byUrl = new Map(officialRepos.map((repo) => [repo.url, repo]));
  for (const useCase of useCases) {
    for (const tier of Object.values(useCase.squad.tiers)) {
      for (const agent of tier.agents) {
        if (!agent.repoUrl) {
          assert.equal(agent.stars, null, `${useCase.id}/${agent.name}: bespoke source must have null stars`);
          continue;
        }
        const source = byUrl.get(agent.repoUrl);
        assert.ok(source, `${useCase.id}/${agent.name}: missing official source for ${agent.repoUrl}`);
        assert.equal(agent.stars, source.stars, `${useCase.id}/${agent.name}: star count drift`);
      }
    }
  }
}

/**
 * This function is serialized into every Worker. Keep every runtime dependency
 * inside the function body: the generated module supplies only PORTAL.
 */
function createWorker(PORTAL) {
  const PROTOCOL_VERSION = "2025-03-26";
  const SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cache-Control": "public, max-age=300",
  };
  const MCP_CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "Mcp-Session-Id",
  };
  const TOOL_DEFINITIONS = [
    {
      name: "get_portal_summary",
      title: "Get portal summary",
      description: "Read the portal overview, verified KPIs, live links, methodology, and provenance rules. Optionally filter by page route.",
      inputSchema: {
        type: "object",
        properties: {
          route: { type: "string", description: "Optional page route, for example /high-tech." },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "list_use_cases",
      title: "List use cases",
      description: "List compact public use cases with IDs, titles, priorities, statuses, and headline metrics. Optionally filter by page route.",
      inputSchema: {
        type: "object",
        properties: {
          route: { type: "string", description: "Optional page route, for example /telecom." },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "get_use_case_architecture",
      title: "Get use-case architecture",
      description: "Read the complete nine-layer architecture and technical review for one public use case.",
      inputSchema: {
        type: "object",
        properties: {
          useCaseId: { type: "string", description: "Stable use-case ID, for example UC-01, CZ-01, HT-01, TC-01, or FS-01." },
        },
        required: ["useCaseId"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "get_codex_squad",
      title: "Get Codex squad",
      description: "Read the exact human roles, specialist roster, and official GitHub citations for a use case at tier 1, 7, 12, or 24.",
      inputSchema: {
        type: "object",
        properties: {
          useCaseId: { type: "string", description: "Stable use-case ID." },
          tier: { type: "integer", enum: [1, 7, 12, 24], description: "Squad scale tier." },
        },
        required: ["useCaseId", "tier"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
  ];

  const pageByRoute = new Map(PORTAL.pages.map((page) => [page.route, page]));
  const pageAliasToRoute = new Map(Object.entries(PORTAL.aliases || {}));
  const useCaseById = new Map(PORTAL.useCases.map((useCase) => [useCase.id, useCase]));

  function makeHeaders(contentType, extraHeaders) {
    const headers = new Headers(SECURITY_HEADERS);
    if (contentType) headers.set("Content-Type", contentType);
    if (extraHeaders) {
      for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
    }
    return headers;
  }

  function respond(body, status = 200, contentType = "", extraHeaders = null) {
    return new Response(body, { status, headers: makeHeaders(contentType, extraHeaders) });
  }

  function jsonResponse(payload, status = 200, extraHeaders = null) {
    return respond(JSON.stringify(payload), status, "application/json; charset=utf-8", extraHeaders);
  }

  function toolResult(payload, isError = false) {
    const result = { content: [{ type: "text", text: JSON.stringify(payload) }] };
    if (isError) result.isError = true;
    return result;
  }

  function toolError(message) {
    return toolResult({ error: message, readOnly: true }, true);
  }

  function rpcResult(id, result) {
    return { jsonrpc: "2.0", id: id === undefined ? null : id, result };
  }

  function rpcError(id, code, message) {
    return { jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } };
  }

  function normalizePath(pathname) {
    if (pathname.length > 1 && pathname.endsWith("/")) return pathname.replace(/\/+$/, "");
    return pathname || "/";
  }

  function acceptsMarkdown(request) {
    const accept = request.headers.get("Accept") || "";
    if (!accept.includes("text/markdown")) return false;
    let markdownQ = 0;
    let htmlQ = 0;
    for (const entry of accept.split(",")) {
      const parts = entry.trim().split(";");
      const mediaType = parts.shift().trim().toLowerCase();
      let quality = 1;
      for (const parameter of parts) {
        const match = parameter.trim().match(/^q=([0-9.]+)$/i);
        if (match) quality = Number.parseFloat(match[1]);
      }
      if (!Number.isFinite(quality)) quality = 0;
      if (mediaType === "text/markdown") markdownQ = Math.max(markdownQ, quality);
      if (mediaType === "text/html" || mediaType === "application/xhtml+xml") htmlQ = Math.max(htmlQ, quality);
    }
    return markdownQ > 0 && markdownQ >= htmlQ;
  }

  function findPage(route) {
    if (typeof route !== "string" || !route) return null;
    const normalized = normalizePath(route);
    const canonical = pageAliasToRoute.get(normalized) || normalized;
    return pageByRoute.get(canonical) || null;
  }

  function useCasesForRoute(route) {
    if (!route) return PORTAL.useCases;
    const page = findPage(route);
    if (!page) return null;
    return page.useCaseIds.map((id) => useCaseById.get(id)).filter(Boolean);
  }

  function statsLines(stats) {
    return stats.map((stat) => `- **${stat.value}** — ${stat.label} (${stat.tag})`);
  }

  function renderMarkdown(page, requestedRoute) {
    const useCases = useCasesForRoute(page.route) || [];
    const links = page.links.length ? page.links : PORTAL.links;
    return [
      `# ${page.title}`,
      "",
      `> ${page.eyebrow || PORTAL.eyebrow}`,
      "",
      page.subtitle,
      "",
      `Route: \`${requestedRoute || page.route}\` · Worker: \`${PORTAL.worker}\` · Version: \`${PORTAL.version}\` · Read-only: \`true\``,
      "",
      "## Page architecture",
      "",
      "- **Runtime:** one self-contained Cloudflare Worker ES module with inline HTML, inline public data, and no runtime imports.",
      `- **Methodology v4:** ${PORTAL.methodology.stages.map((stage) => `${stage.num}. ${stage.label}`).join(" → ")}.`,
      `- **Nine architecture layers:** ${PORTAL.architectureLayers.map((layer) => layer.title).join("; ")}.`,
      "- **Squad model:** 1 / 7 / 12 / 24 specialist agents over a fixed 1-3 person accountable human core.",
      "- **Read-only boundary:** no model calls, writes, customer data, external fetches, credentials, or mutation tools. Every MCP response derives from the embedded verified public dataset.",
      "",
      "## Verified KPIs and provenance",
      "",
      ...statsLines(page.headlineStats),
      "- **Provenance rules:** [MEASURED] reproducible public evidence; [MODELED] editable scenario or projection; [OPEN] missing account-specific baseline; [RULED] named human decision.",
      `- **Official GitHub source snapshot:** ${PORTAL.sourceSnapshot.measuredAt}; ${PORTAL.officialRepos.length} repositories; ${PORTAL.sourceSnapshot.method}.`,
      `- **Page provenance:** ${page.provenance}`,
      "",
      "## Use cases",
      "",
      ...useCases.map((useCase) => `- **${useCase.id} · ${useCase.title}** (${useCase.priority}, ${useCase.statusTag}) — ${useCase.headlineMetric}`),
      "",
      "## MCP tools",
      "",
      `Endpoint: \`POST /api/mcp\` · Transport: Streamable HTTP · Protocol: \`${PROTOCOL_VERSION}\` · JSON-RPC 2.0.`,
      "",
      ...TOOL_DEFINITIONS.map((tool) => `- \`${tool.name}\` — ${tool.description}`),
      "",
      "## Live links",
      "",
      ...links.map((link) => `- [${link.name}](${link.url})${link.type ? ` — ${link.type}` : ""}`),
      "",
      "## Agent discovery",
      "",
      "- `/llms.txt` — concise route, methodology, provenance, and MCP index.",
      "- `/.well-known/agent-card.json` — read-only agent-discovery card with CORS.",
      "- `/health` — deterministic Worker health and version.",
      "",
    ].join("\n");
  }

  function renderLlms() {
    return [
      `# ${PORTAL.title}`,
      "",
      `> ${PORTAL.subtitle}`,
      "",
      `Worker: ${PORTAL.worker}`,
      `Version: ${PORTAL.version}`,
      "Read-only: true",
      "Runtime: single-file Cloudflare Worker ES module; no external runtime dependencies",
      "",
      "## Live routes",
      "",
      ...PORTAL.pages.map((page) => `- ${page.route} — ${page.title} (GET/HEAD; HTML or text/markdown by Accept negotiation)`),
      ...Object.entries(PORTAL.aliases || {}).map(([alias, canonical]) => `- ${alias} — alias of ${canonical} (same HTML and Markdown contract)`),
      "- /llms.txt — this index",
      "- /.well-known/agent-card.json — agent-discovery card (GET, CORS enabled)",
      "- /health — JSON health, worker name, version, and readOnly:true",
      "- /api/mcp — read-only MCP Streamable HTTP endpoint (POST JSON-RPC 2.0; GET returns 405)",
      "",
      "## Methodology v4",
      "",
      `${PORTAL.methodology.name}: eight gated stages — ${PORTAL.methodology.stages.map((stage) => stage.label).join("; ")}.`,
      `Architecture: nine layers — ${PORTAL.architectureLayers.map((layer) => layer.title).join("; ")}.`,
      `Squads: 1 / 7 / 12 / 24 specialist agents over a fixed 1-3 person accountable human core.`,
      "",
      "## Verified provenance boundaries",
      "",
      "- [MEASURED] Publicly sourced observation with a source and verification date.",
      "- [MODELED] Editable assumption, scenario, or projection; never presented as a measured account result.",
      "- [OPEN] Missing, disputed, stale, or account-specific evidence; no value is invented.",
      "- [RULED] A named human decision; publication, spend, credentials, DNS, destructive actions, and external sends remain human-gated.",
      `- Official GitHub snapshot: ${PORTAL.sourceSnapshot.measuredAt}; ${PORTAL.officialRepos.length} repositories; ${PORTAL.sourceSnapshot.method}.`,
      "- Public-source-only bundle: no private client identifiers, local paths, personal references, credentials, or customer records.",
      "",
      "## Read-only MCP",
      "",
      "Endpoint: POST /api/mcp",
      `Protocol: MCP ${PROTOCOL_VERSION} over Streamable HTTP with JSON-RPC 2.0`,
      "Methods: initialize, notifications/initialized, tools/list, tools/call",
      "Tools:",
      ...TOOL_DEFINITIONS.map((tool) => `- ${tool.name}: ${tool.description}`),
      "",
    ].join("\n");
  }

  function buildAgentCard() {
    const baseUrl = `https://${PORTAL.worker}.workers.dev`;
    return {
      name: PORTAL.worker,
      description: PORTAL.subtitle,
      url: `${baseUrl}/`,
      supportedInterfaces: [
        {
          url: `${baseUrl}/api/mcp`,
          protocolBinding: "JSONRPC",
          protocolVersion: "1.0",
        },
      ],
      provider: {
        organization: "AI Architect Studio",
        url: "https://github.com/AI-Architect-Studio",
      },
      version: PORTAL.version,
      documentationUrl: `${baseUrl}/llms.txt`,
      capabilities: {
        streaming: false,
        pushNotifications: false,
        extendedAgentCard: false,
      },
      defaultInputModes: ["application/json", "text/plain"],
      defaultOutputModes: ["application/json", "text/markdown", "text/html", "text/plain"],
      skills: TOOL_DEFINITIONS.map((tool) => ({
        id: tool.name,
        name: tool.title,
        description: tool.description,
        tags: ["read-only", "architecture", "provenance", "mcp"],
        inputModes: ["application/json"],
        outputModes: ["application/json", "text/markdown"],
      })),
      routes: [
        ...PORTAL.pages.map((page) => page.route),
        ...Object.keys(PORTAL.aliases || {}),
        "/llms.txt",
        "/.well-known/agent-card.json",
        "/health",
        "/api/mcp",
      ],
      mcp: {
        endpoint: "/api/mcp",
        url: `${baseUrl}/api/mcp`,
        transport: "streamable-http",
        protocolVersion: PROTOCOL_VERSION,
        methods: ["initialize", "notifications/initialized", "tools/list", "tools/call"],
      },
      tools: TOOL_DEFINITIONS.map((tool) => ({
        name: tool.name,
        description: tool.description,
        readOnly: true,
      })),
      readOnly: true,
      authentication: { required: false, schemes: [] },
      provenance: {
        verifiedAt: PORTAL.sourceSnapshot.measuredAt,
        officialGitHubRepositories: PORTAL.officialRepos.length,
        tags: ["[MEASURED]", "[MODELED]", "[OPEN]", "[RULED]"],
      },
    };
  }

  function portalSummary(route) {
    const page = route ? findPage(route) : null;
    if (route && !page) return null;
    const pages = page ? [page] : PORTAL.pages;
    const sourcePages = page && page.route !== "/" ? [page] : PORTAL.pages;
    const officialCases = [...new Map(sourcePages.flatMap((item) => item.sourceCases).map((item) => [item.id, item])).values()];
    return {
      worker: PORTAL.worker,
      version: PORTAL.version,
      readOnly: true,
      title: page ? page.title : PORTAL.title,
      subtitle: page ? page.subtitle : PORTAL.subtitle,
      eyebrow: page ? page.eyebrow : PORTAL.eyebrow,
      overview: page ? page.subtitle : PORTAL.subtitle,
      headlineStats: page ? page.headlineStats : PORTAL.headlineStats,
      verifiedKpis: page ? page.headlineStats : PORTAL.headlineStats,
      links: page ? page.links : PORTAL.links,
      liveLinks: page ? page.links : PORTAL.links,
      pages: pages.map((item) => ({
        route: item.route,
        title: item.title,
        useCaseIds: item.useCaseIds,
        useCaseCount: item.useCaseIds.length,
      })),
      methodology: PORTAL.methodology,
      architectureLayers: PORTAL.architectureLayers,
      officialCases,
      officialSources: PORTAL.officialRepos,
      provenance: {
        verifiedAt: PORTAL.sourceSnapshot.measuredAt,
        collectionMethod: PORTAL.sourceSnapshot.method,
        officialGitHubRepositories: PORTAL.officialRepos.length,
        rules: ["[MEASURED]", "[MODELED]", "[OPEN]", "[RULED]"],
        definitions: {
          "[MEASURED]": "Reproducible public observation with source and verification date.",
          "[MODELED]": "Editable assumption, scenario, or projection; never a measured account result.",
          "[OPEN]": "Missing, disputed, stale, or account-specific evidence; no value is invented.",
          "[RULED]": "Named human decision with explicit accountability.",
        },
        note: page ? page.provenance : PORTAL.provenance,
        boundary: "Public-source-only data. No private client identifiers, local paths, personal references, credentials, or customer records.",
      },
      mcp: {
        endpoint: "/api/mcp",
        transport: "streamable-http",
        protocolVersion: PROTOCOL_VERSION,
        readOnly: true,
      },
    };
  }

  function listUseCases(route) {
    const useCases = useCasesForRoute(route);
    if (!useCases) return null;
    return {
      worker: PORTAL.worker,
      readOnly: true,
      count: useCases.length,
      useCases: useCases.map((useCase) => ({
        id: useCase.id,
        title: useCase.title,
        priority: useCase.priority,
        status: useCase.status,
        statusTag: useCase.statusTag,
        headlineMetric: useCase.headlineMetric,
        summary: useCase.summary,
        route: useCase.route,
        vertical: useCase.vertical,
      })),
    };
  }

  function findUseCase(useCaseId) {
    if (typeof useCaseId !== "string") return null;
    return useCaseById.get(useCaseId.trim().toUpperCase()) || null;
  }

  function useCaseArchitecture(useCase) {
    return {
      worker: PORTAL.worker,
      id: useCase.id,
      useCaseId: useCase.id,
      title: useCase.title,
      priority: useCase.priority,
      status: useCase.status,
      headlineMetric: useCase.headlineMetric,
      route: useCase.route,
      vertical: useCase.vertical,
      architecture: useCase.architecture,
      review: useCase.review,
      discoverySources: useCase.discoverySources,
      killCriterion: useCase.killCriterion,
    };
  }

  function codexSquad(useCase, tierValue) {
    const tierNumber = typeof tierValue === "number" ? tierValue : Number(tierValue);
    if (![1, 7, 12, 24].includes(tierNumber)) return { error: "Invalid tier: expected one of 1, 7, 12, 24." };
    const tier = useCase.squad?.tiers?.[String(tierNumber)];
    if (!tier) return { error: `Tier ${tierNumber} is not available for ${useCase.id}.` };
    const citedUrls = new Set(tier.agents.map((agent) => agent.repoUrl).filter(Boolean));
    const officialSources = PORTAL.officialRepos.filter((source) => citedUrls.has(source.url));
    return {
      worker: PORTAL.worker,
      useCaseId: useCase.id,
      useCaseTitle: useCase.title,
      tier: tierNumber,
      label: tier.label,
      count: tier.count,
      summary: tier.summary,
      humanCore: PORTAL.squadScale.humanCore,
      sourcing: PORTAL.squadScale.sourcing,
      humans: useCase.squad.humans,
      graders: useCase.squad.graders,
      agents: tier.agents,
      officialSources,
      provenance: {
        measuredAt: PORTAL.sourceSnapshot.measuredAt,
        method: PORTAL.sourceSnapshot.method,
        officialGitHubRepositories: officialSources.length,
      },
    };
  }

  function validateArguments(args, allowedKeys) {
    if (args === undefined) return { value: {} };
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      return { error: "Tool arguments must be a JSON object." };
    }
    for (const key of Object.keys(args)) {
      if (!allowedKeys.includes(key)) {
        return { error: `Unsupported argument "${key}". This read-only server rejects write or unknown parameters.` };
      }
    }
    for (const value of Object.values(args)) {
      if (typeof value === "string" && /^(write|delete|update|create|deploy|publish|execute|spend|credential)\b/i.test(value.trim())) {
        return { error: "Write or sensitive operation rejected. This MCP server is read-only." };
      }
    }
    return { value: args };
  }

  function callTool(params) {
    if (!params || typeof params !== "object" || Array.isArray(params)) {
      return toolError("Invalid tools/call params: expected an object with name and arguments.");
    }
    const name = params.name;
    if (typeof name !== "string") return toolError("Invalid tools/call params: tool name is required.");

    if (name === "get_portal_summary") {
      const parsed = validateArguments(params.arguments, ["route"]);
      if (parsed.error) return toolError(parsed.error);
      const summary = portalSummary(parsed.value.route);
      if (!summary) return toolError(`Unknown route: ${parsed.value.route}`);
      return toolResult(summary);
    }

    if (name === "list_use_cases") {
      const parsed = validateArguments(params.arguments, ["route"]);
      if (parsed.error) return toolError(parsed.error);
      const list = listUseCases(parsed.value.route);
      if (!list) return toolError(`Unknown route: ${parsed.value.route}`);
      return toolResult(list);
    }

    if (name === "get_use_case_architecture") {
      const parsed = validateArguments(params.arguments, ["useCaseId"]);
      if (parsed.error) return toolError(parsed.error);
      if (!parsed.value.useCaseId) return toolError("useCaseId is required.");
      const useCase = findUseCase(parsed.value.useCaseId);
      if (!useCase) return toolError(`Unknown useCaseId: ${parsed.value.useCaseId}`);
      return toolResult(useCaseArchitecture(useCase));
    }

    if (name === "get_codex_squad") {
      const parsed = validateArguments(params.arguments, ["useCaseId", "tier"]);
      if (parsed.error) return toolError(parsed.error);
      if (!parsed.value.useCaseId) return toolError("useCaseId is required.");
      const useCase = findUseCase(parsed.value.useCaseId);
      if (!useCase) return toolError(`Unknown useCaseId: ${parsed.value.useCaseId}`);
      const squad = codexSquad(useCase, parsed.value.tier);
      if (squad.error) return toolError(squad.error);
      return toolResult(squad);
    }

    return toolError(`Unknown tool: ${name}. Only read-only portal tools are available.`);
  }

  async function handleMcp(request) {
    if (request.method === "OPTIONS") {
      return respond(null, 204, "", {
        ...MCP_CORS,
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID",
        "Access-Control-Max-Age": "86400",
      });
    }

    if (request.method === "GET" || request.method === "HEAD") {
      return jsonResponse(
        {
          error: "Method Not Allowed",
          hint: "Use POST with JSON-RPC 2.0",
          endpoint: "/api/mcp",
          protocolVersion: PROTOCOL_VERSION,
          readOnly: true,
        },
        405,
        { ...MCP_CORS, Allow: "POST, OPTIONS" },
      );
    }

    if (request.method !== "POST") {
      return jsonResponse(
        { error: "Method Not Allowed", hint: "Use POST with JSON-RPC 2.0" },
        405,
        { ...MCP_CORS, Allow: "POST, OPTIONS" },
      );
    }

    let message;
    try {
      message = await request.json();
    } catch {
      return jsonResponse(rpcError(null, -32700, "Parse error: request body must be valid JSON."), 400, MCP_CORS);
    }

    if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
      return jsonResponse(rpcError(null, -32600, "Invalid Request: expected one JSON-RPC 2.0 request object."), 400, MCP_CORS);
    }

    const id = Object.prototype.hasOwnProperty.call(message, "id") ? message.id : null;

    if (message.method === "notifications/initialized" || message.method.startsWith("notifications/")) {
      return respond(null, 202, "", MCP_CORS);
    }

    if (message.method === "initialize") {
      return jsonResponse(
        rpcResult(id, {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: {
            name: PORTAL.worker,
            title: PORTAL.title,
            version: PORTAL.version,
          },
          instructions: "Read-only public architecture portal. Use tools/list and tools/call; no write or customer-data operations exist.",
        }),
        200,
        MCP_CORS,
      );
    }

    if (message.method === "ping") {
      return jsonResponse(rpcResult(id, {}), 200, MCP_CORS);
    }

    if (message.method === "tools/list") {
      return jsonResponse(rpcResult(id, { tools: TOOL_DEFINITIONS }), 200, MCP_CORS);
    }

    if (message.method === "tools/call") {
      if (!message.params || typeof message.params !== "object" || Array.isArray(message.params)) {
        return jsonResponse(rpcError(id, -32602, "Invalid params: expected { name, arguments }."), 200, MCP_CORS);
      }
      return jsonResponse(rpcResult(id, callTool(message.params)), 200, MCP_CORS);
    }

    return jsonResponse(rpcError(id, -32601, `Method not found: ${message.method}`), 200, MCP_CORS);
  }

  async function fetch(request) {
    try {
      const url = new URL(request.url);
      const pathname = normalizePath(url.pathname);
      const method = request.method.toUpperCase();

      if (pathname === "/api/mcp") return await handleMcp(request);

      if (pathname === "/.well-known/agent-card.json" && method === "OPTIONS") {
        return respond(null, 204, "", {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Accept",
          "Access-Control-Max-Age": "86400",
        });
      }

      if (method !== "GET" && method !== "HEAD") {
        return jsonResponse(
          { error: "Method Not Allowed", hint: "Use GET or HEAD for public pages." },
          405,
          { Allow: "GET, HEAD, OPTIONS" },
        );
      }

      const headOnly = method === "HEAD";

      if (pathname === "/.well-known/agent-card.json") {
        return respond(JSON.stringify(buildAgentCard()), 200, "application/json; charset=utf-8", {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Accept",
        });
      }

      if (pathname === "/health") {
        return jsonResponse({ ok: true, worker: PORTAL.worker, version: PORTAL.version, readOnly: true });
      }

      if (pathname === "/llms.txt") {
        return respond(renderLlms(), 200, "text/plain; charset=utf-8");
      }

      const page = findPage(pathname);
      if (!page) {
        return jsonResponse(
          {
            error: "Not Found",
            worker: PORTAL.worker,
            hint: "Read /llms.txt for the live route index.",
            readOnly: true,
          },
          404,
        );
      }

      if (acceptsMarkdown(request)) {
        return respond(renderMarkdown(page, pathname), 200, "text/markdown; charset=utf-8", { Vary: "Accept" });
      }

      if (headOnly) {
        return new Response(null, {
          status: 200,
          headers: makeHeaders("text/html; charset=utf-8", { "X-Page-Route": page.route, Vary: "Accept" }),
        });
      }

      return respond(page.html, 200, "text/html; charset=utf-8", { "X-Page-Route": page.route, Vary: "Accept" });
    } catch (error) {
      return jsonResponse(
        {
          ok: false,
          error: "Internal Server Error",
          message: error instanceof Error ? error.message : "Unknown error",
          readOnly: true,
        },
        500,
      );
    }
  }

  return { fetch };
}

const publicFlagships = readJson(inputPaths.publicFlagships);
const amsterdamData = readJson(inputPaths.amsterdam);
const sourceSnapshot = readJson(inputPaths.officialSources);
const officialRepos = sourceSnapshot.officialRepos;
assert.ok(Array.isArray(officialRepos) && officialRepos.length > 0, "Official GitHub source snapshot is empty");

const html = {
  studio: readText(inputPaths.studioHtml),
  customer: readText(inputPaths.customerHtml),
  amsterdamHub: readText(inputPaths.amsterdamHubHtml),
  highTech: readText(inputPaths.highTechHtml),
  telecom: readText(inputPaths.telecomHtml),
  financialServices: readText(inputPaths.financialServicesHtml),
};

const studioUseCases = publicFlagships.studioHub.useCases.map((useCase) => compactUseCase(useCase, "/", "studio-hub"));
const customerUseCases = publicFlagships.customerZero.useCases.map((useCase) => compactUseCase(useCase, "/", "customer-zero"));
const highTechUseCases = amsterdamData.highTech.useCases.map((useCase) => compactUseCase(useCase, "/high-tech", "high-tech"));
const telecomUseCases = amsterdamData.telecom.useCases.map((useCase) => compactUseCase(useCase, "/telecom", "telecom"));
const financialUseCases = amsterdamData.financialServices.useCases.map((useCase) => compactUseCase(useCase, "/financial-services", "financial-services"));
const amsterdamUseCases = [...highTechUseCases, ...telecomUseCases, ...financialUseCases];

assertUniqueUseCases(studioUseCases);
assertUniqueUseCases(customerUseCases);
assertUniqueUseCases(amsterdamUseCases);
for (const useCases of [studioUseCases, customerUseCases, amsterdamUseCases]) {
  validateOfficialCitations(useCases, officialRepos);
}

const studioLinks = compactLinks(publicFlagships.studioHub.properties.map((property) => ({
  name: property.name,
  url: property.url,
  type: property.type,
  handle: property.handle,
  tagline: property.tagline,
})));

const customerLinks = [
  {
    name: "Starlight Intelligence Academy",
    url: "https://starlightintelligence.academy",
    type: "Operator Lab",
    tagline: "Reliable, human-owned AI workflows with explicit gates and evidence receipts.",
  },
  {
    name: "FrankX.ai",
    url: "https://www.frankx.ai",
    type: "Principal Architect narrative and flagship showcase",
    tagline: "Architecture guides, review skill, and public flagship portals.",
  },
  {
    name: "GenCreator",
    url: "https://gencreator.ai",
    type: "Creator product surface",
    tagline: "Editorial prompt patterns and skill packs for creator workflows.",
  },
];

const officialCaseLinks = (cases) => cases.flatMap((item) => (item.sourceUrls || []).map((url) => ({
  name: `${item.id} · ${item.title}`,
  url,
  type: item.publisher,
})));

const amsterdamHubStats = [
  {
    value: String(amsterdamData.hub.portalIndex.length),
    label: "priority enterprise vertical portals with public-source dossiers",
    tag: "MEASURED 2026-12-27",
  },
  {
    value: String(amsterdamUseCases.length),
    label: "gated use cases, each with nine architecture layers and 1-7-12-24 squads",
    tag: "MEASURED 2026-12-27",
  },
  {
    value: "9",
    label: "architecture layers per use case",
    tag: "MEASURED 2026-12-27",
  },
  {
    value: "1-7-12-24",
    label: "Codex squad scale tiers over a fixed 1-3 human core",
    tag: "MEASURED 2026-12-27",
  },
  {
    value: String(officialRepos.length),
    label: "official GitHub repositories indexed with measured star counts",
    tag: "MEASURED 2026-12-27",
  },
];

const amsterdamHubPage = makePage({
  route: "/",
  title: amsterdamData.hub.title,
  eyebrow: `${amsterdamData.hub.role} · ${amsterdamData.hub.team}`,
  subtitle: amsterdamData.hub.purpose,
  provenance: amsterdamData.hub.provenance,
  headlineStats: amsterdamHubStats,
  useCaseIds: amsterdamUseCases.map((useCase) => useCase.id),
  links: [
    { name: "High Tech portal", url: "/high-tech", type: "Vertical portal" },
    { name: "Telecommunications portal", url: "/telecom", type: "Vertical portal" },
    { name: "Financial Services portal", url: "/financial-services", type: "Vertical portal" },
    ...officialCaseLinks([...amsterdamData.highTech.officialCases, ...amsterdamData.telecom.officialCases, ...amsterdamData.financialServices.officialCases]),
  ],
  sourceCases: [],
  html: html.amsterdamHub,
});

const amsterdamPages = [
  amsterdamHubPage,
  makePage({
    route: "/high-tech",
    title: amsterdamData.highTech.title,
    eyebrow: amsterdamData.highTech.eyebrow,
    subtitle: amsterdamData.highTech.subtitle,
    provenance: amsterdamData.highTech.provenance,
    headlineStats: amsterdamData.highTech.headlineStats,
    useCaseIds: highTechUseCases.map((useCase) => useCase.id),
    links: [
      { name: "Amsterdam enterprise hub", url: "/", type: "Portal route" },
      ...officialCaseLinks(amsterdamData.highTech.officialCases),
    ],
    sourceCases: amsterdamData.highTech.officialCases,
    html: html.highTech,
  }),
  makePage({
    route: "/telecom",
    title: amsterdamData.telecom.title,
    eyebrow: amsterdamData.telecom.eyebrow,
    subtitle: amsterdamData.telecom.subtitle,
    provenance: amsterdamData.telecom.provenance,
    headlineStats: amsterdamData.telecom.headlineStats,
    useCaseIds: telecomUseCases.map((useCase) => useCase.id),
    links: [
      { name: "Amsterdam enterprise hub", url: "/", type: "Portal route" },
      ...officialCaseLinks(amsterdamData.telecom.officialCases),
    ],
    sourceCases: amsterdamData.telecom.officialCases,
    html: html.telecom,
  }),
  makePage({
    route: "/financial-services",
    title: amsterdamData.financialServices.title,
    eyebrow: amsterdamData.financialServices.eyebrow,
    subtitle: amsterdamData.financialServices.subtitle,
    provenance: amsterdamData.financialServices.provenance,
    headlineStats: amsterdamData.financialServices.headlineStats,
    useCaseIds: financialUseCases.map((useCase) => useCase.id),
    links: [
      { name: "Amsterdam enterprise hub", url: "/", type: "Portal route" },
      ...officialCaseLinks(amsterdamData.financialServices.officialCases),
    ],
    sourceCases: amsterdamData.financialServices.officialCases,
    html: html.financialServices,
  }),
];

const amsterdamAliases = {
  "/index.html": "/",
  "/high-tech.html": "/high-tech",
  "/telecom.html": "/telecom",
  "/financial-services.html": "/financial-services",
};

const definitions = [
  {
    worker: "ai-architect-studio-hub",
    directory: "ai-architect-studio-hub",
    title: publicFlagships.studioHub.title,
    subtitle: publicFlagships.studioHub.subtitle,
    eyebrow: publicFlagships.studioHub.eyebrow,
    provenance: publicFlagships.studioHub.provenance,
    methodology: publicFlagships.studioHub.methodology,
    architectureLayers: publicFlagships.studioHub.architectureLayers,
    squadScale: publicFlagships.studioHub.squadScale,
    headlineStats: publicFlagships.studioHub.headlineStats,
    links: studioLinks,
    pages: [
      makePage({
        route: "/",
        title: publicFlagships.studioHub.title,
        eyebrow: publicFlagships.studioHub.eyebrow,
        subtitle: publicFlagships.studioHub.subtitle,
        provenance: publicFlagships.studioHub.provenance,
        headlineStats: publicFlagships.studioHub.headlineStats,
        useCaseIds: studioUseCases.map((useCase) => useCase.id),
        links: studioLinks,
        sourceCases: [],
        html: html.studio,
      }),
    ],
    useCases: studioUseCases,
  },
  {
    worker: "starlight-customer-zero",
    directory: "starlight-customer-zero",
    title: publicFlagships.customerZero.title,
    subtitle: publicFlagships.customerZero.subtitle,
    eyebrow: publicFlagships.customerZero.eyebrow,
    provenance: publicFlagships.customerZero.provenance,
    methodology: publicFlagships.studioHub.methodology,
    architectureLayers: publicFlagships.studioHub.architectureLayers,
    squadScale: { tiers: [1, 7, 12, 24], humanCore: HUMAN_CORE, sourcing: publicFlagships.studioHub.squadScale.sourcing },
    headlineStats: publicFlagships.customerZero.headlineStats,
    links: customerLinks,
    pages: [
      makePage({
        route: "/",
        title: publicFlagships.customerZero.title,
        eyebrow: publicFlagships.customerZero.eyebrow,
        subtitle: publicFlagships.customerZero.subtitle,
        provenance: publicFlagships.customerZero.provenance,
        headlineStats: publicFlagships.customerZero.headlineStats,
        useCaseIds: customerUseCases.map((useCase) => useCase.id),
        links: customerLinks,
        sourceCases: [],
        html: html.customer,
      }),
    ],
    useCases: customerUseCases,
  },
  {
    worker: "amsterdam-enterprise-ai",
    directory: "amsterdam-enterprise-ai",
    title: amsterdamData.hub.title,
    subtitle: amsterdamData.hub.purpose,
    eyebrow: `${amsterdamData.hub.role} · ${amsterdamData.hub.team}`,
    provenance: amsterdamData.hub.provenance,
    methodology: amsterdamData.highTech.methodology,
    architectureLayers: amsterdamData.highTech.architectureLayers,
    squadScale: amsterdamData.highTech.squadScale,
    headlineStats: amsterdamHubStats,
    links: compactLinks(amsterdamHubPage.links),
    pages: amsterdamPages,
    aliases: amsterdamAliases,
    useCases: amsterdamUseCases,
  },
];

const runtimeSource = `(${createWorker.toString()})`;
const outputs = definitions.map((definition) => {
  const portal = {
    worker: definition.worker,
    version: VERSION,
    title: definition.title,
    subtitle: definition.subtitle,
    eyebrow: definition.eyebrow,
    provenance: definition.provenance,
    methodology: definition.methodology,
    architectureLayers: definition.architectureLayers,
    squadScale: {
      tiers: [1, 7, 12, 24],
      humanCore: definition.squadScale.humanCore || HUMAN_CORE,
      sourcing: definition.squadScale.sourcing,
    },
    headlineStats: definition.headlineStats,
    links: definition.links,
    pages: definition.pages,
    aliases: definition.aliases || {},
    useCases: definition.useCases,
    officialRepos,
    bespokeExtensions: sourceSnapshot.bespokeExtensions || [],
    sourceSnapshot: {
      measuredAt: sourceSnapshot.measuredAt,
      method: sourceSnapshot.method,
    },
  };
  const banner = [
    "/**",
    ` * ${definition.worker} · ${VERSION}`,
    " * Deterministic public build. No imports, bindings, secrets, network calls, or external assets.",
    ` * Atomic Workers API upload: metadata.main_module = "worker.mjs"; compatibility_date = "${COMPATIBILITY_DATE}".`,
    " * Source data: public verified portal artifacts and the 2026-12-27 official GitHub snapshot.",
    " */",
    "",
  ].join("\n");
  const code = `${banner}const PORTAL = ${serialize(portal)};\n\nconst createWorker = ${runtimeSource};\n\nexport default createWorker(PORTAL);\n`;
  const config = {
    name: definition.worker,
    main: "worker.mjs",
    compatibility_date: COMPATIBILITY_DATE,
    workers_dev: true,
    observability: {
      enabled: true,
      logs: { enabled: true, head_sampling_rate: 1 },
      traces: { enabled: true, head_sampling_rate: 0.05 },
    },
  };
  return { ...definition, code, config };
});

for (const output of outputs) {
  const bytes = Buffer.byteLength(output.code, "utf8");
  assert.ok(bytes < MAX_WORKER_BYTES, `${output.worker}: ${bytes} bytes exceeds Cloudflare's 10 MB limit`);
  assert.ok(!/^\s*import\s/m.test(output.code), `${output.worker}: runtime must not import external modules`);
  assert.ok(output.code.includes("export default createWorker(PORTAL);"), `${output.worker}: missing module export`);
}

for (const output of outputs) {
  const directory = path.join(workersDir, output.directory);
  fs.mkdirSync(directory, { recursive: true });
  const workerPath = path.join(directory, "worker.mjs");
  const configPath = path.join(directory, "wrangler.jsonc");
  const workerTemp = `${workerPath}.tmp`;
  const configTemp = `${configPath}.tmp`;
  fs.writeFileSync(workerTemp, output.code, "utf8");
  fs.writeFileSync(configTemp, `${JSON.stringify(output.config, null, 2)}\n`, "utf8");
  fs.renameSync(workerTemp, workerPath);
  fs.renameSync(configTemp, configPath);
}

console.log(`build-workers: ${outputs.length} self-contained Workers · version ${VERSION} · compatibility ${COMPATIBILITY_DATE}`);
for (const output of outputs) {
  const buffer = Buffer.from(output.code, "utf8");
  const gzip = zlib.gzipSync(buffer, { level: 9 });
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  console.log(`${output.worker}: raw=${buffer.length} bytes, gzip=${gzip.length} bytes, sha256=${sha256}, main_module=worker.mjs`);
}
console.log("PASS: deterministic build, 9-layer data, squad citations, zero imports, and <10 MB per Worker.");