/**
 * Pure finance-desk RLS matrix rules matching 20261224130000_finance_desk_matrix_rls.sql.
 * Live only after the owner applies that migration.
 */
import { canEditModule, canViewModule, type BusinessRole } from "@/lib/business-permissions";

const HARDCODED_DESK_ROLES: ReadonlySet<BusinessRole> = new Set([
  "accounts_banking_finance",
  "manager",
  "admin",
]);

export function financeDeskCanView(input: {
  isAdmin: boolean;
  businessRole: BusinessRole | null;
  matrixPresent: boolean;
}): boolean {
  if (input.isAdmin) return true;
  if (!input.matrixPresent) {
    return Boolean(input.businessRole && HARDCODED_DESK_ROLES.has(input.businessRole));
  }
  return canViewModule(input.businessRole, "banking_finance");
}

export function financeDeskCanMutate(input: {
  isAdmin: boolean;
  businessRole: BusinessRole | null;
  matrixPresent: boolean;
}): boolean {
  if (input.isAdmin) return true;
  if (!input.matrixPresent) {
    return Boolean(input.businessRole && HARDCODED_DESK_ROLES.has(input.businessRole));
  }
  return canEditModule(input.businessRole, "banking_finance");
}
