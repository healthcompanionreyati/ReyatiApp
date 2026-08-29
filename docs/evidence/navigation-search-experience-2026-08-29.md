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
- Existing 22/22 hosted role checks and R2 round-trip evidence remain valid for their unchanged layers; they were not repeated.
- Full mobile/tablet visual, dark/RTL screenshot, keyboard-only activation and screen-reader acceptance remain pending. Source-level responsive checks are not proof of actual viewport rendering. The operator browser currently supplies desktop DOM/interaction evidence only.

## Ten-route desktop geometry baseline

On the prior protected release (`9ec8332`), each route below rendered a non-collapsed H1 and document width no greater than the 1280px viewport. Measurements are initial DOM containment only: they do not prove data loading, privileged access, lack of clipping, mobile layout or screenshot quality. The same patient browser session was retained; no role-switch or new role acceptance is claimed.

| Route | Document width | H1 width (approx.) |
| --- | ---: | ---: |
| `/` | 1265px | 553px |
| `/providers` | 1265px | 680px |
| `/appointments` | 1280px | 505px |
| `/wallet` | 1265px | 680px |
| `/document-capture` | 1265px | 600px |
| `/provider/services` | 1280px | 550px |
| `/provider/patients` | 1280px | 604px |
| `/admin` | 1280px | 509px |
| `/admin/organizations` | 1280px | 564px |
| `/admin/audit` | 1280px | 699px |

## Protected staging release and interaction results

- Source `b1ff8f7561919bf2ba8083790c068c800f42075e` built successfully through Next.js compilation and TypeScript on isolated Preview `dpl_5a71wNMQ9eRPnKWYGs5ZkUspexFR`. The canonical protected staging alias now points to that READY deployment. Production and GitHub main were not pushed or changed.
- `/admin`: searching `Organizations` returned one workspace, retained the organization link and did not show the previous false no-match message. Document width equalled the 1280px viewport.
- `/providers`: after catalogue loading, an impossible query rendered “No providers match your search,” provided `Show all providers`, and did not expose the staff-setup link or claim no providers were published. Reset restored the single synthetic provider.
- Submitting `Synthetic scheduling test` focused `H2#provider-search-results`, reporting one verified provider. The heading sat about 177px from the viewport top; document width was 1265px within the 1280px viewport.
- Arabic/dark spot check set `lang=ar`, `dir=rtl`; body background/text computed `rgb(7, 25, 30)` / `rgb(237, 247, 248)`, search input `rgb(18, 46, 54)` / `rgb(237, 247, 248)`, and action `rgb(53, 189, 208)` / white. Document width stayed 1265px. English/light was restored afterward.
- These hosted interaction and computed-style checks close the defects named in this batch. They do **not** close the full mobile, screen-reader, zoom, dialog-keyboard or screenshot review.
