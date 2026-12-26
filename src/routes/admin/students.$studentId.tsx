import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LoadingRows, ErrorState, EmptyState, PermissionDenied } from "@/components/common";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StudentProfileWorkspaceView } from "@/components/portal/StudentProfileWorkspace";
import { useData } from "@/lib/useData";
import { getStudentProfile } from "@/services";
import { STUDENT_PROFILE_TABS, type ProfileTabId } from "@/types/student-profile";

const TAB_IDS = new Set(STUDENT_PROFILE_TABS.map((t) => t.id));

type ProfileSearch = {
  tab: ProfileTabId;
};

export const Route = createFileRoute("/admin/students/$studentId")({
  validateSearch: (search: Record<string, unknown>): ProfileSearch => {
    const raw = typeof search["tab"] === "string" ? search["tab"] : "assessment";
    const tab = (TAB_IDS.has(raw as ProfileTabId) ? raw : "assessment") as ProfileTabId;
    return { tab };
  },
  component: AdminStudentProfile,
});

function AdminStudentProfile() {
  const { studentId } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/students/$studentId" });
  const profileQ = useData(["officer", "student-profile", studentId], () =>
    getStudentProfile(studentId),
  );

  if (profileQ.isLoading) return <LoadingRows rows={8} />;

  if (profileQ.isError) {
    const msg = portalErrorMessage(profileQ.error);
    if (String(profileQ.error).includes("403") || msg.toLowerCase().includes("permission")) {
      return <PermissionDenied body={msg} />;
    }
    return <ErrorState body={msg} onRetry={() => void profileQ.refetch()} />;
  }

  const workspace = profileQ.data;
  if (!workspace) return <EmptyState title="Student not found" />;

  return (
    <StudentProfileWorkspaceView
      workspace={workspace}
      tab={tab}
      directoryTo="/admin/students"
      documentsQueueTo="/admin/documents"
      onTabChange={(next) => {
        void navigate({
          search: (prev: { tab?: string }) => ({ ...prev, tab: next }),
          replace: true,
        });
      }}
    />
  );
}
