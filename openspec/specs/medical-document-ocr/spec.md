# medical-document-ocr Specification

## Purpose
Extract medical-document text locally when possible, supplement images through the authenticated DeepSeek boundary, and require human review.
## Requirements
### Requirement: Medical document upload accepts images, PDFs and Word
The system SHALL allow users to upload medical-document images, PDFs and DOC/DOCX from the intake workflow; `/app` remains a compatible entry.

#### Scenario: Image OCR succeeds
- **WHEN** a user uploads a supported image file
- **THEN** the system SHALL send the file to the server-side OCR boundary
- **AND** the page SHALL show the recognized raw text for confirmation

#### Scenario: PDF OCR succeeds
- **WHEN** a user uploads a supported PDF with image content or no extractable text
- **THEN** the system SHALL render PDF pages locally and send ordered page images in one request to the server-side OCR boundary
- **AND** one report SHALL consume one OCR usage allowance
- **AND** the page SHALL show the recognized raw text for confirmation

#### Scenario: Unsupported file type
- **WHEN** a user uploads a file that is not a supported image, PDF or Word document
- **THEN** the system SHALL reject it before extraction
- **AND** the page SHALL show a localized recoverable error

#### Scenario: Text-only document
- **WHEN** the supported Word document contains no images or a PDF passes the image/text inspection
- **THEN** the system SHALL parse the document locally in a bounded Worker
- **AND** it SHALL skip OCR when the text can be extracted without unprocessed content

#### Scenario: Word contains report screenshots
- **WHEN** the Word document contains supported embedded images
- **THEN** the system SHALL recognize each distinct image through the existing OCR boundary and restore the text at its document reference
- **AND** repeated identical image bytes SHALL reuse that document's recognition result
- **AND** each OCR request SHALL remain subject to the existing quota
- **AND** any failed image or unsupported/missing/external image SHALL block a complete-success result

#### Scenario: A PDF contains both selectable text and a report image on the same page
- **WHEN** image objects are present even though AnyDoc can extract other text
- **THEN** the system SHALL route the full PDF to OCR rather than accept only the selectable text

#### Scenario: Account changes while parsing
- **WHEN** the account changes after processing starts
- **THEN** the pending document SHALL NOT be recognized under a different account or returned to the new account's review

### Requirement: OCR keys remain server-side
The system SHALL keep OCR provider API keys out of browser-readable configuration, browser requests, and browser logs.

#### Scenario: Browser calls OCR boundary
- **WHEN** the browser submits a medical document for OCR
- **THEN** the browser request SHALL target the application OCR boundary
- **AND** the browser SHALL NOT include provider API keys or provider secret headers

### Requirement: OCR text requires confirmation
The system SHALL require users to confirm recognized text before it enters PatientRecord extraction.

#### Scenario: Recognized text awaits confirmation
- **WHEN** OCR returns raw text
- **THEN** the page SHALL show the text in a confirmation state
- **AND** the current PatientRecord SHALL remain unchanged until the user confirms

#### Scenario: Confirmed text enters extraction
- **WHEN** the user confirms recognized OCR text
- **THEN** the system SHALL run the existing structured extraction flow using that text

### Requirement: OCR failures are recoverable
The system SHALL keep failed OCR attempts recoverable and avoid polluting the current PatientRecord.

#### Scenario: OCR provider fails
- **WHEN** the OCR boundary returns an error
- **THEN** the page SHALL show a localized recoverable error
- **AND** the current PatientRecord SHALL remain unchanged

#### Scenario: OCR text is empty
- **WHEN** OCR completes without readable text
- **THEN** the page SHALL show a localized recoverable error
- **AND** the current PatientRecord SHALL remain unchanged
