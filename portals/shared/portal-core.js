/* Applied AI Architect v4 — Zero-Dependency Interactive Portal Engine
 * Renders:
 *  - Sticky provenance & executive brief toolbar
 *  - Use-case prioritization grid with filters
 *  - Full 8-Stage Methodology Drilldown Workspace (keyboard ARIA tablist)
 *  - Interactive Stage 3 UI/UX mockups (custom window.PORTAL_WIDGETS hooks)
 *  - Interactive Stage 4 ROI / Yield calculator with [MEASURED]/[MODELED]/[OPEN] badges
 *  - Interactive Stage 5 9-Layer Applied AI Target Architecture SVG inspector
 *  - Interactive Stage 8 1 -> 7 -> 12 -> 24 Codex Agent & Skills Squad Visualizer
 *    with downloadable AGENTS.md and skills-pack.json starters
 */
(function () {
  "use strict";

  const STAGES = [
    { key: "discovery", num: "1", label: "Problem & discovery" },
    { key: "prd", num: "2", label: "PRD & guardrails" },
    { key: "uiux", num: "3", label: "User flows & UI/UX" },
    { key: "roi", num: "4", label: "Quantified ROI" },
    { key: "architecture", num: "5", label: "9-layer architecture" },
    { key: "review", num: "6", label: "Tech review" },
    { key: "roadmap", num: "7", label: "30/60/90 roadmap & BOM" },
    { key: "squad", num: "8", label: "Codex squad (1-7-12-24)" }
  ];

  const NINE_LAYERS = [
    { id: "models", title: "1. Models & routing", y: 16 },
    { id: "apps", title: "2. Applications & surfaces", y: 58 },
    { id: "data", title: "3. Data & knowledge fabric", y: 100 },
    { id: "integration", title: "4. Integration, APIs & MCP", y: 142 },
    { id: "security", title: "5. Identity & security", y: 184 },
    { id: "privacy", title: "6. Privacy & residency", y: 226 },
    { id: "governance", title: "7. Governance & human gates", y: 268 },
    { id: "evals", title: "8. Evaluations & observability", y: 310 },
    { id: "deployment", title: "9. Deployment & recovery", y: 352 }
  ];

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (!url) return "#";
    const s = String(url).trim();
    if (/^(https?:\/\/|mailto:|\/|\.\.?\/|#)/i.test(s)) return s;
    return "#";
  }

  function badge(tag, text) {
    const t = String(tag || "OPEN").toUpperCase();
    const cls =
      t.includes("MEASURED") ? "badge-measured" :
      t.includes("MODELED") || t.includes("SIMULAT") || t.includes("TARGET") ? "badge-modeled" :
      t.includes("BLOCK") || t.includes("FAIL") ? "badge-danger" :
      t.includes("PRIVATE") ? "badge-private" :
      "badge-open";
    return `<span class="badge ${cls}">${esc(text || t)}</span>`;
  }

  function fmt(num, unit, step) {
    if (typeof num !== "number" || !isFinite(num)) return String(num);
    const stepNum = step != null ? Number(step) : NaN;
    let decimals = 0;
    if (isFinite(stepNum) && stepNum > 0 && stepNum < 1) {
      const m = String(stepNum).match(/\.(\d+)/);
      decimals = m ? m[1].length : 2;
    } else if (!Number.isInteger(num)) {
      decimals = Math.abs(num) < 10 ? 2 : 1;
    }
    if ((unit === "EUR" || unit === "USD" || unit === "EUR/mo") && (decimals > 0 || !Number.isInteger(num))) {
      decimals = Math.max(decimals, 2);
    }
    const isMoney = unit === "EUR" || unit === "USD" || unit === "EUR/mo";
    const opts = { minimumFractionDigits: isMoney ? decimals : 0, maximumFractionDigits: decimals };
    const s = num.toLocaleString("en-US", opts);
    if (unit === "EUR") return `€${s}`;
    if (unit === "USD") return `$${s}`;
    if (unit === "EUR/mo") return `€${s}/mo`;
    if (unit === "hrs") return `${s} hrs`;
    if (unit === "FTE") return `${num.toFixed(2)} FTE`;
    if (unit === "%") return `${decimals > 0 ? s : Math.round(num)}%`;
    return unit ? `${s} ${unit}` : s;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 200);
  }

  function copyText(text, btn) {
    const orig = btn ? btn.textContent : "";
    const done = () => {
      if (!btn) return;
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = orig; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {});
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (_) {}
      ta.remove();
    }
  }

  function buildAgentsMd(data, uc, tier) {
    const tierObj = (uc.squad && uc.squad.tiers && uc.squad.tiers[String(tier)]) || { label: `Tier ${tier}`, agents: [] };
    const humans = (uc.squad && uc.squad.humans) || [];
    const lines = [
      `# AGENTS.md — ${data.title || "Applied AI Architect"} / ${uc.id}: ${uc.title}`,
      ``,
      `Generated by Applied AI Architect v4 (${tierObj.label || tier} agents).`,
      `Status: starter configuration — verify scopes, credentials, and human gates before live execution.`,
      `Install: save or rename this file to \`AGENTS.md\` inside a fresh starter-pack directory after human review.`,
      ``,
      `## Accountable humans (non-delegable)`,
      ...humans.map((h) => `- **${h.role}** — ${h.owns}`),
      ``,
      `## Non-negotiable guardrails (prohibited actions)`,
      ...((uc.prd && uc.prd.mustNot) || ["Zero unauthorized spend, pricing changes, external sends, or production merges without human sign-off."]).map((g) => `- ${String(g).trim()}`),
      ``,
      `## Codex agent squad (${tierObj.agents.length} agents)`,
      ...tierObj.agents.map((a, i) => [
        `### ${i + 1}. ${a.name} (${a.group || "Specialist"})`,
        `- Responsibility: ${a.role}`,
        `- Tools / Scope: ${a.tools || "read-only workspace + cited docs"}`,
        `- Finish gate: ${a.gate || "draft + human review"}`,
        `- Reference: ${a.repoUrl ? `${a.repo} (${a.repoUrl})` : (a.repo || "Starlight bespoke module")}`,
        ``
      ].join("\n"))
    ];
    return lines.join("\n");
  }

  function buildSkillsPackJson(data, uc, tier) {
    const tierObj = (uc.squad && uc.squad.tiers && uc.squad.tiers[String(tier)]) || { label: `Tier ${tier}`, agents: [] };
    return JSON.stringify({
      schema: "ai-architect.codex-squad-pack.v4",
      portal: data.id || "portal",
      useCase: uc.id,
      title: uc.title,
      tier: Number(tier),
      provenance: "STARTER_CONFIG",
      generatedAt: "2026-12-27",
      humans: (uc.squad && uc.squad.humans) || [],
      guardrails: (uc.prd && uc.prd.mustNot) || [],
      agents: tierObj.agents || [],
      mcpRequirements: (uc.architecture && uc.architecture.layers && uc.architecture.layers.integration && uc.architecture.layers.integration.components) || []
    }, null, 2);
  }

  function initPortal() {
    const data = window.PORTAL_DATA;
    if (!data) return;

    const root = document.getElementById("portal-app");
    if (!root) return;

    const widgets = window.PORTAL_WIDGETS || {};
    function readUcFromUrl() {
      try {
        const params = new URLSearchParams(window.location.search || "");
        const candidate = params.get("uc") || params.get("case");
        if (candidate && (data.useCases || []).some((u) => u.id === candidate)) return candidate;
      } catch (_) {}
      return null;
    }
    let state = {
      filter: "all",
      selectedUcId: readUcFromUrl() || (data.useCases && data.useCases[0] && data.useCases[0].id) || null,
      activeStage: "discovery",
      activeLayer: "models",
      squadTier: "7"
    };

    function syncUrlUc(id) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("uc", id);
        if (window.history && window.history.replaceState) window.history.replaceState(null, "", url.toString());
      } catch (_) {}
    }

    function filteredUseCases() {
      return (data.useCases || []).filter((u) => {
        if (state.filter === "all") return true;
        return String(u.priority || "").toLowerCase() === state.filter ||
               String(u.status || "").toLowerCase() === state.filter;
      });
    }

    function getSelectedUc() {
      return (data.useCases || []).find((u) => u.id === state.selectedUcId) || (data.useCases || [])[0];
    }

    function renderUseCaseGrid() {
      const grid = document.getElementById("uc-grid");
      if (!grid) return;
      const list = filteredUseCases();
      if (!list.length) {
        grid.innerHTML = `<div class="card-wash"><p style="margin:0;">No use cases match filter "${esc(state.filter)}". Select "All" to view the full portfolio.</p></div>`;
        return;
      }
      grid.innerHTML = list.map((u) => `
        <button type="button" class="uc-card" data-uc="${esc(u.id)}" aria-selected="${u.id === state.selectedUcId ? "true" : "false"}">
          <div class="uc-meta">
            <span class="uc-id">${esc(u.id)}</span>
            <span style="display:flex;gap:4px;flex-wrap:wrap;">
              ${u.priority ? `<span class="badge badge-accent">${esc(u.priority)}</span>` : ""}
              ${u.status ? badge(u.statusTag || "OPEN", u.status) : ""}
            </span>
          </div>
          <div class="uc-title">${esc(u.title)}</div>
          <p class="uc-summary">${esc(u.summary)}</p>
          <div class="uc-impact">
            <span>${esc(u.headlineMetric || "Open 8-stage dossier")}</span>
            <span aria-hidden="true">→</span>
          </div>
        </button>
      `).join("");

      grid.querySelectorAll(".uc-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedUcId = btn.getAttribute("data-uc");
          syncUrlUc(state.selectedUcId);
          const uc = getSelectedUc();
          if (uc && uc.squad && uc.squad.tiers && !uc.squad.tiers[state.squadTier]) {
            const firstTier = Object.keys(uc.squad.tiers)[0] || "1";
            state.squadTier = firstTier;
          }
          renderUseCaseGrid();
          renderWorkspace();
          const again = grid.querySelector(`[data-uc="${state.selectedUcId}"]`);
          if (again) again.focus({ preventScroll: true });
          const ws = document.getElementById("uc-workspace");
          if (ws && ws.scrollIntoView) ws.scrollIntoView({ block: "nearest" });
        });
      });
    }

    function renderStageDiscovery(uc) {
      const d = uc.discovery || {};
      return `
        <div class="grid-2">
          <div class="card-wash">
            <h4>Executive problem statement</h4>
            <p>${esc(d.problem || "")}</p>
            ${d.whyNow ? `<p><strong>Why now:</strong> ${esc(d.whyNow)}</p>` : ""}
            ${d.currentStack ? `<p class="mono" style="margin-bottom:0;"><strong>Current stack truth:</strong> ${esc(d.currentStack)}</p>` : ""}
          </div>
          <div class="card-wash">
            <h4>Stakeholders & qualification</h4>
            <ul class="clean-list">
              ${(d.stakeholders || []).map((s) => `<li><strong>${esc(s.role)}:</strong> ${esc(s.concern)}</li>`).join("")}
            </ul>
            ${d.nonGoals ? `<h4 style="margin-top:12px;">Explicit non-goals</h4><ul class="clean-list">${d.nonGoals.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
          </div>
        </div>
        ${d.sources && d.sources.length ? `
          <div class="callout" style="margin-top:14px;">
            <strong>Discovery provenance:</strong>
            ${d.sources.map((s) => s.url ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>` : esc(s.label)).join(" · ")}
          </div>
        ` : ""}
      `;
    }

    function renderStagePrd(uc) {
      const p = uc.prd || {};
      return `
        <div class="grid-2">
          <div class="card">
            <h4>Must have (V1 production scope)</h4>
            <ul class="clean-list">
              ${(p.mustHave || []).map((item) => `<li>${esc(item)}</li>`).join("")}
            </ul>
          </div>
          <div class="card" style="border-color:var(--danger-bd);background:var(--danger-bg);">
            <h4 style="color:var(--danger-ink);">Must not have (fail-closed boundaries)</h4>
            <ul class="clean-list" style="color:var(--danger-ink);">
              ${(p.mustNot || []).map((item) => `<li>${esc(item)}</li>`).join("")}
            </ul>
          </div>
        </div>
        <div class="card-wash" style="margin-top:14px;">
          <h4>Acceptance gates & human approval chain</h4>
          <div class="table-wrap" style="margin-top:8px;">
            <table>
              <thead><tr><th>Gate</th><th>Verification rule</th><th>Owner</th><th>State</th></tr></thead>
              <tbody>
                ${(p.acceptance || []).map((g) => `
                  <tr>
                    <td><strong>${esc(g.name)}</strong></td>
                    <td>${esc(g.rule)}</td>
                    <td>${esc(g.owner || "Human owner")}</td>
                    <td>${badge(g.tag || "OPEN", g.state || "OPEN")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderStageUiUx(uc) {
      const u = uc.uiux || {};
      const widgetFn = widgets[uc.id];
      return `
        ${u.flows && u.flows.length ? `
          <h4 style="margin-bottom:10px;">End-to-end user & agent flow</h4>
          <div class="flow-strip">
            ${u.flows.map((f, i) => `
              <div class="flow-step">
                <span class="flow-num">Step ${i + 1} · ${esc(f.actor || "User")}</span>
                <strong>${esc(f.title)}</strong>
                <span>${esc(f.detail)}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
        <div class="mock-frame">
          <div class="mock-chrome">
            <span style="display:inline-flex;align-items:center;gap:8px;">
              <span class="mock-dots"><span></span><span></span><span></span></span>
              <span>${esc(u.mockupTitle || `${uc.title} — interactive UI/UX prototype`)}</span>
            </span>
            <span>${badge("MODELED", "INTERACTIVE PROTOTYPE")}</span>
          </div>
          <div class="mock-body" id="custom-widget-mount">
            ${u.mockupFallback ? `<p>${esc(u.mockupFallback)}</p>` : ""}
          </div>
        </div>
        ${widgetFn ? "" : ""}
      `;
    }

    function renderStageRoi(uc) {
      const r = uc.roi || {};
      const inputs = r.inputs || [];
      return `
        ${r.note ? `<div class="callout callout-warn">${esc(r.note)}</div>` : ""}
        <div class="calc-grid">
          <div class="card-wash">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h4 style="margin:0;">Editable model assumptions</h4>
              ${badge("MODELED", "INTERACTIVE")}
            </div>
            ${inputs.map((inp) => `
              <div class="slider-row">
                <div class="slider-label">
                  <label for="roi-${esc(inp.id)}">${esc(inp.label)}</label>
                  <span class="mono" id="roi-val-${esc(inp.id)}">${esc(fmt(inp.default, inp.unit, inp.step))}</span>
                </div>
                <input type="range" id="roi-${esc(inp.id)}" min="${esc(inp.min)}" max="${esc(inp.max)}" step="${esc(inp.step || 1)}" value="${esc(inp.default)}" />
                ${inp.hint ? `<div style="font-size:11.5px;color:var(--muted);">${esc(inp.hint)}</div>` : ""}
              </div>
            `).join("")}
            ${inputs.length === 0 ? `<p class="mono">No synthetic sliders configured — see measured/open evidence table on the right.</p>` : ""}
          </div>
          <div>
            <div class="calc-output" id="roi-output-box">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="mono" style="font-size:11.5px;color:var(--accent-ink);">${esc(r.headlineLabel || "Modeled annual value")}</span>
                ${badge(r.headlineTag || "MODELED", r.headlineTag || "MODELED")}
              </div>
              <div class="calc-big" id="roi-headline-val">—</div>
              <div id="roi-sub-metrics" style="font-size:13px;color:var(--ink-soft);"></div>
              <div id="roi-bars"></div>
            </div>
            <div class="table-wrap" style="margin-top:12px;">
              <table>
                <thead><tr><th>Metric</th><th>Value</th><th>Provenance</th></tr></thead>
                <tbody>
                  ${(r.evidenceRows || []).map((row) => `
                    <tr>
                      <td>${esc(row.label)}</td>
                      <td class="mono">${esc(row.value)}</td>
                      <td>${badge(row.tag || "OPEN", row.tag || "OPEN")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function bindRoiCalculator(uc) {
      const r = uc.roi || {};
      const inputs = r.inputs || [];
      const customCalc = window.PORTAL_ROI && window.PORTAL_ROI[uc.id];

      function compute() {
        const vals = {};
        inputs.forEach((inp) => {
          const el = document.getElementById(`roi-${inp.id}`);
          const v = el ? parseFloat(el.value) : Number(inp.default);
          vals[inp.id] = v;
          const lbl = document.getElementById(`roi-val-${inp.id}`);
          if (lbl) lbl.textContent = fmt(v, inp.unit, inp.step);
        });

        let res;
        if (typeof customCalc === "function") {
          res = customCalc(vals);
        } else if (r.defaultResult) {
          res = r.defaultResult;
        } else {
          res = { headline: r.staticHeadline || "Discovery baseline [OPEN]", sub: r.staticSub || "", bars: [] };
        }
        const hEl = document.getElementById("roi-headline-val");
        const sEl = document.getElementById("roi-sub-metrics");
        const bEl = document.getElementById("roi-bars");
        if (hEl) hEl.textContent = res.headline;
        if (sEl) sEl.innerHTML = esc(res.sub || "");
        if (bEl) {
          bEl.innerHTML = (res.bars || []).map((b, i) => `
            <div class="bar-row">
              <div class="bar-meta"><span>${esc(b.label)}</span><span class="mono">${esc(b.valueText)}</span></div>
              <div class="bar-track"><div class="bar-fill ${i % 2 === 1 ? "bar-fill-2" : ""}" style="width:${Math.max(0, Math.min(100, b.pct))}%"></div></div>
            </div>
          `).join("");
        }
      }

      inputs.forEach((inp) => {
        const el = document.getElementById(`roi-${inp.id}`);
        if (el) el.addEventListener("input", compute);
      });
      compute();
    }

    function renderStageArchitecture(uc) {
      const arch = uc.architecture || {};
      const layers = arch.layers || {};
      const activeObj = layers[state.activeLayer] || layers.models || { title: "Select a layer", summary: "", components: [], openaiFit: "", failureMode: "" };
      return `
        ${arch.summary ? `<p style="max-width:74ch;margin-bottom:14px;">${esc(arch.summary)}</p>` : ""}
        <div class="arch-wrap">
          <div class="arch-svg-box">
            <svg viewBox="0 0 560 404" width="100%" role="img" aria-label="9-layer Applied AI target architecture diagram" style="display:block;min-width:300px;">
              <defs>
                <marker id="arr-v4" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#9ca3af"/>
                </marker>
              </defs>
              ${NINE_LAYERS.map((l, idx) => {
                const info = layers[l.id] || {};
                const active = state.activeLayer === l.id;
                return `
                  <g class="arch-layer-node ${active ? "active" : ""}" data-layer="${esc(l.id)}" tabindex="0" role="button" aria-label="Inspect ${esc(l.title)}">
                    <rect x="14" y="${l.y}" width="532" height="34" rx="7" fill="${active ? "var(--accent-soft)" : "#ffffff"}" stroke="${active ? "var(--accent)" : "#d6d3cb"}" stroke-width="${active ? "2" : "1"}"/>
                    <text x="28" y="${l.y + 21}" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#111827">${esc(l.title)}</text>
                    <text x="532" y="${l.y + 21}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#4b5563">${esc((info.tag || "").slice(0, 34))}</text>
                  </g>
                  ${idx < NINE_LAYERS.length - 1 ? `<line x1="280" y1="${l.y + 34}" x2="280" y2="${l.y + 42}" stroke="#9ca3af" stroke-width="1.2" marker-end="url(#arr-v4)"/>` : ""}
                `;
              }).join("")}
            </svg>
          </div>
          <div class="card-wash" id="arch-inspector">
            <span class="mono" style="font-size:11px;color:var(--accent-ink);">Layer inspector</span>
            <h3 style="margin-top:4px;">${esc(activeObj.title || (NINE_LAYERS.find((x) => x.id === state.activeLayer) || {}).title || "")}</h3>
            <p>${esc(activeObj.summary || "Click any layer in the diagram to inspect stack choices, OpenAI product alignment, and failure behavior.")}</p>
            ${activeObj.openaiFit ? `<p><strong>OpenAI platform fit:</strong> ${esc(activeObj.openaiFit)}</p>` : ""}
            ${activeObj.components && activeObj.components.length ? `
              <h4>Components & contracts</h4>
              <div class="pill-list">${activeObj.components.map((c) => `<span class="badge badge-accent">${esc(c)}</span>`).join("")}</div>
            ` : ""}
            ${activeObj.failureMode ? `<div class="callout callout-warn" style="margin-top:12px;"><strong>Failure & fallback:</strong> ${esc(activeObj.failureMode)}</div>` : ""}
          </div>
        </div>
      `;
    }

    function renderStageReview(uc) {
      const rev = uc.review || {};
      return `
        <div class="callout">
          <strong>Technical review standard:</strong> ${esc(rev.standard || "Anchored to official 2026 vendor documentation, independent cross-provider review (maker != checker).")}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Dimension</th><th>Verdict</th><th>Finding & official-doc anchor</th><th>Action / gate</th></tr></thead>
            <tbody>
              ${(rev.findings || []).map((f) => {
                const sev = String(f.severity || "OPEN").toUpperCase();
                const badgeHtml = sev === "PASS"
                  ? `<span class="badge badge-accent">DOC PASS</span>`
                  : badge(sev === "OPEN" ? "OPEN" : "MODELED", f.severity);
                return `
                <tr>
                  <td><strong>${esc(f.area)}</strong></td>
                  <td>${badgeHtml}</td>
                  <td>${esc(f.note)} ${f.url ? `<a href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener noreferrer" class="mono">[docs]</a>` : ""}</td>
                  <td>${esc(f.action || "—")}</td>
                </tr>
              `;
              }).join("")}
            </tbody>
          </table>
        </div>
        ${rev.tradeoffs && rev.tradeoffs.length ? `
          <div class="grid-2" style="margin-top:14px;">
            ${rev.tradeoffs.map((t) => `
              <div class="card-wash">
                <h4>${esc(t.decision)}</h4>
                <p style="font-size:13px;margin-bottom:4px;"><strong>Chosen:</strong> ${esc(t.chosen)}</p>
                <p style="font-size:13px;margin-bottom:0;"><strong>Rejected alternative:</strong> ${esc(t.rejected)}</p>
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;
    }

    function renderStageRoadmap(uc) {
      const rm = uc.roadmap || {};
      const phases = rm.phases || [];
      return `
        <div class="roadmap-grid">
          ${phases.map((ph, idx) => `
            <div class="phase-card">
              <div class="phase-bar"><span style="width:${(idx + 1) * 33.3}%"></span></div>
              <span class="mono" style="font-size:11px;color:var(--accent-ink);">${esc(ph.window)}</span>
              <h4 style="margin-top:4px;">${esc(ph.title)}</h4>
              <p style="font-size:12.5px;margin-bottom:8px;"><strong>Owner:</strong> ${esc(ph.owner || "Core team")}</p>
              <ul class="clean-list" style="font-size:13px;">
                ${(ph.items || []).map((it) => `<li>${esc(it)}</li>`).join("")}
              </ul>
              ${ph.gate ? `<div class="mono" style="font-size:11px;margin-top:8px;padding-top:8px;border-top:1px solid var(--rule);">Exit gate: ${esc(ph.gate)}</div>` : ""}
            </div>
          `).join("")}
        </div>
        ${rm.bom && rm.bom.length ? `
          <h4>Bill of materials & vendor unit costs</h4>
          <div class="table-wrap" style="margin-top:8px;">
            <table>
              <thead><tr><th>Component</th><th>Unit cost</th><th>Tier / note</th><th>Provenance</th></tr></thead>
              <tbody>
                ${rm.bom.map((b) => `
                  <tr>
                    <td><strong>${esc(b.item)}</strong></td>
                    <td class="mono">${esc(b.cost)}</td>
                    <td>${esc(b.note)}</td>
                    <td>${badge(b.tag || "OPEN", b.tag || "OPEN")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : ""}
        ${rm.killCriterion ? `<div class="callout callout-danger" style="margin-top:14px;"><strong>Kill criterion:</strong> ${esc(rm.killCriterion)}</div>` : ""}
      `;
    }

    function renderStageSquad(uc) {
      const sq = uc.squad || {};
      const tiers = sq.tiers || {};
      const availTiers = Object.keys(tiers).sort((a, b) => Number(a) - Number(b));
      if (availTiers.length && !tiers[state.squadTier]) state.squadTier = availTiers[0];
      const activeTierObj = tiers[state.squadTier] || { label: `${state.squadTier} agents`, summary: "", agents: [] };

      return `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
          <div>
            <h4 style="margin-bottom:2px;">1–3 human core team + Codex agent & skills squad</h4>
            <p style="font-size:13px;color:var(--muted);margin:0;">Switch scale tier to inspect how specialist agents expand while human accountability stays fixed. Grounded in top official GitHub repos with bespoke Starlight extensions where no upstream exists.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="dl-agents-md">Download AGENTS.md</button>
            <button type="button" class="btn btn-sm" id="dl-skills-json">Download skills-pack.json</button>
          </div>
        </div>
        <div class="tier-bar" role="group" aria-label="Codex squad scale tier">
          ${availTiers.map((tk) => `
            <button type="button" class="tier-btn" data-tier="${esc(tk)}" aria-pressed="${state.squadTier === tk ? "true" : "false"}">
              ${esc(tiers[tk].label || `${tk} agents`)}
            </button>
          `).join("")}
        </div>
        <div class="human-box">
          <div class="mono" style="font-size:11px;color:var(--ink);margin-bottom:6px;">Accountable human core (${(sq.humans || []).length || "1-3"} roles — final approval, money, legal, customer trust)</div>
          <div class="grid-3">
            ${(sq.humans || []).map((h) => `
              <div>
                <strong style="font-size:13.5px;">${esc(h.role)}</strong>
                <div style="font-size:12.5px;color:var(--muted);">${esc(h.owns)}</div>
              </div>
            `).join("")}
          </div>
        </div>
        ${activeTierObj.summary ? `<p style="font-size:13.5px;margin-bottom:10px;"><strong>${esc(activeTierObj.label)}:</strong> ${esc(activeTierObj.summary)}</p>` : ""}
        <div class="squad-grid">
          ${(activeTierObj.agents || []).map((a) => `
            <div class="agent-card">
              <span class="agent-group">${esc(a.group || "Specialist")}</span>
              <div class="agent-name">${esc(a.name)}</div>
              <div class="agent-role">${esc(a.role)}</div>
              ${a.gate ? `<div style="font-size:11px;color:var(--ink-soft);"><strong>Gate:</strong> ${esc(a.gate)}</div>` : ""}
              <div class="agent-src">
                ${a.repoUrl
                  ? `<a href="${esc(safeUrl(a.repoUrl))}" target="_blank" rel="noopener noreferrer">${esc(a.repo || "Official repo")}</a>`
                  : `<span>${esc(a.repo || "Starlight bespoke")}</span>`}
                ${a.stars ? `<span>${esc(a.stars)} ★</span>` : `<span class="badge badge-open" style="padding:1px 5px;font-size:9.5px;">bespoke</span>`}
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }

    function renderWorkspace(restoreFocusSelector) {
      const ws = document.getElementById("uc-workspace");
      if (!ws) return;
      const uc = getSelectedUc();
      if (!uc) {
        ws.innerHTML = "";
        return;
      }

      let bodyHtml = "";
      if (state.activeStage === "discovery") bodyHtml = renderStageDiscovery(uc);
      else if (state.activeStage === "prd") bodyHtml = renderStagePrd(uc);
      else if (state.activeStage === "uiux") bodyHtml = renderStageUiUx(uc);
      else if (state.activeStage === "roi") bodyHtml = renderStageRoi(uc);
      else if (state.activeStage === "architecture") bodyHtml = renderStageArchitecture(uc);
      else if (state.activeStage === "review") bodyHtml = renderStageReview(uc);
      else if (state.activeStage === "roadmap") bodyHtml = renderStageRoadmap(uc);
      else if (state.activeStage === "squad") bodyHtml = renderStageSquad(uc);

      ws.innerHTML = `
        <div class="workspace-head">
          <div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
              <span class="uc-id">${esc(uc.id)}</span>
              ${uc.priority ? `<span class="badge badge-accent">${esc(uc.priority)}</span>` : ""}
              ${uc.status ? badge(uc.statusTag || "OPEN", uc.status) : ""}
            </div>
            <h3 style="font-size:1.35rem;margin-bottom:4px;">${esc(uc.title)}</h3>
            <p style="margin:0;max-width:72ch;font-size:14px;">${esc(uc.summary)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="copy-uc-summary">Copy brief</button>
            <button type="button" class="btn btn-sm" onclick="window.print()">Print PDF</button>
          </div>
        </div>
        <div class="tablist" role="tablist" aria-label="8-stage Applied AI Architect methodology">
          ${STAGES.map((st) => `
            <button type="button" role="tab" id="tab-${st.key}" aria-controls="panel-${st.key}" class="tab" data-stage="${st.key}" aria-selected="${state.activeStage === st.key ? "true" : "false"}" tabindex="${state.activeStage === st.key ? "0" : "-1"}">
              <span class="tab-num">${st.num}</span>${esc(st.label)}
            </button>
          `).join("")}
        </div>
        <div class="tabpanel" id="panel-${state.activeStage}" role="tabpanel" aria-labelledby="tab-${state.activeStage}">
          ${bodyHtml}
        </div>
      `;

      const tabs = Array.from(ws.querySelectorAll(".tab"));
      tabs.forEach((tab, idx) => {
        tab.addEventListener("click", () => {
          state.activeStage = tab.getAttribute("data-stage");
          renderWorkspace(`[data-stage="${state.activeStage}"]`);
        });
        tab.addEventListener("keydown", (e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            const next = tabs[(idx + 1) % tabs.length];
            state.activeStage = next.getAttribute("data-stage");
            renderWorkspace(`[data-stage="${state.activeStage}"]`);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
            state.activeStage = prev.getAttribute("data-stage");
            renderWorkspace(`[data-stage="${state.activeStage}"]`);
          }
        });
      });

      const copyBtn = document.getElementById("copy-uc-summary");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          copyText(`${data.title} — ${uc.id}: ${uc.title}\n${uc.summary}\nImpact: ${uc.headlineMetric || ""}`, copyBtn);
        });
      }

      if (state.activeStage === "uiux") {
        const mount = document.getElementById("custom-widget-mount");
        const fn = widgets[uc.id];
        if (mount && typeof fn === "function") fn(mount, uc, data);
      } else if (state.activeStage === "roi") {
        bindRoiCalculator(uc);
      } else if (state.activeStage === "architecture") {
        ws.querySelectorAll(".arch-layer-node").forEach((node) => {
          const activate = () => {
            const lid = node.getAttribute("data-layer");
            state.activeLayer = lid;
            renderWorkspace(`[data-layer="${lid}"]`);
          };
          node.addEventListener("click", activate);
          node.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
          });
        });
      } else if (state.activeStage === "squad") {
        ws.querySelectorAll(".tier-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const tk = btn.getAttribute("data-tier");
            state.squadTier = tk;
            renderWorkspace(`[data-tier="${tk}"]`);
          });
        });
        const dlMd = document.getElementById("dl-agents-md");
        const dlJson = document.getElementById("dl-skills-json");
        if (dlMd) {
          dlMd.addEventListener("click", () => {
            downloadFile(`${data.id}-${uc.id.toLowerCase()}-tier-${state.squadTier}-AGENTS.md`, buildAgentsMd(data, uc, state.squadTier), "text/markdown;charset=utf-8");
          });
        }
        if (dlJson) {
          dlJson.addEventListener("click", () => {
            downloadFile(`${data.id}-${uc.id.toLowerCase()}-tier-${state.squadTier}-skills-pack.json`, buildSkillsPackJson(data, uc, state.squadTier), "application/json;charset=utf-8");
          });
        }
      }

      if (restoreFocusSelector) {
        const targetEl = ws.querySelector(restoreFocusSelector);
        if (targetEl && typeof targetEl.focus === "function") targetEl.focus();
      }
    }

    // Bind filter chips
    document.querySelectorAll("[data-uc-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-uc-filter");
        document.querySelectorAll("[data-uc-filter]").forEach((b) => {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        const matching = filteredUseCases();
        if (matching.length && !matching.some((u) => u.id === state.selectedUcId)) {
          state.selectedUcId = matching[0].id;
          syncUrlUc(state.selectedUcId);
        }
        renderUseCaseGrid();
        renderWorkspace();
      });
    });

    window.addEventListener("popstate", () => {
      const fromUrl = readUcFromUrl();
      if (fromUrl && fromUrl !== state.selectedUcId) {
        state.selectedUcId = fromUrl;
        renderUseCaseGrid();
        renderWorkspace();
      }
    });

    // Expose helpers for custom widgets
    window.PORTAL_UTILS = { esc, safeUrl, badge, fmt, downloadFile, copyText };

    renderUseCaseGrid();
    renderWorkspace();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPortal);
  } else {
    initPortal();
  }
})();
