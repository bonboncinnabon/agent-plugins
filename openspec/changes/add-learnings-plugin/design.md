## Context

Documentation homes, languages and status conventions vary by project.

## Goals / Non-Goals

Keep evidence discoverable and decisions reversible. Exclude unattended ingestion and external storage.

## Decisions

Share discovery instructions across four skills. Local conventions take priority over an optional numbered index. A fixed schema would force migrations and duplicate existing records.

## Risks / Trade-offs

Agent instructions cannot enforce filesystem permissions. Require explicit scope, approval for structural changes and diff review. Use host installation checks to catch missing references.
