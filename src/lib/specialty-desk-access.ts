/**
 * Specialty desk portal access — HR / Digital / Accounts / Office Ops / Manager.
 *
 * Architecture (smallest safe fix):
 * - Technical appRole stays `consultant` (RLS is_consultant, desk FKs unchanged).
 * - Module UIs live under `/staff/*` mirrors — NOT by opening `/admin` to consultants.
 * - Admin/super_admin remain the only appRoles for `/admin`.
 * - Server matrix + RLS stay authoritative; this file only drives nav/home/route allowlists.
 */
import {
  canViewModule,
  canViewModuleInMatrix,
  cloneDefaultPermissionMatrix,
  type BusinessModule,
  type BusinessRole,
  type PermissionMatrix,
} from "@/lib/business-permissions";
import type { AppRole } from "@/lib/roles";
import { rolesAtLeastAdmin } from "@/lib/roles";

function matrixOrDefault(matrix: PermissionMatrix | null | undefined): PermissionMatrix {
  return matrix ?? cloneDefaultPermissionMatrix();
}

export type SpecialtyStaffPath =
  | "/staff/hr"
  | "/staff/marketing"
  | "/staff/finance"
  | "/staff/banking"
  | "/staff/operations"
  | "/staff/reports";

export type StaffLandingPath = "/staff/dashboard" | "/staff/front-desk" | SpecialtyStaffPath;

/** Desks whose primary work is specialty modules (not counsellor CRM). */
export const SPECIALTY_ONLY_BUSINESS_ROLES = [
  "accounts_banking_finance",
  "hr_system",
  "digital_manager",
  "office_ops",
] as const;

export type SpecialtyOnlyBusinessRole = (typeof SPECIALTY_ONLY_BUSINESS_ROLES)[number];

export type SpecialtyNavDef = {
  to: SpecialtyStaffPath;
  label: string;
  module: BusinessModule;
};

/** Module routes available inside the staff shell for specialty/manager desks. */
export const SPECIALTY_STAFF_NAV: readonly SpecialtyNavDef[] = [
  { to: "/staff/finance", label: "Fees & Payments", module: "fees_payments" },
  { to: "/staff/banking", label: "Banking & Finance", module: "banking_finance" },
  { to: "/staff/hr", label: "HR & Attendance", module: "hr_attendance" },
  { to: "/staff/marketing", label: "Digital Marketing", module: "digital_marketing" },
  { to: "/staff/operations", label: "Office Ops", module: "orders_sales_purchase" },
  { to: "/staff/reports", label: "Reports", module: "reports" },
] as const;

export function isSpecialtyOnlyBusinessRole(
  businessRole: BusinessRole | null | undefined,
): businessRole is SpecialtyOnlyBusinessRole {
  return (
    businessRole === "accounts_banking_finance" ||
    businessRole === "hr_system" ||
    businessRole === "digital_manager" ||
    businessRole === "office_ops"
  );
}

/**
 * Specialty nav from effective matrix when provided; otherwise compile-time defaults.
 * Pass the persisted authorization matrix so Admin grants/revokes appear in staff nav.
 */
export function specialtyNavForBusinessRole(
  businessRole: BusinessRole | null | undefined,
  matrix?: PermissionMatrix | null,
): SpecialtyNavDef[] {
  if (!businessRole) return [];
  if (matrix) {
    return SPECIALTY_STAFF_NAV.filter((item) =>
      canViewModuleInMatrix(matrix, businessRole, item.module),
    );
  }
  return SPECIALTY_STAFF_NAV.filter((item) => canViewModule(businessRole, item.module));
}

/** Landing path after sign-in for consultant appRole + business_role. */
export function staffLandingPathForBusinessRole(
  appRole: AppRole,
  businessRole: BusinessRole | null | undefined,
): StaffLandingPath | "/admin/dashboard" | "/student/dashboard" {
  if (appRole === "student") return "/student/dashboard";
  if (rolesAtLeastAdmin(appRole)) return "/admin/dashboard";
  if (businessRole === "front_desk_student_affairs") return "/staff/front-desk";

  switch (businessRole) {
    case "hr_system":
      return "/staff/hr";
    case "digital_manager":
      return "/staff/marketing";
    case "accounts_banking_finance":
      return "/staff/finance";
    case "office_ops":
      return "/staff/operations";
    default:
      return "/staff/dashboard";
  }
}

/**
 * Module required for a specialty staff path (null = not a specialty module path).
 */
export function specialtyModuleForPath(path: string): BusinessModule | null {
  const hit = SPECIALTY_STAFF_NAV.find(
    (item) => path === item.to || path.startsWith(`${item.to}/`),
  );
  return hit?.module ?? null;
}

/**
 * Whether a specialty-only desk may open this staff path.
 * Counsellor CRM paths are denied; specialty module paths require matrix View.
 */
export function specialtyOnlyPathAllowed(
  businessRole: BusinessRole | null | undefined,
  path: string,
  matrix?: PermissionMatrix | null,
): boolean {
  if (!isSpecialtyOnlyBusinessRole(businessRole)) return true;
  if (path === "/staff" || path === "/staff/") return true;
  if (path === "/change-password" || path.startsWith("/change-password")) return true;

  const module = specialtyModuleForPath(path);
  if (module) {
    if (matrix) return canViewModuleInMatrix(matrix, businessRole, module);
    return canViewModule(businessRole, module);
  }

  // Digital Manager Leads is not a specialty module path, but nav exposes it
  // when digital_marketing View is granted.
  if (path === "/staff/leads" || path.startsWith("/staff/leads/")) {
    if (matrix) return canViewModuleInMatrix(matrix, businessRole, "digital_marketing");
    return canViewModule(businessRole, "digital_marketing");
  }

  // Deny counsellor CRM / FD paths for specialty-only desks.
  return false;
}

/** Whether a specialty module path is View-allowed for any staff business role. */
export function specialtyPathViewAllowed(
  businessRole: BusinessRole | null | undefined,
  path: string,
  matrix?: PermissionMatrix | null,
): boolean {
  const module = specialtyModuleForPath(path);
  if (!module) return false;
  if (matrix) return canViewModuleInMatrix(matrixOrDefault(matrix), businessRole, module);
  return canViewModule(businessRole, module);
}

/** Manager keeps CRM nav and also receives specialty module links. */
export function shouldIncludeCounsellorCrmNav(
  businessRole: BusinessRole | null | undefined,
): boolean {
  if (!businessRole) return true; // fail open to counsellor desk when role unset
  if (businessRole === "front_desk_student_affairs") return false;
  if (isSpecialtyOnlyBusinessRole(businessRole)) return false;
  return true; // counsellor, admission_team, manager
}

export function consultantMayAccessAdminPortal(): boolean {
  // Explicit product rule: never open /admin via consultant appRole.
  return false;
}
