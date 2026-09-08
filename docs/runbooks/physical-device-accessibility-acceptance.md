# Physical-device, Arabic and assistive-technology acceptance sheet

Use one copy per unchanged protected-staging release. Do not place account credentials, patient information or screenshots containing personal data in this file.

## Release record

| Field | Value |
| --- | --- |
| Staging URL | `https://qivaya-staging-preview.vercel.app` |
| Source commit |  |
| Vercel deployment |  |
| Test start/end |  |
| English reviewer |  |
| Native-Arabic clinical/content reviewer |  |
| Accessibility reviewer |  |
| Evidence folder/reference |  |

## Required real-device coverage

Record model, OS and browser version. Emulation does not complete these rows.

| Class | Device / OS / browser | Tester | Result | Evidence reference |
| --- | --- | --- | --- | --- |
| Small phone |  |  | Pending |  |
| Large phone |  |  | Pending |  |
| Tablet portrait |  |  | Pending |  |
| Tablet landscape |  |  | Pending |  |
| Desktop keyboard |  |  | Pending |  |
| Windows + NVDA |  |  | Pending |  |
| Apple device + VoiceOver |  |  | Pending |  |

## Critical journey matrix

Test every route in English/light, English/dark, Arabic/light and Arabic/dark at its assigned role. Mark `Pass`, `Fail <defect-id>` or `Blocked <reason>`—never leave a tested row ambiguous.

| Role | Route | Phone | Tablet | Desktop | Keyboard | Screen reader | Arabic/RTL | Dark | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Patient | `/` |  |  |  |  |  |  |  | Pending |
| Patient | `/providers` |  |  |  |  |  |  |  | Pending |
| Patient | `/appointments` |  |  |  |  |  |  |  | Pending |
| Patient | `/wallet` |  |  |  |  |  |  |  | Pending |
| Patient | `/document-capture` |  |  |  |  |  |  |  | Pending |
| Provider | `/provider/services` |  |  |  |  |  |  |  | Pending |
| Provider | `/provider/patients` |  |  |  |  |  |  |  | Pending |
| Admin | `/admin` |  |  |  |  |  |  |  | Pending |
| Admin | `/admin/organizations` |  |  |  |  |  |  |  | Pending |
| Admin | `/admin/audit` |  |  |  |  |  |  |  | Pending |

## Acceptance checks

Apply all checks to every row above and explicitly test loading, empty, error, denied and populated states where available.

- No horizontal page overflow, clipped navigation, overlapping actions, obscured controls, broken sticky regions or one-character word collapse at 200% zoom/reflow.
- Heading order is meaningful; landmarks and page titles identify the current workspace.
- Skip navigation activates with Enter and moves visible focus below sticky navigation.
- Every interactive control is keyboard reachable with a visible focus indicator and logical order.
- Menus, drawers and dialogs trap focus when open, close with Escape where appropriate, restore focus to the trigger and retain usable controls with the virtual keyboard visible.
- Fields have persistent labels, required/error state is announced, help text is associated and recovery does not destroy valid input.
- Names, roles, values, expanded/selected/pressed states, live status and validation messages are announced by NVDA and VoiceOver.
- Arabic copy is reviewed by a human for meaning, clinical terminology and truncation; RTL reverses layout where appropriate without reversing numbers, identifiers or mixed-direction values incorrectly.
- Light/dark foreground, borders, focus, disabled, warning, success and error states remain distinguishable without relying on colour alone.
- Motion respects reduced-motion preferences; touch targets remain usable without accidental activation.

## Defect and retest log

| ID | Severity | Route/state | Device/mode | Observation | Fix commit/deployment | Retest result/evidence |
| --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |

Severity rule: Critical blocks authentication, safety, privacy, role isolation or task completion. High causes clipping, overlap, inaccessible interaction or materially incorrect Arabic. Medium/low issues may be deferred only with an owner and target release.

## Sign-off

All required rows must pass, with zero unresolved critical/high defects.

| Decision | Name | Date | Evidence reference |
| --- | --- | --- | --- |
| English UX accepted |  |  |  |
| Arabic/RTL accepted |  |  |  |
| Keyboard/NVDA/VoiceOver accepted |  |  |  |
| Release owner accepted |  |  |  |
