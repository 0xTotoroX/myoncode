# clinical-workflow Specification

## Purpose
Define patient-owned symptom and follow-up persistence, accurate current-state summaries, and recoverable clinical interfaces across themes and screen sizes.

## Requirements
### Requirement: Persist patient-owned auxiliary records reliably
The system SHALL associate new symptom and follow-up records with the authenticated owner and an owned patient, reject unrelated treatment lines, preserve patient identity during edits, and report a missing target instead of claiming success for zero-row writes.

#### Scenario: Edit and reload a visit
- **WHEN** the owner edits a saved visit
- **THEN** only editable fields change and reloading returns the same patient association

#### Scenario: Cross-patient treatment line
- **WHEN** a symptom is assigned a treatment line belonging to another patient
- **THEN** the database rejects the write

### Requirement: Show current clinical workflow state
The system SHALL select the latest dated reading per patient and indicator before classifying abnormalities, and SHALL derive follow-up reminders from each patient's latest visit using calendar dates. Unavailable sections SHALL be distinguishable from empty results.

#### Scenario: Import an older abnormal reading
- **WHEN** an older abnormal reading is imported after a newer normal reading
- **THEN** the Dashboard does not present the old reading as the patient's current abnormal state

#### Scenario: Supersede a follow-up plan
- **WHEN** a newer visit replaces an earlier next-visit date or clears the plan
- **THEN** the earlier plan no longer appears as the current reminder

### Requirement: Keep clinical forms recoverable and readable
The system SHALL provide labelled controls, calendar-date validation, retryable loading errors, preserved inputs after failed saves, explicit deletion confirmation and patient-scoped navigation. Primary action text SHALL remain readable across all preset colors and hover states.

#### Scenario: Local morning entry
- **WHEN** a user creates a visit before 08:00 in Asia/Shanghai
- **THEN** the default date is the current local date

#### Scenario: Failed load
- **WHEN** symptom or follow-up loading fails
- **THEN** a retry action is shown instead of an empty-history message

#### Scenario: Review a long record
- **WHEN** a record includes many lab indicators
- **THEN** the patient context, treatment history and relevant readings remain easy to find and read; section order follows the current information architecture

#### Scenario: Open sharing when needed
- **WHEN** the user opens a real or demo dossier
- **THEN** sharing remains discoverable and requires explicit user action; its placement and presentation follow the current design

#### Scenario: Enter a symptom on a narrow screen
- **WHEN** the user opens the symptom form
- **THEN** the full preset list and core fields remain available without obscuring patient context or required actions


### Requirement: Visit preparation uses saved facts
The system SHALL provide a patient-scoped date range for preparing a visit from saved lab results, intersecting symptom episodes and prior follow-up records.

#### Scenario: Prepare visit material
- **WHEN** saved sources load successfully for the selected patient and range
- **THEN** the system SHALL show dates, recorded values, units and available reference ranges, symptom details and visit conclusions
- **AND** the user SHALL be able to copy the summary or open the complete record export preview
- **AND** the summary SHALL NOT invent medical interpretations or silently become a separately persisted clinical fact

#### Scenario: A source fails
- **WHEN** a required source cannot load
- **THEN** the system SHALL provide retry and SHALL NOT label incomplete data as an empty or normal result
