# FORGE hosted QA (PROD-7)
Preview only. Never deploy this wrapper to production. Dedicated Cloudflare Preview
prod-qa on forge-hub, no env bindings or secrets, no app backend/OAuth. The public
source resources are pinned by commit/tree/Git blob and immutable bytes. The worker
embeds the exact files and verifies Git SHA-1 integrity before serving them. HTML
title, header and Apple home-screen title, and manifest name/short_name identify
QA only. Runtime JS, service worker, CSS and icons are byte-exact. No app data
writes through preview; public GitHub reads remain available. No cookies; noindex;
short expiry. Do not enter credentials or sensitive data. This does not replace
production OAuth, physical iPhone QA, or an authorized real promotion.
 
Build with:
node production/hosted-preview/build-preview.mjs VERSION EXPIRY PINNED_CHECKOUT OUTPUT
(ensure source checkout is the exact version in forge-sources.json).
 
Run smoke:
python3 production/hosted-preview/smoke.py PREVIEW_ORIGIN VERSION
The smoke only permits the isolated preview hostname and tests read-only routes.
 
Rollback rehearsal means a new preview deployment with the same prior
artifact, not a production deployment rollback.
