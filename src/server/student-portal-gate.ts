/**
 * Student portal activation gate for live JWT handlers.
 * Demo sessions keep mock-plane access; live students need portal_activated_at.
 */
import { AuthError } from "@/server/portal-auth";
import { studentPortalAccessAllowed } from "@/lib/signup-fee-gate";
import type { ServerSupabase } from "@/server/supabase";

export const STUDENT_PORTAL_INACTIVE_MESSAGE =
  "Your student portal is not activated yet. Signup fee must be verified by Accounts/Admin.";

export async function assertStudentPortalActivated(
  client: ServerSupabase,
  studentId: string,
): Promise<void> {
  const { data: liveRow, error } = await client
    .from("students")
    .select("portal_activated_at")
    .eq("id", studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (
    !studentPortalAccessAllowed({
      source: "supabase",
      portalActivatedAt: liveRow?.portal_activated_at ?? null,
    })
  ) {
    throw new AuthError(STUDENT_PORTAL_INACTIVE_MESSAGE, 403);
  }
}
