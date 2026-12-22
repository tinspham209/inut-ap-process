# Design

## Context

`loadReconciliationSnapshot` currently retrieves all board cards through paginated `getBoardCards`, then calls `getCardPluginData` for each Paid card via an unbounded `Promise.all`. On the current 134-Paid-card board, that hits `SlidingWindowRateLimiter` (`80 req / 10s`), explaining the 13.255s / 19.863s read-only snapshot times. It repeats this for pre-write verification and potentially after an uncertain write. `parseCard` currently discards embedded pluginData. The read-only verifier (`scripts/verify-trello-read.ts`) falls back to `getListCards(paidListId, "closed")` when no archived Paid card appears in `boardCards`, and calls `verifyPaidFields` with a 5-worker async loop over `getCardPluginData`.

A read-only probe against the configured board with `pluginData=true` returned 156 board cards, including 134 Paid with embedded Amazing Fields pluginData, in about 564 ms for the page request. Five individual card pluginData results matched embedded data. This is a small sample, the board had no archived Paid cards, and latency is not an end-to-end benchmark.

## Goals / Non-Goals

**Goals:** Remove the per-Paid-card request fan-out in normal snapshot collection, retain full and safe source validation, and measure the effect.

**Non-Goals:** Reduce the entire reconciliation to one HTTP request, remove the pre-write re-read, alter report semantics or cache accounting data. Board config, target checks, pages and writes remain separate calls.

## Decisions

1. **Embed data directly in card-page reads.** Update `getBoardCards` and `getListCards` (both backed by `getCardPages`) to request `pluginData=true` and parse embedded `pluginData` on every card in each page using the existing `parsePluginData` helper. Keep `getCard` unchanged (result card reads do not need pluginData). Keep the existing pagination, cursor checks, retry, timeout and limiter; a board exceeding 1000 cards requires additional pages. A single HTTP request applies only to card data when the board fits in one page. Remove `getCardPluginData` from `ResultCardServiceClient` in `src/reconcile.ts`, while keeping it on `createTrelloClient` for the one-off parity check.
2. **Preserve missing versus empty for every card in the page.** Validate `pluginData` at the `getCardPages` layer for all returned cards (not only Paid cards): a missing, `null` or malformed embedded `pluginData` property is a source failure (`TrelloApiError` 502), not an empty array. A present empty array `[]` is valid source data and goes through existing Paid card validation. An empty result page remains valid only when pagination is complete. No silent fallback to stale or missing data; if Trello does not provide the expected shape, fail closed. This assumption must be verified against live active and permitted archived fixtures.
3. **Reuse one snapshot path and detect duplicate-ID conflicts.** Pair embedded `pluginData` with its exact card, including other plugins, then retain existing digest, labels, membership, target identity and resolved-config comparisons. Keep both initial and pre-write full reads and the existing ambiguous-write recovery. In `getCardPages`, when a duplicate card ID appears within or across pages, compare all parsed fields (with canonicalized label and `pluginData` ordering) and throw `TrelloApiError(502, ...)` if any parsed field differs instead of silently overwriting.
4. **Simplify the verifier; keep parity check one-off.** Reuse the updated `getBoardCards` and `getListCards(paidListId, "closed")` so fallback archived cards always carry embedded `pluginData`. Simplify `verifyPaidFields` to inspect embedded `card.pluginData` directly instead of taking an async `getPluginData` callback with a 5-worker loop. Run the parity comparison against individual `getCardPluginData` reads as a **one-off diagnostic check** during acceptance verification—do not add a permanent comparison flag or extra mode to `scripts/verify-trello-read.ts`. Compare by ID and normalized plugin records without printing raw values or secrets.
5. **Measure rather than promise timing.** Automated tests count requests for 0, a single page, full boundary (1000 cards) and multiple pages. Read-only benchmarks record page count, Paid coverage, failures and elapsed time against the previous 13.255/19.863-second snapshots. Real performance, response sizes, rate limits and host deadline are environment-dependent. Preserve existing limits and retries rather than increasing quota.
6. **Keep documentation changes scoped.** Update `README.md` only for pagination, fail-closed source behavior and verification commands; leave historical/presentation files in `docs/` untouched.

## Risks / Trade-offs

- [Trello omits or truncates embedded data, including on archived cards] → Validate response shape, test documented behavior and read-only parity on representative boards; stop safely if coverage is uncertain.
- [Larger pages and concurrent board edits can cause inconsistent reads] → Keep pagination checks and pre-write re-read; a Trello transaction is not guaranteed, so retain the documented residual race after the last check.
- [No live archived Paid fixture was observed] → Test synthetic archived pages; record live archive coverage as unverified unless an authorized test fixture is available.
- [A full board page may expose extra cards' data to the process] → Request only required metadata, do not log raw data or financial values, and avoid persisting payloads.

## Migration Plan

Implement and verify on synthetic fixtures, then compare optimized and individual read-only results on the test and configured board. Measure request counts and elapsed time and document any incomplete coverage or deadline risk. Roll back code if parity fails; no board-data migration is needed. Do not trigger production reconcile as part of read-only verification.
