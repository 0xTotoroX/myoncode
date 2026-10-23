## ADDED Requirements

### Requirement: Task-first entry
The application SHALL provide a task-oriented entry after successful authentication and SHALL preserve access to existing patient capabilities and deep links. The current /app entry is an implementation location, not a constraint on the new information architecture.

#### Scenario: Open the workspace without a patient
- **WHEN** an authenticated user opens /app without a patient parameter
- **THEN** the application SHALL let the user begin a task or explicitly choose a record without silently selecting an editing target
- **AND** the default content and navigation SHALL follow the reviewed product structure rather than the historical empty-composer layout

### Requirement: Review before initial persistence
The application SHALL keep a newly extracted patient record in memory until the user explicitly confirms saving.

#### Scenario: Review and retry
- **WHEN** a user edits a newly extracted draft and confirms saving
- **THEN** the confirmed snapshot is saved with the existing transaction and stable creation identifier
- **AND** a failed save retains the draft and retries persistence without another model call

#### Scenario: Account changes while a request is pending
- **WHEN** the account or patient scope changes
- **THEN** old drafts and late operation results cannot affect the new scope
