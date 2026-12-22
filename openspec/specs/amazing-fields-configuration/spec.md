# amazing-fields-configuration Specification

## Purpose

Enable reconciliation to safely read and validate Amazing Fields board configuration across the supported storage formats used by the configured board.

## Requirements

### Requirement: Supported board configuration formats
The system SHALL resolve legacy inline CFG and read-key-backed CFG-RK board configuration into a validated field model for the configured board.

#### Scenario: Legacy configuration
- **WHEN** the board has a valid supported inline CFG and no CFG-RK
- **THEN** the system resolves its four required fields and options as before

#### Scenario: Read-key configuration
- **WHEN** a valid CFG-RK for the configured board resolves to supported version 22 configuration
- **THEN** the system resolves the four required fields and options and uses them to validate Paid cards

#### Scenario: Both formats present
- **WHEN** the board has both CFG-RK and inline CFG
- **THEN** the system uses CFG-RK as the authoritative source and does not silently fall back to inline data on a read-key failure

### Requirement: Fail closed on untrusted configuration
The system SHALL reject unsupported, inaccessible, malformed, wrong-board, ambiguous or invalid configuration before writing a reconciliation result.

#### Scenario: Invalid field definition
- **WHEN** a required field is missing, duplicated, has an incompatible type or has invalid required options
- **THEN** reconciliation fails without writing a report or claiming success

#### Scenario: Read-key access fails
- **WHEN** the read key is malformed, mismatches the configured board, is refused, times out or the service returns an unsupported response
- **THEN** reconciliation fails with a sanitized configuration failure and does not use stale or guessed field definitions

### Requirement: Reconciliation uses a consistent configuration
The system SHALL detect changes to the resolved configuration used for calculation when checking the reconciliation snapshot before writing.

#### Scenario: Configuration changes without a marker change
- **WHEN** resolved field definitions or options change between the initial read and pre-write verification while Trello pluginData is unchanged
- **THEN** reconciliation reports a conflict and does not write a result

#### Scenario: Expense option order changes
- **WHEN** the configured expense-option order changes between the initial read and pre-write verification
- **THEN** reconciliation reports a conflict and does not write a result

#### Scenario: Configuration cannot be re-read before writing
- **WHEN** configuration cannot be resolved during pre-write verification
- **THEN** reconciliation does not issue the result write

#### Scenario: Configuration cannot be re-read after an uncertain write
- **WHEN** a result write has an unknown outcome and configuration cannot be re-read for verification
- **THEN** reconciliation SHALL NOT claim success or claim that no write occurred

### Requirement: Sensitive configuration data remains private
The system SHALL keep the read key, request URLs containing it, raw configuration, credentials and Paid field values out of logs and error responses.

#### Scenario: Upstream failure
- **WHEN** the configuration service returns an error containing request details
- **THEN** diagnostics provide a safe failure category without exposing the read key or upstream payload

### Requirement: Paid validation and external contracts remain compatible
The system SHALL preserve existing Paid validation, error response and notification behavior after resolving configuration, including validation of every Paid card before writing.

#### Scenario: Missing payment date
- **WHEN** a Paid card lacks its required payment date after configuration is resolved
- **THEN** reconciliation returns the existing 422 issue and notification behavior and does not write a report

#### Scenario: Configuration access fails
- **WHEN** board configuration cannot be resolved or validated
- **THEN** reconciliation retains the existing 502 configuration error contract and does not report a Paid-card validation result

### Requirement: Read-only verification covers the source
The system SHALL provide a bounded read-only verification of configuration and all Paid-card reads, including archived cards, with explicit counts of failures and incomplete reads.

#### Scenario: Some cards cannot be read
- **WHEN** any Paid-card read fails after bounded retries
- **THEN** verification reports an incomplete result and does not claim that all Paid cards are valid

#### Scenario: Values are checked against Amazing Fields
- **WHEN** suitable test-board fixtures are available
- **THEN** verification compares representative date and time, amount, payment method and expense type with Amazing Fields, without writing the source cards
