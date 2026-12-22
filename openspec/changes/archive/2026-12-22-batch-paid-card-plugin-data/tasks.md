# Tasks

## 1. Trello card data collection

- [x] 1.1 Update `getBoardCards` and `getListCards` (via `getCardPages`) to request `pluginData=true` and validate embedded `pluginData` on every returned card while retaining existing fields, pagination, rate limit, timeout and retry; keep `getCard` unchanged; test empty (`[]`), missing, `null`, malformed, other-plugin and valid plugin records.
- [x] 1.2 In `getCardPages`, compare canonicalized parsed payloads when duplicate card IDs appear and fail closed (502) on any mismatch; test 0 cards, a short single page, exactly one full page (1000) requiring a terminal page, multiple pages, duplicate IDs (identical and conflicting), non-advancing cursors and active/archived Paid coverage.

## 2. Reconciliation snapshots

- [x] 2.1 Remove `getCardPluginData` from `ResultCardServiceClient` (keeping it on `createTrelloClient`) and use embedded `card.pluginData` in initial, pre-write and uncertain-write snapshots; test HTTP request counts (single-page and multi-page) and verify report parity (labels, category order, timestamps, 422 and archived Paid) against equivalent legacy fixtures.
- [x] 2.2 Preserve fingerprint comparisons for card data, labels, membership, archive state, names, resolved config and target; test each relevant concurrent change, including changed plugin data on a later page and unknown write outcomes.
- [x] 2.3 Test that missing, `null` or malformed embedded data fails before writing, that valid empty `[]` retains existing Paid validation, and that failures and logs contain no raw plugin data or secrets.

## 3. Read-only verification and documentation

- [x] 3.1 Simplify `verifyPaidFields` to read embedded `card.pluginData` directly (removing the async callback and 5-worker loop) and update `scripts/verify-trello-read.ts` to keep its `getListCards(paidListId, "closed")` fallback using embedded data; test valid, invalid, archived and missing-data reads and verify no financial values are emitted.
- [x] 3.2 Run a one-off read-only parity comparison (no permanent CLI flag) of all available Paid card identities and normalized embedded plugin records against bounded individual `getCardPluginData` reads on the test and configured board; record mismatch and unread counts, and state live archived coverage separately.
- [x] 3.3 Measure read-only snapshot request counts and elapsed time against the 13.255s / 19.863s baseline; record page count, Paid coverage and host deadline uncertainty without writing a report or promising a fixed latency.
- [x] 3.4 Update `README.md` with pagination, fail-closed source behavior and verification commands; leave historical files in `docs/` untouched.

## 4. Integration verification

- [x] 4.1 Run relevant client, reconciliation and verifier tests, the full test suite, typecheck and build; record outcomes and resolve regressions.
