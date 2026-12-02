# CAPTURE CENTER → LINK → CORTEX — integrated qualification

**Candidate only, never production.** References FORGE #141 and the three
draft PRs: LINK #32, CENTER #1, CORTEX #16. Exact source paths/commits and
SHA-256 are in `candidates.lock.json`. This harness does not duplicate
modules, call the network, mount interfaces, apply migrations to an actual
database, use credentials or send notifications.

Run with Node 24 (or compatible Node 22 with node:sqlite), using local
checkouts of the precise candidate commits in the lock:

```sh
LINK_CANDIDATE_DIR=/path/to/link \
CENTER_CANDIDATE_DIR=/path/to/center \
CORTEX_CANDIDATE_DIR=/path/to/cortex \
node --test qualification/capture-appointment-reservation/flow.test.mjs
```

The test drives the **actual source and owner adapters, both actual SDKs,
actual HTTP route and migration SQL**. LINK D1 is simulated with real
in-memory SQLite; auth and CORTEX local persistence are contract fixtures
(not installed PWA storage). Separately, LINK CI tests the authentic signed
credential verifier with two enrolled synthetic CORTEX identities; CORTEX
CI exercises the real browser IndexedDB transaction. Neither proves
Cloudflare D1 or iPhone Safari production behavior.

Baseline `../capture-appointment` pinned to the original drafts: 8 pass,
2 known reproductions (TODO), not a green multi-device gate. Revised
reservation protocol: 13/13 pass including both reproduced races and
loss-before/after-reservation, separate enrolled device, revoked source grant,
lost native commit/ACK and source receipt replay.

## Remaining critical gate
After reserving, the current enrolled CORTEX identity owns the claim, even
if it loses access. There is deliberately **no automatic claim expiry or
transfer**: the remote server cannot infer whether local native commit already
occurred. Qualify explicit recovery/dispute and identity lifecycle, native
CORTEX receipt integration, source migration, storage eviction, cross-device
record sync, iPhone and real D1 before opening the pilot. Preserve existing
production bindings, notifications and grants; Studio controls visual entry
points. Do not equate this fixture with production approval.
