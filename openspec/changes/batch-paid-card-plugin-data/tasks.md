# Tasks

## 1. Trello card data collection

- [ ] 1.1 Extend the board-card page client to request and validate embedded pluginData while retaining existing fields, pagination, rate limit, timeout and retry; test empty, missing, malformed, other-plugin and valid plugin records.
- [ ] 1.2 Test 0 cards, a short single page, exactly one full page requiring a terminal page, multiple pages, duplicate IDs with conflicting content, non-advancing cursors and active/archived Paid coverage; verify incomplete pages fail closed.

## 2. Reconciliation snapshots

- [ ] 2.1 Use embedded per-card pluginData in initial, pre-write and uncertain-write snapshots without normal-path per-Paid-card requests; test HTTP request counts and report/422/archived behavior against equivalent legacy fixtures.
- [ ] 2.2 Preserve fingerprint comparisons for card data, labels, membership, archive state, names, resolved config and target; test each relevant concurrent change, including changed plugin data on a later page and unknown write outcomes.
- [ ] 2.3 Test that missing or malformed embedded data fails before writing, that valid empty data retains existing Paid validation, and that failures and logs contain no raw plugin data or secrets.

## 3. Read-only verification and documentation

- [ ] 3.1 Update the verifier to consume embedded data while preserving archived-list completeness checks; test complete, invalid, archived and incomplete reads and verify it emits no financial values.
- [ ] 3.2 Compare all available Paid card identities and normalized embedded plugin records against bounded individual reads on the test and configured board; record mismatch and unread counts, and state live archived coverage separately.
- [ ] 3.3 Measure read-only snapshot request counts and elapsed time against the existing baseline; record page count, Paid coverage and host deadline uncertainty without writing a report or promising a fixed latency.
- [ ] 3.4 Update affected README and operational docs with pagination, source failure behavior and verification commands; verify documented commands and preserve existing financial and source-consistency requirements.

## 4. Integration verification

- [ ] 4.1 Run relevant client, reconciliation and verifier tests, the full test suite, typecheck and build; record outcomes and resolve regressions.
- [ ] 4.2 Verify no normal-path per-Paid-card calls for a multi-page synthetic board and compare optimized versus legacy results for the same inputs, including labels, category order, timestamps, archived Paid and missing fields.
