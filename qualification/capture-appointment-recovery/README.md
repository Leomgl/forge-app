# CAPTURE CENTER → LINK → CORTEX — recovery qualification

**Candidate only, never production.** FORGE #141 / #142, LINK #32, CENTER #1,
CORTEX #16. Exact upstream candidate commits, source paths and SHA-256 are in
`candidates.lock.json`; local file Git blob hashes were checked against those
commits. The preceding reservation suite and pins remain unchanged.

Run with Node 24 (or compatible Node 22 with node:sqlite), with the three
candidate checkouts:

```sh
LINK_CANDIDATE_DIR=/path/to/link \
CENTER_CANDIDATE_DIR=/path/to/center \
CORTEX_CANDIDATE_DIR=/path/to/cortex \
node --test qualification/capture-appointment-recovery/flow.test.mjs
```

As of 2026-12-03: 17/17 pass (13 reservation regression scenarios and four
cross-app recovery scenarios). Includes original enrollment revocation,
positive native evidence, explicit CORTEX confirmation, independent LINK owner
approval, absent evidence, lost response/idempotent retry, revoked second
enrollment and cancel-without-transfer. The three draft PR workflows passed:
LINK 191 tests, CENTER 26 tests, CORTEX 223 tests and 13/13 real browser
IndexedDB scenarios.

Actual CENTER/CORTEX adapters and SDKs, actual LINK routes and migration SQL
run with real in-memory SQLite. Auth and the native receipt/record reader are
contract fixtures, not a live LINK enrollment or an installed PWA. The
separate CORTEX CI exercises actual browser IndexedDB, not iPhone Safari.
No network to production, actual credentials, migrations, data, notifications,
interface mounting or deployment.

## Scope of recovery

A new enrollment may ask to acknowledge an **already committed** appointment
only after explicit revocation of the original claimant and positive evidence
at the exact deterministic record ID. The original reservation never transfers.
A separate authenticated LINK owner decision finalizes the original receipt;
payload is erased, CENTER receives only an opaque terminal state. This is not
a way to create records, reset claims or infer absence. Without durable evidence,
the draft remains blocked.

LINK cannot inspect an iPhone's IndexedDB; the proof type is a declaration from
authenticated CORTEX backed by the local read-only evidence adapter, not
cryptographic attestation of storage or fresh biometric confirmation. No
automatic expiry/transfer. Approval UI must support an informed owner decision.
A real loss of all copies, expired-only identity and actual sync/backup restore
are not solved by this protocol.

## Before opening any actual pilot

Qualification of real D1 binding and migration, real native CORTEX database
schema/transaction integration, receipt retention, storage eviction, backup
and cross-device sync, enrollment lifecycle/revocation on installed iPhone PWA,
owner approval user journey and actual Safari installed PWA remains mandatory.
No production flag or migration has been enabled. Studio owns the visual design.

## Phase 4 final repetition — 03/12/2026

The 17/17 scenarios were replayed against the pinned cumulative LINK #35
(`6249ae5e...`), CENTER #1 and latest CORTEX #16 (`82cbecd8...`) source
blobs. The exact native transaction source hash is updated; this suite
still injects its native store and authentication, not an installed PWA.
The separate CORTEX Chromium CI passed 13 + 12 + 3 = 28 browser scenarios
including the actual previous v2 reader and safe v3 rollback reader.
The LINK CI passed 13 workerd/D1 cases including the actual-schema
structural rehearsal. No live data or migration. The cross-app recovery
protocol remains fail closed without positive evidence; all app mounts,
owner approvals and actual iPhone/Cloudflare qualification await STUDIO.
FORGE #142 is temporarily based on #144 to qualify the existing CI guard;
retarget to main after the approved #144 merge.
