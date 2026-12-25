/**
 * Demo credentials are DEV-only and mirror `src/lib/demo-auth.ts`.
 * Optional E2E_* env vars unlock specialty desks when provisioned.
 * Never log password values.
 */

export type DemoRole = "student" | "consultant" | "admin";

export const DEMO = {
  student: { email: "ayesha@globalroots.pk", password: "demo1234", home: "/student/dashboard" },
  consultant: {
    email: "consultant@globalroots.pk",
    password: "demo1234",
    home: "/staff/dashboard",
  },
  admin: { email: "admin@globalroots.pk", password: "demo1234", home: "/admin/dashboard" },
} as const;

export function envCred(prefix: string): { email: string; password: string } | null {
  const email = process.env[`${prefix}_EMAIL`]?.trim();
  const password = process.env[`${prefix}_PASSWORD`];
  if (!email || !password) return null;
  return { email, password };
}

/** Front Desk specialty account when provisioned. */
export function fdCredentials() {
  return envCred("E2E_FD");
}

export function accountsCredentials() {
  return envCred("E2E_ACC");
}

export function admissionCredentials() {
  return envCred("E2E_AO");
}

export function hrCredentials() {
  return envCred("E2E_HR");
}

export function marketingCredentials() {
  return envCred("E2E_MKT");
}

export function operationsCredentials() {
  return envCred("E2E_OPS");
}

export function managerCredentials() {
  return envCred("E2E_MGR");
}

export function hasFdCredentials() {
  return Boolean(fdCredentials());
}

export function hasAccountsCredentials() {
  return Boolean(accountsCredentials());
}

export function hasAdmissionCredentials() {
  return Boolean(admissionCredentials());
}

export function hasHrCredentials() {
  return Boolean(hrCredentials());
}

export function hasMarketingCredentials() {
  return Boolean(marketingCredentials());
}

export function hasOperationsCredentials() {
  return Boolean(operationsCredentials());
}

export function hasManagerCredentials() {
  return Boolean(managerCredentials());
}

/** Opt-in only — never create students or verify fees unless explicitly set. */
export function allowE2eMutations() {
  return process.env.E2E_ALLOW_MUTATIONS === "1";
}

export function hasLifecycleCredentials() {
  return hasFdCredentials() && hasAccountsCredentials() && allowE2eMutations();
}
