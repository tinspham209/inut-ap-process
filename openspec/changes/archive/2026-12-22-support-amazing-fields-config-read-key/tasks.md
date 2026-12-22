# Tasks

## 1. Configuration resolution

- [x] 1.1 Add a small read-only `CFG-RK` resolver with injectable transport, fixed HTTPS destination, canonical board/key validation, timeout and bounded transient retries; test both-formats precedence, wrong board, refusal, timeout, malformed response and no stale CFG fallback.
- [x] 1.2 Normalize validated remote version 22 field maps and legacy inline version 19 into the existing model without forging versions; use synthetic fixtures to verify required fields, unique IDs, types, option values and ordering, wrong-board and unsupported versions.
- [x] 1.3 Prevent read keys, pluginData, request bodies, financial values and upstream exception details from reaching logs or responses; verify secret redaction under success and failures.

## 2. Reconciliation consistency and diagnostics

- [x] 2.1 Wire the resolver into reconciliation and runtime configuration checks, preserving the public 502 and 422 contracts; verify legacy and read-key HTTP integration scenarios and notification behavior.
- [x] 2.2 Include canonical resolved field definitions and expense-option ordering in existing snapshot comparisons; test option reorder with unchanged Trello markers, failed pre-write re-read, normal success, and unknown write outcome when post-write verification cannot resolve configuration.
- [x] 2.3 Add only useful safe configuration error categories to existing diagnostics and verify logs contain no secrets or raw values; update the relevant troubleshooting guidance and check response contracts against tests.

## 3. Read-only verification and documentation

- [x] 3.1 Extend the read-only verifier to inspect all active and archived Paid cards using the existing Trello client and limiter; test complete scans, invalid cards, bounded retry and incomplete reads without financial values in output.
- [x] 3.2 Update only CFG-only assumptions and affected troubleshooting in the repository documentation; review consistency with existing financial rules and the undocumented service dependency.
- [x] 3.3 Run bounded read-only checks against the legacy test board and configured board when available; report aggregate successes, failures, archived counts, incompleteness and current status of the seven previously reported cards without editing them.
- [x] 3.4 Compare representative date/time, amount, payment method and category with Amazing Fields on suitable test-board fixtures; record whether each matches, without exposing financial values or editing source cards.
- [x] 3.5 Measure full read-only scan and snapshot-path duration and compare with the actual configured host deadline when known; record uncertainty or any deadline risk without introducing a cache or distributed infrastructure.

## 4. Integration verification

- [x] 4.1 Run typecheck, relevant unit/integration tests and the full project test suite; record commands and outcomes and fix regressions before completion.
- [x] 4.2 When suitable authorized test-board fixtures exist, exercise success, 422 and conflict behavior and verify complete Paid coverage, correct field mapping and no unintended writes or notifications; otherwise record the limitation. Do not treat read-only production checks as end-to-end write evidence.
