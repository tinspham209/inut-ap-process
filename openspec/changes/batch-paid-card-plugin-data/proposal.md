# Proposal

## Why

Reconciliation reads each Paid card's pluginData individually for each snapshot, making the current 134-card board take approximately 33 seconds for two read-only snapshots. A read-only probe showed Trello can return card pluginData alongside board cards, reducing per-card requests while preserving the existing validation and re-read safeguards.

## What Changes

- Read board cards and their pluginData together per page for reconciliation snapshots and the read-only verifier, while preserving full pagination and active/archived Paid coverage.
- Preserve validation, labels, output and notification behavior, and re-read the complete source before writing; reject missing or malformed embedded data rather than treating it as an empty result.
- Verify parity with individual card reads and measure request counts and elapsed time on representative boards without asserting a fixed latency target.

## Capabilities

### New Capabilities

- `paid-card-snapshot`: Complete, consistent and efficient collection of Paid card metadata and Amazing Fields data for reconciliation.

### Modified Capabilities

None. Existing `amazing-fields-configuration` requirements continue unchanged.

## Impact

Affects Trello card pagination and parsing, reconciliation snapshots, read-only verifier, tests and relevant operational documentation. Board configuration, result target, verification and write still need their own requests; one card-list request applies only when all board cards fit in a page. No paid plan, new service or financial data writes are required.
