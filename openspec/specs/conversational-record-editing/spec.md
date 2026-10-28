# conversational-record-editing Specification

## Purpose
Define field-level natural-language edit proposals, explicit review, merge and save recovery without replacing unrelated patient content.
## Requirements
### Requirement: Main input supports natural-language edits for existing records
The system SHALL treat main-input commands as edits when an active PatientRecord already exists.

#### Scenario: Modify basicInfo field
- **WHEN** the user confirms a reviewed proposal that changes a basicInfo field on an existing record
- **THEN** the system SHALL update that target field only after explicit confirmation
- **AND** all unmentioned fields SHALL remain unchanged

#### Scenario: Modify clinical notes
- **WHEN** the user confirms a reviewed proposal that changes other information or clinical notes on an existing record
- **THEN** the system SHALL update `PatientRecord.clinicalNotes`
- **AND** all unmentioned fields SHALL remain unchanged

#### Scenario: Modify initialOnset field
- **WHEN** the user confirms a reviewed proposal that changes an initialOnset field on an existing record
- **THEN** the system SHALL update that target field only after explicit confirmation
- **AND** all unmentioned fields SHALL remain unchanged

#### Scenario: Modify treatmentLine fields
- **WHEN** the user confirms a reviewed proposal that changes regimen, startDate, or endDate for an existing treatment line
- **THEN** the system SHALL update only the targeted treatment line field
- **AND** other treatment lines SHALL remain unchanged

### Requirement: Edit intents are validated before merge
The system SHALL require LLM edit output to pass field-target validation before mutating PatientRecord state.

#### Scenario: LLM returns field-level edit intent
- **WHEN** the LLM parses a conversational edit command
- **THEN** it SHALL return field-level edit intents using the PatientFieldTarget writable surface
- **AND** the system SHALL reject invalid sections, invalid fields, or invalid treatment line numbers

#### Scenario: Empty or invalid edits fail safely
- **WHEN** the LLM returns no valid edit intents
- **THEN** the system SHALL show a recoverable failure state
- **AND** the current PatientRecord SHALL remain unchanged

### Requirement: Edit merge preserves omitted fields
The system SHALL merge conversational edits into the existing PatientRecord without overwriting fields that the command did not mention.

#### Scenario: Unmentioned fields remain unchanged
- **WHEN** the user confirms a conversational edit for one field
- **THEN** all other basicInfo, initialOnset, treatmentLine, and labResults values SHALL remain unchanged

#### Scenario: Clear field
- **WHEN** a conversational edit explicitly clears a supported field
- **THEN** the system SHALL set that field to undefined
- **AND** the merge SHALL preserve all other fields

### Requirement: Edit feedback and retry
The system SHALL provide visible feedback for conversational edit success and failure, and allow failed edits to retry.

#### Scenario: Edit succeeds
- **WHEN** a conversational edit is parsed, merged, and persisted
- **THEN** the workspace SHALL show visible success feedback

#### Scenario: Parsing fails
- **WHEN** parsing the command fails
- **THEN** the current record and input SHALL remain available
- **AND** retry SHALL parse the same edit command, not start a new extraction

#### Scenario: Confirmed persistence fails
- **WHEN** a reviewed edit cannot be saved
- **THEN** the proposal SHALL remain visible and the previous saved record SHALL remain authoritative
- **AND** retry SHALL persist the same proposal without another model request

### Requirement: Explicit difference review
The system SHALL show previous and proposed values, including the treatment-stage target and explicit clearing, before conversational changes mutate a record.

#### Scenario: Review or discard a proposal
- **WHEN** parsing succeeds
- **THEN** no persistence SHALL occur until the user confirms
- **AND** discarding SHALL leave the original record unchanged
- **AND** a proposal applied to an unsaved extraction draft SHALL remain in memory until the whole draft is confirmed


### Requirement: Patient-scoped conversation and reviewed handoff
The system SHALL provide a patient-scoped conversation with a persistent input area, explicit send, response, recoverable failure and reviewed edit handoff.

#### Scenario: Read-only conversation across task pages
- **WHEN** the user asks about the current saved record and navigates between task pages
- **THEN** the conversation and unsent input SHALL remain in the same in-memory account and patient scope
- **AND** no patient write SHALL occur from a question, response or opening review
- **AND** late results from a changed patient or unmounted account session SHALL be ignored

#### Scenario: Saved content changed before confirmation
- **WHEN** the saved record differs from the proposal snapshot at handoff or before confirmation
- **THEN** the system SHALL keep the proposal but prevent it from overwriting the newer record
- **AND** discard SHALL remain available

#### Scenario: Isolated local conversation
- **WHEN** a public Demo conversation is submitted
- **THEN** only current in-memory record facts and explicitly supplied note text SHALL be used by the bounded local organizer
- **AND** no real Auth, OCR or LLM request SHALL be made
