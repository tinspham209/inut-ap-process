# Design

## Context

`loadReconciliationSnapshot` currently retrieves all board cards through paginated `getBoardCards`, then calls `getCardPluginData` for each Paid card. It repeats this for pre-write verification and potentially after an uncertain write. `parseCard` currently discards embedded pluginData. The read-only verifier has its own per-card inspection and an archived-list cross-check.

A read-only probe against the configured board with `pluginData=true` returned 156 board cards, including 134 Paid with embedded Amazing Fields pluginData, in about 564 ms for the page request. Five individual card pluginData results matched embedded data. This is a small sample, the board had no archived Paid cards, and latency is not an end-to-end benchmark.

## Goals / Non-Goals

**Goals:** Remove the per-Paid-card request fan-out in normal snapshot collection, retain full and safe source validation, and measure the effect.

**Non-Goals:** Reduce the entire reconciliation to one HTTP request, remove the pre-write re-read, alter report semantics or cache accounting data. Board config, target checks, pages and writes remain separate calls.

## Decisions

1. **Embed data in board-card pages.** Extend the Trello client with a typed board-card read requesting `pluginData=true` and parsing it per card with the existing plugin-data validation. Keep the existing board-card pagination, cursor checks, retry, timeout and limiter; a board that exceeds a page requires additional pages. A single HTTP request is expected only for card data when the board fits in one page. Avoid a new batch service or dependency.
2. **Preserve missing versus empty.** A missing, null or malformed embedded pluginData property is a source failure, not an empty array. A present empty array is valid source data and goes through existing card validation. An empty result page remains valid only when pagination is complete. No silent fallback to stale or missing data; if Trello does not provide the expected shape, fail closed and report the existing source failure. This assumption must be verified against live active and permitted archived fixtures.
3. **Reuse one snapshot path.** Pair embedded pluginData with its exact card, including other plugins, then retain existing digest, labels, membership, target identity and resolved-config comparisons. Keep both initial and pre-write full reads and the existing ambiguous-write recovery. Maintain current pagination and deduplication safeguards; if duplicate IDs return inconsistent payloads, fail instead of silently dropping a contradictory version.
4. **Keep the verifier read-only and complete.** Reuse the paginated embedded-card read for Paid inspection; preserve the separate archived-list completeness check where required and distinguish fixture absence from verified archive coverage. Use a separate bounded comparison against individual reads only as a diagnostic acceptance check, not during normal reconciliation. Compare by ID and normalized plugin records without printing raw values or secrets.
5. **Measure rather than promise timing.** Automated tests count requests for 0, a single page, full boundary and multiple pages. Read-only benchmarks record page count, Paid coverage, failures and elapsed time against the previous 13.255/19.863-second snapshots. Real performance, response sizes, rate limits and host deadline are environment-dependent. Preserve existing limits and retries rather than increasing quota.

## Risks / Trade-offs

- [Trello omits or truncates embedded data, including on archived cards] → Validate response shape, test documented behavior and read-only parity on representative boards; stop safely if coverage is uncertain.
- [Larger pages and concurrent board edits can cause inconsistent reads] → Keep pagination checks and pre-write re-read; a Trello transaction is not guaranteed, so retain the documented residual race after the last check.
- [No live archived Paid fixture was observed] → Test synthetic archived pages; record live archive coverage as unverified unless an authorized test fixture is available.
- [A full board page may expose extra cards' data to the process] → Request only required metadata, do not log raw data or financial values, and avoid persisting payloads.

## Migration Plan

Implement and verify on synthetic fixtures, then compare optimized and individual read-only results on the test and configured board. Measure request counts and elapsed time and document any incomplete coverage or deadline risk. Roll back code if parity fails; no board-data migration is needed. Do not trigger production reconcile as part of read-only verification.
