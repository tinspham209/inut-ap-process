# paid-card-snapshot Specification

## Purpose

Collect a complete and consistent set of Paid card metadata and Amazing Fields data for reconciliation with bounded Trello requests.

## Requirements

### Requirement: Collect complete Paid card snapshots
The system SHALL collect every unique Paid card, including archived cards, with its required metadata, labels and plugin data across all board-card pages.

#### Scenario: Multiple pages
- **WHEN** Paid cards span multiple pages, including a full final page
- **THEN** the snapshot includes every unique Paid card and its associated data

#### Scenario: Archived Paid
- **WHEN** an archived card still belongs to Paid
- **THEN** it remains present in the snapshot and the existing archived-Paid handling applies

#### Scenario: Card outside Paid
- **WHEN** a card belongs to another list
- **THEN** it is not included as a Paid card

### Requirement: Retrieve card data efficiently
The system SHALL retrieve card plugin data together with each page of board-card metadata rather than issuing one plugin-data request per Paid card during normal snapshot capture.

#### Scenario: Cards fit in a non-full page
- **WHEN** the board card set fits in a page that is shorter than the requested page size
- **THEN** a snapshot obtains card metadata and plugin data through one board-card page request

#### Scenario: Cards exceed one page
- **WHEN** the board card set exceeds one page
- **THEN** the system obtains all required pages without issuing per-Paid-card plugin-data requests in the normal path

### Requirement: Reject incomplete source responses
The system SHALL fail closed if card metadata, labels or embedded plugin data on any card page cannot be reliably read, or if duplicate card IDs across or within pages carry conflicting parsed payloads, and SHALL preserve existing Paid validation for a complete empty plugin-data array.

#### Scenario: Embedded data unavailable
- **WHEN** a page omits embedded pluginData on any card, returns an invalid shape, returns conflicting payloads for a duplicate card ID, or pagination fails
- **THEN** reconciliation fails without issuing a result write or claiming success

#### Scenario: Valid empty plugin data
- **WHEN** a Paid card has a valid empty pluginData array
- **THEN** the existing card-data validation identifies it as invalid instead of treating the source as a successful payment

### Requirement: Detect source changes before writing
The system SHALL retain full initial and pre-write source comparisons including Paid membership, archive state, names, labels, card plugin data, resolved board configuration and result target.

#### Scenario: Embedded data changes
- **WHEN** a Paid card's plugin data changes between snapshots
- **THEN** reconciliation reports a conflict and does not write a result

#### Scenario: Membership or label changes
- **WHEN** Paid membership, archive state or labels change between snapshots
- **THEN** reconciliation reports a conflict and does not write a result

#### Scenario: Outcome of write is unknown
- **WHEN** a result write may have committed and a verification snapshot cannot be read
- **THEN** the system does not claim success or assert that the write did not happen

### Requirement: Preserve report and privacy behavior
The system SHALL retain existing reconciliation results, validation responses, Telegram behavior and confidentiality when snapshot inputs are equivalent.

#### Scenario: Equivalent source data
- **WHEN** embedded and individual card reads return equivalent source data
- **THEN** reconciliation produces the same report and error behavior for the same request and time

#### Scenario: Source failure
- **WHEN** an embedded source request or response fails
- **THEN** logs and responses omit raw plugin data, credentials, read keys and financial field values

### Requirement: Read-only parity and performance verification
The system SHALL support read-only verification of the full Paid set and report incomplete reads without claiming full coverage.

#### Scenario: Read-only comparison
- **WHEN** the optimized and individual reads are compared on an authorized board
- **THEN** verification reports coverage and mismatches without exposing field values or writing board data
