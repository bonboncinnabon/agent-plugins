## ADDED Requirements

### Requirement: Discover before writing
Learnings SHALL respect local instructions and reuse existing records.

#### Scenario: Established documentation
- **WHEN** init finds decisions in a local language with stable identifiers
- **THEN** it reports those conventions without creating another collection

#### Scenario: Empty project
- **WHEN** the user approves default setup and repeats init
- **THEN** only docs/research/README.md exists with 01 reserved for the first topic

### Requirement: Evidence lifecycle
Learnings SHALL distinguish observations from inferences and preserve provenance.

#### Scenario: Query prior work
- **WHEN** lookup encounters contradictory results
- **THEN** it cites current and historical sources and reports uncertainty without edits

#### Scenario: Record a stopped experiment
- **WHEN** capture records a failed trial
- **THEN** it preserves the question, assumptions, attempts, evidence, limitations, stopping rationale, delivery status and repeat criteria

#### Scenario: Replace one conclusion
- **WHEN** refresh verifies a replacement
- **THEN** it links both directions and preserves the original evidence and unrelated findings
