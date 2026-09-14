import { readFile, writeFile } from "node:fs/promises";
const path = "tests/rendered-html.test.mjs";
let source = await readFile(path, "utf8");
const replacements = [
  [String.raw`/Care, intelligently connected\./`, String.raw`/Your next care step/`],
  ['/Everything you need, organized around you/', '/Find the right care/'],
  ['/Only real account activity/', '/Your care\. Your permissions\./'],
  ['/Provider console/', '/Provider workspace/'],
  ['/Personal data masked/', '/recorded in the audit ledger/'],
  ['/Qivaya does not invent information for this page/', '/Authenticated patient workspace/'],
  ['/Patients are notified automatically/', '/the patient will be notified immediately/'],
  ['/Patient-owned visit records/', '/Your records are private to your signed-in account/'],
  ['/View records/', '/"Records"/'],
  ['/Book care/', '/"Appointments"/'],
  ['/Placeholder members, balances, invoices, and utilization metrics have been removed/', '/Every capability below reflects the current server response/'],
  ['/an employer must never see appointments, services, providers, diagnoses, clinical notes/', '/Partners cannot view appointments, providers, diagnoses, clinical notes, or individual care relationships/'],
  ['/Create, edit, and publish are disabled/', '/before a real benefit programme can be created or published/'],
  ['/Required publication workflow/', '/Signed approvals, effective dates, and accountable owners must be recorded/'],
  ['/Data that must never be used/', '/Health data is prohibited/'],
  ['/Appointments, providers, services, diagnoses, clinical notes, medications, claims/', '/Appointments, providers, diagnoses, and claims never enter employment eligibility or benefit decisions/'],
  ['/Private production workspace/', '/Workspaces use account-owned data, with authorization enforced server-side/'],
  [String.raw`/className="accessops-alert"/`, String.raw`/<WorkspaceState tone="error"/`],
  [String.raw`/error \? <div className="appointment-live-state error"/`, String.raw`/error \? <div className=\{styles.emptyWrap\} role="alert"/`],
  [String.raw`/error \? <div className="wallet-live-state error"/`, String.raw`/error \? <EmptyState icon="info"/`],
  [String.raw`/error \? <div className="payments-live-state error"/`, String.raw`/error \? <EmptyState icon="info"/`],
  [String.raw`/error \? <div className="family-live-state error"/`, String.raw`/error \? <EmptyState icon="info"/`],
  [String.raw`/error\?<p>\{ar\?"طلبات الدعم غير متاحة.*?:"Support requests are unavailable/`, String.raw`/error\?<EmptyState icon="info" title=\{ar\?"الطلبات غير متاحة":"Requests unavailable"/`],
  [String.raw`/<form className=\{` + '`support-modal/', String.raw`/<form className=\{` + '`\$\{ui.drawer\} \$\{ui.formGrid\} modal/'],
];
for (const [before, after] of replacements) {
  if (!source.includes(before)) throw Error(`Contract not found: ${before}`);
  source = source.replaceAll(before, after);
}
// Legacy spacing now inherits theme tokens; !important and tiny pixel literals
// must not be required by a readability contract.
source = source.replaceAll('width: auto !important', 'width: auto');
source = source.replaceAll('font-size: 11px !important', String.raw`font-size: var\(--qv-font-xs\)`);
source = source.replaceAll('font-size: 10px !important', String.raw`font-size: var\(--qv-font-xs\)`);
if (process.argv.includes("--write")) await writeFile(path, source);
console.log(path);
