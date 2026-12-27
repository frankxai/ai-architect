# Publish the Amsterdam dossier

Codex · 27 December 2026 · v1 · Operator review pending

| Choose | When |
| --- | --- |
| ChatGPT Sites | The review team wants an owner-private link and saved versions. Use the Worker format to keep both discovery routes. |
| Cloudflare Workers | The operator owns the destination account and wants to deploy one self-contained module under a chosen Worker name. |
| Vercel Next.js | The dossier belongs inside an existing Next.js application with its own routes, layouts or server logic. Port the routes first. This bundle needs no framework. |

## ChatGPT Sites

After sign-off, open only this directory in a Sites-enabled session and give it one instruction.

> Publish this dossier as a new owner-private ChatGPT Site using the Worker ESM contract in package-manifest.json. Register once, persist the assigned ID, verify the checksums and run the packaging command below in the dedicated Site checkout. Save and deploy the verified archive. Check the four routes and return the private link and version.

For updates, select the existing Site and preserve its ID and audience. The template ID is deliberately invalid. Keep real hosting metadata in the Site checkout. Omit `static`. The Sites source helper takes this packaging step after registration and before archive creation.

```sh
node -e "const f=require('node:fs'),m=require('./package-manifest.json'),h=JSON.parse(f.readFileSync('.openai/hosting.json'));if(!h.project_id||h.project_id.startsWith('<')||'static' in h)throw Error('Check Worker identity');for(const [p,s] of Object.entries(m.sha256))if(require('node:crypto').createHash('sha256').update(f.readFileSync(p)).digest('hex')!==s)throw Error(p);for(const [a,b] of Object.entries(m.sites.copy)){f.mkdirSync(require('node:path').dirname(b),{recursive:true});f.copyFileSync(a,b)}"
```

This command packages locally. Sites handles registration, source sync and deployment through authenticated tools. Never upload the surrounding repository.

## Cloudflare Workers

For an approved public release, confirm the signed-in Wrangler account and reserve the name first. From this directory use [Wrangler deploy](https://developers.cloudflare.com/workers/wrangler/commands/workers/).

```sh
wrangler deploy worker.mjs --name applied-ai-architect-dossier-2027 --compatibility-date 2026-01-15
```

## Release checks

Open `/` and `/index.html`. Change industries, check the eight-minute break-even point and print all three plans. Verify `/llms.txt`, `/.well-known/agent-card.json`, an unknown path (404) and POST (405). Recheck the three external links before sharing. If any release check fails, restore the previous verified version and keep sharing on hold.

After editing the HTML, refresh the Worker’s final base64 payload and inline script/style CSP hashes, then renew the manifest checksums. Compare the served page byte for byte with the source. The packaging contract follows the Sites Worker ESM starter and the founder playbook’s static Worker layout.
