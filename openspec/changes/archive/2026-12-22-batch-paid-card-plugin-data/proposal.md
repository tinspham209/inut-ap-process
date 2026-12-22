# Proposal

## Why

Reconciliation reads each Paid card's pluginData individually with an unbounded `Promise.all` for each snapshot, which hits the `SlidingWindowRateLimiter` (`80 req / 10s`) and makes the current 134-card board take approximately 33 seconds for two read-only snapshots (~140 requests per snapshot). A read-only probe showed Trello can return card pluginData alongside board cards, cutting a single-page snapshot down to ~6 requests (~8 in comment mode) while preserving the existing validation and re-read safeguards.

## What Changes

- Request `pluginData=true` directly in `getBoardCards` and `getListCards` (parsed and validated per card) for reconciliation snapshots and the read-only verifier, while preserving full pagination and active/archived Paid coverage.
- Remove `getCardPluginData` from `ResultCardServiceClient` in reconciliation while keeping it on `createTrelloClient` for a one-off read-only parity check; simplify `verifyPaidFields` to read embedded `card.pluginData` directly instead of running an async worker loop.
- Preserve validation, labels, output and notification behavior, and re-read the complete source before writing; reject missing, `null`, malformed or conflicting duplicate-ID embedded data rather than treating it as an empty result.
- Verify parity with individual card reads as a one-off read-only diagnostic and measure request counts and elapsed time on representative boards without asserting a fixed latency target.

## Capabilities

### New Capabilities

- `paid-card-snapshot`: Complete, consistent and efficient collection of Paid card metadata and Amazing Fields data for reconciliation.

### Modified Capabilities

None. Existing `amazing-fields-configuration` requirements continue unchanged.

## Impact

Affects Trello card pagination and parsing (`src/trello/client.ts`), reconciliation snapshots (`src/reconcile.ts`), read-only verifier (`src/trello/verify-paid.ts`, `scripts/verify-trello-read.ts`), tests and `README.md`. Board configuration, result target, verification and write still need their own requests; one card-list request applies only when all board cards fit in a page. No paid plan, new service or financial data writes are required.
