# Navigation and care-search correction batch

Date: 2026-08-29. Scope: shared UI behavior on isolated staging; not full visual acceptance.

## Confirmed defects

- Hosted `/admin`: searching `Organizations` returned “No matching workspaces” even though the organization link was present before searching. The search only included secondary groups, not the six core workspaces.
- Hosted `/providers`: a search matching no clinician displayed “No providers are published yet” and linked the patient to provider setup, despite one published synthetic provider in the directory.
- Source: the care-search button had no handler or form submission. Mobile navigation captured the pathname once, omitted `/sign-in` and `/sign-up` exclusions, and could retain the previous role after client navigation. Admin groups used the unsupported `defaultOpen` attribute.
- Source: the universal compact sidebar rule forced grouped admin navigation into a horizontal flex strip. The phone rule added 96px of bottom padding to every nested content/body/workspace element, multiplying blank space inside panels.

## Implemented together

- Search core and grouped admin links, report result counts, clear with a button or Escape, preserve active-link semantics, and open the current group through the native details `open` attribute.
- Use the router pathname for mobile navigation and exact route boundaries, excluding authentication/verification screens without confusing `/providers` with `/provider`.
- Submit care search as a real search form; move focus and scroll to the live results heading. Trim query whitespace, distinguish filtered misses from an empty catalogue, give patients a clear reset/support action, and remove stale provider cards after catalogue read failure. Loading/failure counts no longer claim successful zero totals.
- Keep the grouped admin directory vertical, give its input and clear button bounded widths, stack care-search controls at phone widths, retain sticky-header focus clearance and remove the multiplied nested bottom padding.

## Validation and limits

- One consolidated gate passed **55/55** checks, including 11 new rendered/handler regression cases plus existing navigation, accessibility, booking, scheduling and tracker cases.
- Targeted ESLint initially flagged the admin search's manual memoization. The inexpensive derived filter now runs directly; targeted lint passed without rule suppression. Whitespace gate passed.
- React/Next guidance informed reactive route selection, semantic search submission and derived search state. No dependency, authorization, schema, role, external-delivery or storage setting changed.
- Hosted build and post-release interaction results will be recorded below after deployment. Existing 22/22 hosted role checks and R2 round-trip evidence remain valid for their unchanged layers; they were not repeated.
- Full mobile/tablet visual, dark/RTL screenshot, keyboard-only activation and screen-reader acceptance remain pending. Source-level responsive checks are not proof of actual viewport rendering. The operator browser currently supplies desktop DOM/interaction evidence only.
