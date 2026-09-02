import { primary as adminPrimary, groups as adminGroups, type NavItem, type NavGroup } from "./ui-navigation-admin";
import { providerNavigation } from "./ui-navigation-provider";

export type Workspace = "patient" | "provider" | "admin" | "partner";
export type { NavItem, NavGroup };
export function workspaceFor(path: string): Workspace | null {
  if (["/auth", "/sign-in", "/sign-up", "/signin", "/signin-with-chatgpt", "/signout", "/sign-out", "/demo"].some(base => path === base || path.startsWith(`${base}/`))) return null;
  if (path === "/provider" || path.startsWith("/provider/")) return "provider";
  if (path === "/admin" || path.startsWith("/admin/")) return "admin";
  if (path === "/partner" || path.startsWith("/partner/")) return "partner";
  return "patient";
}
const item = (href: string, en: string, ar: string, icon = "›"): NavItem => ({ href, en, ar, icon });
export const workspaceLabels = {
  patient: { en: "Patient workspace", ar: "مساحة المريض" },
  provider: { en: "Provider workspace", ar: "مساحة مقدم الرعاية" },
  admin: { en: "Platform operations", ar: "عمليات المنصة" },
  partner: { en: "Partner workspace", ar: "مساحة الشريك" },
};
const patientPrimary = [item("/", "Home", "الرئيسية", "⌂"), item("/providers", "Find care", "الرعاية", "⌕"), item("/appointments", "Appointments", "المواعيد", "◷"), item("/wallet", "Health records", "السجلات", "▤"), item("/notifications", "Updates", "التحديثات", "◉")];
const providerPrimary = ["/provider", "/provider/patients", "/provider/services", "/provider/insights", "/provider/settings"].map(href => providerNavigation.find(entry => entry.href === href)!);
const patientGroups: NavGroup[] = [
  { en: "Care and follow-up", ar: "الرعاية والمتابعة", items: [item("/navigator", "Care navigator", "دليل الرعاية"), item("/virtual-care", "Virtual care", "الرعاية الافتراضية"), item("/messages", "Messages", "الرسائل"), item("/referrals", "Referrals", "الإحالات"), item("/care-plan", "Care plans", "خطط الرعاية"), item("/queue", "Check-in queue", "قائمة الوصول")] },
  { en: "Your health", ar: "صحتك", items: [item("/health-profile", "Health profile", "الملف الصحي"), item("/document-capture", "Document capture", "إضافة مستند"), item("/laboratory", "Laboratory", "المختبر"), item("/pharmacy", "Medicines", "الأدوية"), item("/health-measurements", "Measurements", "القياسات"), item("/immunizations", "Immunizations", "التطعيمات")] },
  { en: "Account and support", ar: "الحساب والدعم", items: [item("/family", "Family access", "وصول العائلة"), item("/payments", "Payments", "المدفوعات"), item("/account/profile", "Account profile", "ملف الحساب"), item("/support", "Support", "الدعم"), item("/journeys", "All workspaces", "كل مساحات العمل")] },
];
const providerGroups: NavGroup[] = [
  { en: "Care delivery", ar: "تقديم الرعاية", items: providerNavigation.filter(entry => !providerPrimary.includes(entry) && !/settings|verification|credentials|privileges|planning|assignments|team-access|facility|schedule-rules/.test(entry.href)) },
  { en: "Organization and team", ar: "المؤسسة والفريق", items: providerNavigation.filter(entry => !providerPrimary.includes(entry) && /settings|verification|credentials|privileges|planning|assignments|team-access|facility|schedule-rules/.test(entry.href)) },
];
const partnerPrimary = [item("/partner", "Overview", "نظرة عامة", "⌂"), item("/partner/program", "Program", "البرنامج", "▤"), item("/partner/onboarding", "Onboarding", "الإعداد", "✓"), item("/support", "Support", "الدعم", "?")];
export function navigationFor(workspace: Workspace) {
  if (workspace === "admin") return { primary: adminPrimary, groups: adminGroups };
  if (workspace === "provider") return { primary: providerPrimary, groups: providerGroups };
  if (workspace === "partner") return { primary: partnerPrimary, groups: [{ en: "Partner services", ar: "خدمات الشريك", items: [item("/partner/benefits", "Benefits", "المزايا"), item("/partner/laboratory", "Laboratory", "المختبر"), item("/partner/pharmacy", "Pharmacy", "الصيدلية"), item("/partner/insurance", "Insurance", "التأمين"), item("/partner/settlements", "Settlements", "التسويات")] }] };
  return { primary: patientPrimary, groups: patientGroups };
}
export function isActiveRoute(path: string, href: string) {
  return path === href || !["/", "/provider", "/admin", "/partner"].includes(href) && path.startsWith(`${href}/`);
}

// Compact labels belong to navigation configuration, not individual screens.
// Full names remain the accessible name and the label in the workspace menu.
const dockLabels: Record<string, { en: string; ar: string }> = {
  "/appointments": { en: "Visits", ar: "المواعيد" },
  "/wallet": { en: "Records", ar: "السجلات" },
  "/provider": { en: "Visits", ar: "المواعيد" },
  "/admin/organizations": { en: "Orgs", ar: "المؤسسات" },
  "/admin/verification": { en: "Verify", ar: "التحقق" },
  "/admin/cases": { en: "Support", ar: "الدعم" },
};
export function dockLabel(item: NavItem, locale: "en" | "ar") {
  return (dockLabels[item.href] || item)[locale];
}
