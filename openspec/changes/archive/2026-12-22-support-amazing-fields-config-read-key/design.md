# Design

## Context

The parser in `src/trello/amazing-fields.ts` requires a single plugin record containing LZString UTF-16 `CFG`, version 19, and maps four fields and option IDs. `reconcile.ts` fingerprints raw pluginData before and after reading; `config-check.ts` and the read-only verifier share the parser. Card `FD` remains separately encoded.

On the configured board the spike observed `CFG-RK` and `CFG-HASH`, resolved the read key through the current Power-Up client service and received version 22 with four field definitions. Adapting those definitions in memory allowed all seven previously reported cards to validate. A separate scan read 113 of 134 cards successfully; 21 requests failed for an unclassified reason. It did not establish full-board validity or explain the old 422. Board pluginData was last updated after that 422. No live write was performed.

## Goals / Non-Goals

**Goals:** Preserve both storage formats and the existing financial-validation and snapshot invariants; detect external configuration drift even if the Trello marker stays fixed; make failures diagnosable without disclosing data.

**Non-Goals:** Migrate or edit board data, guess missing accounting dates, adopt a paid API, automatically run production reconciliation, or promise stability of the vendor's internal interface.

## Decisions

1. **Resolve before normalization.** Add a small read-only resolver with injectable transport, shared by reconcile, config-check and the verifier, rather than a general provider framework. It identifies `CFG-RK` before `CFG` when both exist, validates the canonical board/read-key shape, calls the observed `boardConfig.read` service on a fixed HTTPS origin, and validates version 22 and the returned field map. The legacy v19 parser stays supported. Normalize both representations into the existing typed model using common field/option checks; never relabel v22 as v19 in production. Reject ambiguous or unsupported formats. Alternative: reuse an old cached CFG; rejected because it may silently calculate with stale field mappings.
2. **Treat the read key as a credential.** Send it only to the fixed vendor origin in a request body, avoid logging URLs, request bodies, response bodies, raw pluginData and exception messages; whitelist safe diagnostic categories. Use bounded timeouts and retries only for transient read failures, with concurrency and rate limits compatible with existing Trello handling. Do not treat refusal or malformed schema as transient success.
3. **Bind the snapshot to resolved inputs.** Fingerprint canonical validated field definitions, IDs, types, options and other normalized inputs used by calculation, plus existing raw source and Paid snapshots; do not log fingerprints containing secrets. Preserve expense-option order in normalization and fingerprinting because it determines report order. Resolve and compare at every existing snapshot verification boundary. A changed or unresolvable source before writing prevents issuing the write. If verification fails after a write with unknown outcome, report the outcome as unknown rather than claiming that no write occurred; retain existing post-write conflict behavior and acknowledge Trello lacks transactions. A marker alone is insufficient because remote data could change without it.
4. **Keep external contracts stable.** Preserve 502 `INVALID_AMAZING_FIELDS_CONFIGURATION`, 422 Paid issue/Telegram behavior and current result update semantics; add only useful safe operational error categories internally. Do not conflate upstream config errors with card validation. Extend the read-only verifier to cover all active and archived Paid cards, reusing the existing Trello client, limiter and retry behavior with explicit incomplete reads; do not emit financial values. The spike did not classify the 21 read failures, so do not presume they were rate limits or build a second limiter.
5. **Treat observed vendor schema as versioned and untrusted.** Use strict validation, synthetic sanitized fixtures, injectable transport and tests for remote v22, legacy v19, mismatches and failure. Endpoint, response and revision semantics are undocumented and can change; do not rely solely on the revision marker for consistency. Current published vendor documentation describing Trello-only storage differs from the observed client service path, so do not assume where vendor persists the underlying data.

## Risks / Trade-offs

- [Undocumented vendor interface changes or stops working] → Fail closed, preserve legacy path, expose sanitized reason, document operational dependency and rollback.
- [Read key exposure via logs, telemetry or thrown network errors] → Fixed destination, body-only transport and explicit redaction tests; never persist real keys in fixtures.
- [Data changes during multi-request snapshots] → Re-read resolved data and Paid source before write, reject drift; no claim of atomicity or elimination of all races.
- [Rate limits, latency or outages] → Bounded retries, timeout and concurrency; incomplete reads stay failures, never silently skip cards.
- [Old seven-card discrepancy] → Treat spike as current read evidence only; independently check current full board and original runtime if available, without editing dates based on inference.
- [Additional remote reads and existing full-card snapshots increase duration] → Measure the full read-only scan and snapshot path against the actual host deadline; report any unverified deadline without introducing caches or distributed infrastructure for this change.

## Migration Plan

Implement behind the existing configuration interface with no data migration. Run unit/integration tests and read-only checks against a legacy test board and the configured board; report counts and incomplete reads. Compare representative date/time, amount, payment method and category against Amazing Fields on suitable test fixtures. Exercise writes on an isolated test board only when suitable fixtures are available; otherwise report that limitation. Deploy only after review and existing release practices; rollback to previous version preserves legacy CFG but board using CFG-RK will again fail closed.
