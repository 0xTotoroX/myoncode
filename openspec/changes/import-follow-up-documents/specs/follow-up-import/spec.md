## ADDED Requirements

### Requirement: Reviewed document intake
The application SHALL read supported documents without persisting original files, retain source names, and require explicit review before saving follow-up visits. Spreadsheet hyperlinks SHALL NOT be followed or persisted.

#### Scenario: Sample or report date without examination date
- **WHEN** a source contains only a sample date or report date
- **THEN** the saved entry SHALL retain that date with its explicit date basis, without presenting it as an examination date
- **AND** laboratory narrative SHALL retain original results, units, reference ranges and qualifiers without creating calculated lab readings

#### Scenario: Multiple examinations on the same day
- **WHEN** sources contain different examinations on the same date
- **THEN** each examination remains independently reviewable and date alone does not cause deduplication

### Requirement: Atomic and replay-safe save
The application SHALL verify patient ownership, save reviewed rows atomically, and return the same records when a successful request is retried. Exact duplicates SHALL preserve combined source provenance.

#### Scenario: Response lost after commit
- **WHEN** the user retries an unchanged confirmed import
- **THEN** no duplicate visits are created

### Requirement: Explicit completeness
Failed files, invalid dates, unsupported attachments, and unsuccessful refreshes SHALL remain visible. Account or patient changes SHALL invalidate pending extraction results. Demo SHALL use synthetic, in-memory data only.

#### Scenario: A file fails while another file has been read
- **WHEN** one file cannot be completely extracted
- **THEN** the application SHALL retain the successful file's review rows and identify the failed file
- **AND** saving SHALL remain blocked until the failed file is retried successfully or explicitly excluded

#### Scenario: Save succeeds but readback fails
- **WHEN** the transaction has returned a receipt but stored visits cannot be read
- **THEN** the application SHALL offer an independent readback retry without resubmitting changed clinical data
