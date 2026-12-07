#!/usr/bin/env node
// Deterministic, read-only Repo-Intelligence Card Generator.
// Inspects a repository without following symlinks and without reading .env* or secret files.
//
// Usage:
//   node scripts/generate-repo-brief.mjs --repo <path> --format json|markdown [--out <path>]

import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA_ID = 'starlight.repo-intelligence-card.v1';

const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'build', '.turbo']);
const SECRET_FILE_PATTERNS = [
  /^\.env($|\.)/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /^id_(rsa|ed25519|ecdsa)/i,
  /credentials\.json$/i,
];
const DEPLOY_CONFIG_RE = /^(wrangler\.(jsonc|json|toml)|vercel\.json|railway\.(json|toml)|Dockerfile)$/i;
const PROTECTED_PATH_CANDIDATES = [
  '.github/workflows',
  'package.json',
  'package-lock.json',
  '.claude-plugin',
  'schemas',
];
const PROTECTED_SEGMENT_RE = /^(auth|billing|checkout|pricing|dns|legal|security|secrets?)$/i;
const TEST_SCRIPT_RE = /^(test|.*:test|test:.*|validate|parity|evals|kit:verify|guide:check)$/i;

function isSecretFilename(name) {
  return SECRET_FILE_PATTERNS.some((re) => re.test(name));
}

function safeLstat(targetPath) {
  try {
    return lstatSync(targetPath);
  } catch {
    return null;
  }
}

function readRegularJsonIfSafe(filePath) {
  const st = safeLstat(filePath);
  if (!st || st.isSymbolicLink() || !st.isFile()) return null;
  if (isSecretFilename(path.basename(filePath))) return null;
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * lstat on the final component is not enough: `.github` can itself be a symlink to a directory
 * outside the checkout, and the bounded scanner would still inventory files through it while
 * reporting symlinks_followed: false. Every component below the root is checked.
 */
function hasSymlinkedAncestor(rootDir, targetPath) {
  const rel = path.relative(rootDir, targetPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return true;
  let current = rootDir;
  for (const part of rel.split(path.sep)) {
    current = path.join(current, part);
    const st = safeLstat(current);
    if (!st || st.isSymbolicLink()) return true;
  }
  return false;
}

function listTopLevelEntries(dirPath, stats, rootDir) {
  if (rootDir && hasSymlinkedAncestor(rootDir, dirPath)) {
    stats.skippedSymlinks += 1;
    return [];
  }
  const st = safeLstat(dirPath);
  if (!st || st.isSymbolicLink() || !st.isDirectory()) return [];
  const entries = readdirSync(dirPath, { withFileTypes: true });
  const names = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      stats.skippedSymlinks += 1;
      continue;
    }
    if (isSecretFilename(entry.name)) {
      stats.skippedSecretFiles += 1;
      continue;
    }
    names.push(entry.name);
  }
  return names.sort((a, b) => a.localeCompare(b));
}

function scanBoundedRepoFiles(rootDir, maxDepth = 3) {
  const stats = { skippedSymlinks: 0, skippedSecretFiles: 0 };
  const deploymentConfigs = [];
  const protectedHits = new Set();

  function walk(currentDir, depth) {
    if (depth > maxDepth) return;
    const entries = readdirSync(currentDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        stats.skippedSymlinks += 1;
        continue;
      }
      if (isSecretFilename(entry.name)) {
        stats.skippedSecretFiles += 1;
        continue;
      }

      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');

      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        if (PROTECTED_SEGMENT_RE.test(entry.name)) {
          protectedHits.add(`${relPath}/`);
        }
        walk(fullPath, depth + 1);
      } else if (entry.isFile()) {
        if (DEPLOY_CONFIG_RE.test(entry.name)) {
          deploymentConfigs.push(relPath);
        }
        if (PROTECTED_SEGMENT_RE.test(entry.name.replace(/\.[^.]+$/, ''))) {
          protectedHits.add(relPath);
        }
      }
    }
  }

  walk(rootDir, 0);

  for (const candidate of PROTECTED_PATH_CANDIDATES) {
    const candidatePath = path.join(rootDir, candidate);
    const st = safeLstat(candidatePath);
    if (st && !st.isSymbolicLink()) {
      protectedHits.add(st.isDirectory() ? `${candidate}/` : candidate);
    }
  }

  return {
    deploymentConfigs: deploymentConfigs.sort((a, b) => a.localeCompare(b)),
    protectedPaths: [...protectedHits].sort((a, b) => a.localeCompare(b)),
    stats,
  };
}

export function generateRepoBrief(repoPath = '.') {
  const resolvedRoot = path.resolve(repoPath);
  const rootStat = safeLstat(resolvedRoot);
  if (!rootStat) {
    throw new Error(`Repository path does not exist: ${resolvedRoot}`);
  }
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Refusing to follow symlinked repository root: ${resolvedRoot}`);
  }
  if (!rootStat.isDirectory()) {
    throw new Error(`Repository path is not a directory: ${resolvedRoot}`);
  }

  const scan = scanBoundedRepoFiles(resolvedRoot, 4);

  const pkg = readRegularJsonIfSafe(path.join(resolvedRoot, 'package.json'));
  const rawScripts = pkg && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  const sortedScripts = {};
  for (const key of Object.keys(rawScripts).sort((a, b) => a.localeCompare(b))) {
    if (typeof rawScripts[key] === 'string') {
      sortedScripts[key] = rawScripts[key];
    }
  }

  const testCommands = Object.keys(sortedScripts)
    .filter((key) => TEST_SCRIPT_RE.test(key))
    .map((script) => ({ script, command: sortedScripts[script] }));

  const dependencies = pkg && pkg.dependencies && typeof pkg.dependencies === 'object'
    ? Object.keys(pkg.dependencies).sort((a, b) => a.localeCompare(b))
    : [];
  const devDependencies = pkg && pkg.devDependencies && typeof pkg.devDependencies === 'object'
    ? Object.keys(pkg.devDependencies).sort((a, b) => a.localeCompare(b))
    : [];

  const agentsStat = safeLstat(path.join(resolvedRoot, 'AGENTS.md'));
  const claudeStat = safeLstat(path.join(resolvedRoot, 'CLAUDE.md'));
  const pluginStat = safeLstat(path.join(resolvedRoot, '.claude-plugin', 'plugin.json'));

  const workflowsDir = path.join(resolvedRoot, '.github', 'workflows');
  const workflows = listTopLevelEntries(workflowsDir, scan.stats, resolvedRoot)
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .map((f) => `.github/workflows/${f}`);

  const skills = listTopLevelEntries(path.join(resolvedRoot, 'skills'), scan.stats, resolvedRoot);
  const templates = listTopLevelEntries(path.join(resolvedRoot, 'templates'), scan.stats, resolvedRoot);

  const baseCard = {
    schema: SCHEMA_ID,
    repo_name: typeof pkg?.name === 'string' && pkg.name.trim() ? pkg.name.trim() : path.basename(resolvedRoot),
    package: {
      present: Boolean(pkg),
      name: typeof pkg?.name === 'string' ? pkg.name : null,
      version: typeof pkg?.version === 'string' ? pkg.version : null,
      type: typeof pkg?.type === 'string' ? pkg.type : null,
      scripts: sortedScripts,
      dependencies,
      dev_dependencies: devDependencies,
      test_commands: testCommands,
    },
    agent_instructions: {
      agents_md: Boolean(agentsStat && !agentsStat.isSymbolicLink() && agentsStat.isFile()),
      claude_md: Boolean(claudeStat && !claudeStat.isSymbolicLink() && claudeStat.isFile()),
      claude_plugin: Boolean(pluginStat && !pluginStat.isSymbolicLink() && pluginStat.isFile()),
    },
    workflows,
    deployment_configs: scan.deploymentConfigs,
    surfaces: {
      skills,
      templates,
    },
    protected_paths: scan.protectedPaths,
    security_invariants: {
      symlinks_followed: false,
      env_files_read: false,
      read_only: true,
      skipped_symlinks: scan.stats.skippedSymlinks,
      skipped_secret_files: scan.stats.skippedSecretFiles,
    },
  };

  const cardSha256 = createHash('sha256').update(JSON.stringify(baseCard), 'utf8').digest('hex');
  return {
    ...baseCard,
    card_sha256: cardSha256,
  };
}

export function formatRepoBriefMarkdown(card) {
  const lines = [];
  lines.push(`# Repo Intelligence Card — ${card.repo_name}`);
  lines.push('');
  lines.push(`- **Schema:** \`${card.schema}\``);
  lines.push(`- **Digest:** \`${card.card_sha256}\``);
  lines.push(`- **Package:** ${card.package.present ? `\`${card.package.name ?? 'unnamed'}\` v${card.package.version ?? '0.0.0'} (${card.package.type ?? 'commonjs'})` : 'none'}`);
  lines.push(
    `- **Agent Contracts:** AGENTS.md=${card.agent_instructions.agents_md ? 'yes' : 'no'}, CLAUDE.md=${card.agent_instructions.claude_md ? 'yes' : 'no'}, .claude-plugin=${card.agent_instructions.claude_plugin ? 'yes' : 'no'}`,
  );
  lines.push(
    `- **Safety Invariants:** read_only=${card.security_invariants.read_only}, symlinks_followed=${card.security_invariants.symlinks_followed}, env_files_read=${card.security_invariants.env_files_read}`,
  );
  lines.push('');

  lines.push('## Test & Verification Commands');
  if (card.package.test_commands.length === 0) {
    lines.push('- None detected in `package.json`.');
  } else {
    for (const tc of card.package.test_commands) {
      lines.push(`- \`npm run ${tc.script}\` → \`${tc.command}\``);
    }
  }
  lines.push('');

  lines.push('## Dependencies');
  lines.push(`- **Runtime (${card.package.dependencies.length}):** ${card.package.dependencies.length ? card.package.dependencies.map((d) => `\`${d}\``).join(', ') : 'none'}`);
  lines.push(`- **Dev (${card.package.dev_dependencies.length}):** ${card.package.dev_dependencies.length ? card.package.dev_dependencies.map((d) => `\`${d}\``).join(', ') : 'none'}`);
  lines.push('');

  lines.push('## CI Workflows & Deploy Configs');
  lines.push(`- **Workflows (${card.workflows.length}):** ${card.workflows.length ? card.workflows.map((w) => `\`${w}\``).join(', ') : 'none'}`);
  lines.push(`- **Deploy Configs (${card.deployment_configs.length}):** ${card.deployment_configs.length ? card.deployment_configs.map((c) => `\`${c}\``).join(', ') : 'none'}`);
  lines.push('');

  lines.push('## Top-Level Surfaces');
  lines.push(`- **skills/ (${card.surfaces.skills.length}):** ${card.surfaces.skills.length ? card.surfaces.skills.map((s) => `\`${s}\``).join(', ') : 'none'}`);
  lines.push(`- **templates/ (${card.surfaces.templates.length}):** ${card.surfaces.templates.length ? card.surfaces.templates.map((t) => `\`${t}\``).join(', ') : 'none'}`);
  lines.push('');

  lines.push('## Protected Paths (Human-Gated)');
  if (card.protected_paths.length === 0) {
    lines.push('- None detected.');
  } else {
    for (const p of card.protected_paths) {
      lines.push(`- \`${p}\``);
    }
  }
  lines.push('');

  return lines.join('\n');
}

function parseArgs(argv) {
  const opts = { repo: '.', format: 'markdown', out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--repo' && i + 1 < argv.length) {
      opts.repo = argv[++i];
    } else if (arg === '--format' && i + 1 < argv.length) {
      opts.format = argv[++i];
    } else if (arg === '--out' && i + 1 < argv.length) {
      opts.out = argv[++i];
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  if (!opts.help && opts.format !== 'json' && opts.format !== 'markdown') {
    throw new Error(`Invalid --format "${opts.format}". Expected "json" or "markdown".`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node scripts/generate-repo-brief.mjs --repo <path> --format json|markdown [--out <path>]');
    process.exit(0);
  }
  const card = generateRepoBrief(opts.repo);
  const output = opts.format === 'json' ? JSON.stringify(card, null, 2) + '\n' : formatRepoBriefMarkdown(card);
  if (opts.out) {
    const outPath = path.resolve(opts.out);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, output, 'utf8');
  } else {
    process.stdout.write(output);
  }
}

const thisFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(thisFile)) {
  try {
    main();
  } catch (err) {
    console.error(`generate-repo-brief: ${err.message}`);
    process.exit(1);
  }
}
