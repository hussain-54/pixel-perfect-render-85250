/** Discovered public routes — must match src/routes (no invented paths). */
export const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/services",
  "/destinations",
  "/success-stories",
  "/contact",
  "/programs",
  "/universities",
  "/scholarships",
  "/resources",
  "/student-visa",
  "/blog",
  "/privacy",
  "/terms",
] as const;

export const AUTH_ROUTES = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/change-password",
] as const;

export const STUDENT_ROUTES = [
  "/student/dashboard",
  "/student/appointments",
  "/student/documents",
  "/student/applications",
  "/student/profile",
  "/student/notifications",
] as const;

export const STAFF_COUNSELLOR_ROUTES = [
  "/staff/dashboard",
  "/staff/students",
  "/staff/appointments",
  "/staff/applications",
  "/staff/documents",
  "/staff/offers",
  "/staff/tasks",
  "/staff/leads",
  "/staff/reports",
  "/staff/activity",
] as const;

export const STAFF_FD_DENIED_FOR_COUNSELLOR = [
  "/staff/front-desk",
  "/staff/register",
  "/staff/intake",
] as const;

/** Specialty desk URLs used by unauth + demo counsellor coverage. */
export const STAFF_SPECIALTY_UNAUTH_ROUTES = [
  "/staff/intake",
  "/staff/hr",
  "/staff/marketing",
  "/staff/operations",
  "/staff/banking",
] as const;

/**
 * Default counsellor matrix (compile-time baseline):
 * View on fees / HR / reports; no View on banking / marketing / operations.
 * Runtime Admin matrix edits can differ — Playwright asserts never /admin.
 */
export const COUNSELLOR_DEFAULT_ALLOWED_SPECIALTY = ["/staff/finance", "/staff/hr"] as const;
export const COUNSELLOR_DEFAULT_DENIED_SPECIALTY = [
  "/staff/banking",
  "/staff/marketing",
  "/staff/operations",
] as const;

export const ADMIN_SIDEBAR_ROUTES = [
  "/admin/dashboard",
  "/admin/students",
  "/admin/appointments",
  "/admin/applications",
  "/admin/documents",
  "/admin/finance",
  "/admin/banking",
  "/admin/hr",
  "/admin/marketing",
  "/admin/website",
  "/admin/blog",
  "/admin/operations",
  "/admin/reports",
  "/admin/users-roles",
  "/admin/settings",
] as const;

export const ADMIN_DEEP_ROUTES = [
  "/admin/leads",
  "/admin/universities",
  "/admin/programs",
  "/admin/scholarships",
  "/admin/consultants",
  "/admin/leaderboard",
  "/admin/import-export",
  "/admin/notifications",
  "/admin/audit-logs",
] as const;

export const PRIMARY_NAV_LABELS = [
  "Home",
  "About Us",
  "Services",
  "Destinations",
  "Success Stories",
  "Contact Us",
] as const;

export const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-360", width: 360, height: 800 },
] as const;
