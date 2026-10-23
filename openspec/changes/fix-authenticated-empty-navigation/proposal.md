> 2026-10-24: Empty-state and Demo isolation behavior remains active. Historical fixed sidebar design is archived; new structure is pending review.

## Why

An authenticated or anonymous `/app` session with no user-owned patient record currently routes the sidebar’s `病历` and `统计` entries to public `/demo/*` pages. The public Demo is healthy, but this fallback makes a real empty workspace look like the signed-in account is using sample data.

## What Changes

- Keep a real empty workspace truthful: when no accessible user-owned record is loaded, use an explicit empty, selection or unavailable state rather than linking implicitly to public Demo pages.
- Keep the next action discoverable and accessible; exact labels and navigation geometry follow the new design.
- Keep real records linked to `/record/:id` and `/analytics/:id`.
- Keep explicit public Demo routes and their in-Demo shell navigation unchanged, including the Demo badge.

## Capabilities

### Modified Capabilities
- `app-shell`: Empty real workspaces SHALL not route record or analytics navigation to public Demo routes.

## Impact

- Affected frontend routes: `src/routes/workspace-page.tsx`.
- Affected shared UI and copy: `src/components/system/sidebar-nav.tsx`, `src/lib/copy.ts`.
- Affected tests: `src/routes/workspace-page.test.tsx`.
- Affected documentation: the OpenSpec change map and the source ownership maps for routes, system components, and shared copy.
