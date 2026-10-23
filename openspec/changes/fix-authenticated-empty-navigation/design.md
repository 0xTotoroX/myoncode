## Context

Real authenticated and anonymous records must remain separate from public Demo data. Empty or failed record loading must never silently navigate a real account into example data.

## Decisions

- Real record and analytics actions retain the current accessible patient context. Without an available record, the new design may use a truthful empty state, patient selection, or an accessible unavailable action.
- No patient is silently chosen as a write target. Public Demo is entered explicitly and stays isolated.
- Loading failure remains distinguishable from no data, and a retry must not seed sample data.
- Existing record and analytics deep links remain reachable through compatible navigation.

## Historical implementation

The original fixed sidebar, disabled buttons, exact “先提取” copy and no-onboarding restriction are superseded. Their source text is preserved in the [constraint archive](../../../docs/design/archive/2026-10-24-superseded-constraints/README.md). The task ticks describe that historical implementation, not a restriction on the pending whole-product structure. Current code is not changed by this document cleanup.
