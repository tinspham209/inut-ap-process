# Proposal

## Why

Reconciliation fails before validating Paid cards when Amazing Fields stores board configuration behind `CFG-RK` instead of inline `CFG`. A read-only spike resolved the board's read key through the Power-Up's internal service and retrieved version 22 configuration, allowing the existing card validation to recognize all four required fields without paid plans.

## What Changes

- Resolve and validate both legacy inline board configuration and the observed read-key configuration, normalizing them into the same internal field model.
- Preserve the current Paid-card validation, fail-closed behavior, output contracts and Free-plan workflow; do not infer field IDs or auto-correct card data.
- Include resolved configuration and expense-option order in existing consistency checks, and report concise, sanitized failure categories.
- Cover the integration with focused synthetic tests and a bounded read-only verification of all Paid cards; compare sample values with Amazing Fields on a test board.
- Update documentation that assumes inline CFG and the relevant troubleshooting guidance.

## Capabilities

### New Capabilities

- `amazing-fields-configuration`: Read, validate and consistently use Amazing Fields board configuration across supported storage formats.

### Modified Capabilities

None; the project has no existing OpenSpec capability specs. Existing requirements in `docs/specs.md` remain applicable except the CFG-only storage assumption is expanded by this change.

## Impact

Affects the Amazing Fields parser and configuration loader, Trello reconciliation snapshot and configuration check, logging, read-only verification, tests and integration documentation. The read-key flow depends on an undocumented Amazing Fields service and must protect the read key. No Trello or Amazing Fields paid subscription is required by the observed spike, but continued availability is not guaranteed.
