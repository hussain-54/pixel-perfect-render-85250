import { useMemo, useState } from "react";
import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Bell,
  ClipboardCheck,
  Clock3,
  FileWarning,
  FolderKanban,
  Hourglass,
  Landmark,
  Plane,
  RotateCcw,
  Send,
  Users,
  XCircle,
} from "lucide-react";
import {
  PageHeader,
  PageLoadState,
  Panel,
  PortalPage,
  StatCard,
  LiveBadge,
  TableWrap,
  LoadingRows,
  ErrorState,
  EmptyState,
  PermissionDenied,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useData } from "@/lib/useData";
import {
  getNotifications,
  getOfficerDashboard,
  markNotificationRead,
  reviewStudentDocument,
} from "@/services";
import { cn, splitPortalHref } from "@/lib/utils";
import {
  isAdmissionBusinessRole,
  isFrontDeskBusinessRole,
  staffHomeForBusinessRole,
} from "@/lib/staff-business-access";
import { isSpecialtyOnlyBusinessRole } from "@/lib/specialty-desk-access";
import { workspaceTitleForSession } from "@/lib/workspace-branding";
import {
  COUNSELLOR_METRIC_DEFINITIONS,
  COUNSELLOR_METRIC_HINTS,
  attentionKindLabel,
  attentionMatchesKpiFilter,
  attentionMatchesListFilter,
  attentionUrgencyLabel,
  buildCounsellorPrioritySummary,
  resolveAttentionOpenTarget,
  resolveCounsellorNotificationHref,
  studentMatchesKpiFilter,
  type AttentionListFilter,
  type CounsellorKpiFilter,
} from "@/lib/counsellor-workspace";
import {
  ADMISSION_METRIC_DEFINITIONS,
  ADMISSION_METRIC_HINTS,
  resolveAdmissionNotificationHref,
} from "@/lib/admission-workspace";
import type { ProfileTabId } from "@/types/student-profile";
import { shouldOfferMarkAsRead } from "@/lib/notification-rules";
import {
  COUNSELLOR_DASHBOARD_KEY,
  useCounsellorWorkbenchRealtime,
} from "@/lib/use-counsellor-workbench-realtime";
import type { BusinessRole } from "@/lib/business-permissions";
import type { AppRole } from "@/lib/roles";

export const Route = createFileRoute("/staff/dashboard")({
  beforeLoad: ({ context }) => {
    const auth = (context as { auth?: { role?: AppRole; businessRole?: BusinessRole | null } })
      .auth;
    if (isFrontDeskBusinessRole(auth?.businessRole)) {
      throw redirect({ to: "/staff/front-desk" });
    }
    if (isSpecialtyOnlyBusinessRole(auth?.businessRole)) {
      throw redirect({
        href: staffHomeForBusinessRole(auth?.role ?? "consultant", auth?.businessRole),
      });
    }
  },
  component: StaffDashboard,
});

function StaffDashboard() {
  const { auth } = Route.useRouteContext() as {
    auth?: { businessRole?: BusinessRole | null; role?: AppRole };
  };
  const router = useRouter();
  const queryClient = useQueryClient();
  const dashQ = useData([...COUNSELLOR_DASHBOARD_KEY], getOfficerDashboard);
  const liveStatus = useCounsellorWorkbenchRealtime(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [kpiFilter, setKpiFilter] = useState<CounsellorKpiFilter | null>(null);
  const [attentionFilter, setAttentionFilter] = useState<AttentionListFilter>("all");

  const notifQ = useQuery({
    queryKey: ["notifications", "staff"],
    queryFn: () => getNotifications("staff"),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });

  const workspaceTitle = workspaceTitleForSession({
    portal: "staff",
    businessRole: auth?.businessRole,
    appRole: auth?.role,
  });

  const isAdmission =
    isAdmissionBusinessRole(auth?.businessRole) || dashQ.data?.workbenchKind === "admission";

  const markM = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications", "staff"] });
    },
  });

  const reviewM = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "Approved" | "Rejected" }) =>
      reviewStudentDocument(id, action),
    onSuccess: async () => {
      setReviewError(null);
      await queryClient.invalidateQueries({ queryKey: [...COUNSELLOR_DASHBOARD_KEY] });
      await queryClient.invalidateQueries({ queryKey: ["officer", "documents-queue"] });
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => setReviewError(portalErrorMessage(err, "Review failed.")),
  });

  const wbLoadTitle = "Workbench";
  const data = dashQ.data;

  const caseByStudentId = useMemo(() => {
    const map = new Map<
      string,
      {
        hasAssessment: boolean;
        hasConsent: boolean;
        signupFeeStatus: string | null;
        openFeeRequestStatus: string | null;
        handoverStatus: string | null;
        hasOverdueTask: boolean;
        hasDueTodayTask: boolean;
        docsPendingReview: number;
      }
    >();
    const seedRows = [
      ...(data?.needsAttention ?? []).map((item) => ({
        id: item.studentId,
        hasAssessment: item.hasAssessment,
        hasConsent: item.hasConsent,
        signupFeeStatus: item.signupFeeStatus,
        openFeeRequestStatus: item.openFeeRequestStatus,
        handoverStatus: item.handoverStatus,
        hasOverdueTask: item.hasOverdueTask,
        hasDueTodayTask: item.hasDueTodayTask,
        docsPendingReview: item.docsPendingReview,
      })),
      ...(data?.recentActivity ?? data?.assignedOverview ?? []),
    ];
    for (const s of seedRows) {
      map.set(s.id, {
        hasAssessment: Boolean(s.hasAssessment),
        hasConsent: Boolean(s.hasConsent),
        signupFeeStatus: s.signupFeeStatus ?? null,
        openFeeRequestStatus: s.openFeeRequestStatus ?? null,
        handoverStatus: s.handoverStatus ?? null,
        hasOverdueTask: Boolean(s.hasOverdueTask),
        hasDueTodayTask: Boolean(s.hasDueTodayTask),
        docsPendingReview: s.docsPendingReview ?? 0,
      });
    }
    return map;
  }, [data?.needsAttention, data?.recentActivity, data?.assignedOverview]);

  const filteredAttention = useMemo(() => {
    return (data?.needsAttention ?? []).filter((item) => {
      if (!attentionMatchesListFilter(item, attentionFilter)) return false;
      return attentionMatchesKpiFilter(item, caseByStudentId.get(item.studentId), kpiFilter);
    });
  }, [data?.needsAttention, attentionFilter, kpiFilter, caseByStudentId]);

  const filteredRecentCases = useMemo(() => {
    const rows = data?.recentActivity ?? data?.assignedOverview ?? [];
    if (!kpiFilter || kpiFilter === "apps_in_progress") return rows;
    return rows.filter((s) =>
      studentMatchesKpiFilter(
        {
          hasAssessment: Boolean(s.hasAssessment),
          hasConsent: Boolean(s.hasConsent),
          signupFeeStatus: s.signupFeeStatus ?? null,
          openFeeRequestStatus: s.openFeeRequestStatus ?? null,
          handoverStatus: s.handoverStatus ?? null,
          hasOverdueTask: Boolean(s.hasOverdueTask),
          hasDueTodayTask: Boolean(s.hasDueTodayTask),
          docsPendingReview: s.docsPendingReview ?? 0,
        },
        kpiFilter,
      ),
    );
  }, [data?.recentActivity, data?.assignedOverview, kpiFilter]);

  if (dashQ.isLoading) {
    return (
      <PageLoadState title={wbLoadTitle}>
        <LoadingRows rows={8} />
      </PageLoadState>
    );
  }

  if (dashQ.isError) {
    const msg = portalErrorMessage(dashQ.error);
    if (msg.toLowerCase().includes("permission") || String(dashQ.error).includes("403")) {
      return (
        <PageLoadState title={wbLoadTitle}>
          <PermissionDenied body={msg} />
        </PageLoadState>
      );
    }
    return (
      <PageLoadState title={wbLoadTitle}>
        <ErrorState body={msg} onRetry={() => void dashQ.refetch()} />
      </PageLoadState>
    );
  }

  if (!data) {
    return (
      <PageLoadState title={wbLoadTitle}>
        <EmptyState title="No dashboard data" body="No authorized records available." />
      </PageLoadState>
    );
  }

  const unreadCount = (notifQ.data ?? []).filter((n) => !n.read).length;
  const lastSync = data.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString() : null;
  const m = data.metrics;
  const am = data.admissionMetrics;
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const prioritySummary = buildCounsellorPrioritySummary({
    actionRequired: m.actionRequired ?? 0,
    followUpsDue: m.followUpsDue ?? 0,
    awaitingInitialAssessment: m.awaitingInitialAssessment ?? 0,
    awaitingResponse: m.awaitingResponse ?? 0,
  });

  async function openNotification(n: {
    id: string;
    read: boolean;
    linkPath?: string | null;
    studentId?: string | null;
  }) {
    const href = isAdmission
      ? resolveAdmissionNotificationHref({
          linkPath: n.linkPath,
          studentId: n.studentId,
        })
      : resolveCounsellorNotificationHref({
          linkPath: n.linkPath,
          studentId: n.studentId,
        });
    if (shouldOfferMarkAsRead(n) && !n.read) {
      try {
        await markM.mutateAsync(n.id);
      } catch {
        // Best-effort mark-read.
      }
    }
    setNotifOpen(false);
    const { to, search } = splitPortalHref(href);
    void router.navigate({
      to,
      ...(Object.keys(search).length ? { search } : {}),
    } as never);
  }

  function scrollToAttention() {
    document
      .getElementById("wb-attention-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function admissionAppsSearch(opts: {
    focus?: "docs" | "in_progress" | "submitted" | "offers" | "action" | "handovers" | "returned";
    applicationId?: string | null;
    studentId?: string | null;
  }) {
    const search: {
      focus?: "docs" | "in_progress" | "submitted" | "offers" | "action" | "handovers" | "returned";
      applicationId?: string;
      studentId?: string;
    } = {};
    if (opts.focus) search.focus = opts.focus;
    const applicationId = opts.applicationId?.trim();
    if (applicationId) search.applicationId = applicationId;
    else {
      const studentId = opts.studentId?.trim();
      if (studentId) search.studentId = studentId;
    }
    return search;
  }

  function admissionFocusForAttentionKind(
    kind: string,
  ): "docs" | "action" | "handovers" | undefined {
    if (kind === "docs") return "docs";
    if (kind === "handover") return "handovers";
    if (kind === "stage") return "action";
    return undefined;
  }

  return (
    <PortalPage>
      <PageHeader
        compact
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, ${data.greetingName}`}
        subtitle={
          isAdmission
            ? `${todayLabel} · ${workspaceTitle} · ${
                (am?.actionRequired ?? 0) > 0
                  ? `${am?.actionRequired} case${am?.actionRequired === 1 ? "" : "s"} need attention`
                  : "No urgent admission actions"
              }`
            : `${todayLabel} · ${prioritySummary}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <LiveBadge status={liveStatus} lastSync={lastSync} />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="relative"
              aria-label={
                unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
              }
              onClick={() => setNotifOpen(true)}
            >
              <Bell className="mr-2 h-4 w-4" aria-hidden />
              Alerts
              {unreadCount > 0 ? (
                <span className="ml-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-navy px-1.5 text-[10px] font-semibold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </Button>
            {isAdmission ? (
              <>
                <Button asChild size="sm" variant="navy">
                  <Link to="/staff/applications">New application</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/staff/documents">Documents</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/staff/tasks">Add task</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/staff/appointments">Appointments</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/staff/offers">Offers & visa</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="sm" variant="outline">
                  <Link to="/staff/students">Open Students</Link>
                </Button>
                <Button asChild size="sm" variant="navy">
                  <Link to="/staff/tasks">Add Follow-up</Link>
                </Button>
              </>
            )}
          </div>
        }
      />

      {isAdmission && am ? (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Assigned to me"
            value={String(am.assignedToMe)}
            hint={ADMISSION_METRIC_HINTS.assignedToMe}
            title={ADMISSION_METRIC_DEFINITIONS.assignedToMe}
            icon={<Users />}
            tone="purple"
            onClick={() => void router.navigate({ to: "/staff/students" })}
          />
          <StatCard
            label="Awaiting review"
            value={String(am.awaitingInitialReview)}
            hint={ADMISSION_METRIC_HINTS.awaitingInitialReview}
            title={ADMISSION_METRIC_DEFINITIONS.awaitingInitialReview}
            icon={<Hourglass />}
            tone="amber"
            onClick={() =>
              void router.navigate({
                to: "/staff/applications",
                search: { focus: "handovers" },
              })
            }
          />
          <StatCard
            label="Documents missing"
            value={String(am.documentsMissing)}
            hint={ADMISSION_METRIC_HINTS.documentsMissing}
            title={ADMISSION_METRIC_DEFINITIONS.documentsMissing}
            icon={<FileWarning />}
            tone="cyan"
            onClick={() =>
              void router.navigate({ to: "/staff/applications", search: { focus: "docs" } })
            }
          />
          <StatCard
            label="In progress"
            value={String(am.inProgress)}
            hint={ADMISSION_METRIC_HINTS.inProgress}
            title={ADMISSION_METRIC_DEFINITIONS.inProgress}
            icon={<FolderKanban />}
            tone="indigo"
            onClick={() =>
              void router.navigate({
                to: "/staff/applications",
                search: { focus: "in_progress" },
              })
            }
          />
          <StatCard
            label="Returned"
            value={String(am.returnedForCorrection)}
            hint={ADMISSION_METRIC_HINTS.returnedForCorrection}
            title={ADMISSION_METRIC_DEFINITIONS.returnedForCorrection}
            icon={<RotateCcw />}
            tone="orange"
            onClick={() =>
              void router.navigate({
                to: "/staff/applications",
                search: { focus: "returned" },
              })
            }
          />
          <StatCard
            label="Submitted"
            value={String(am.submittedToUniversity)}
            hint={ADMISSION_METRIC_HINTS.submittedToUniversity}
            title={ADMISSION_METRIC_DEFINITIONS.submittedToUniversity}
            icon={<Send />}
            tone="blue"
            onClick={() =>
              void router.navigate({
                to: "/staff/applications",
                search: { focus: "submitted" },
              })
            }
          />
          <StatCard
            label="Offers"
            value={String(am.offersDecisionsReceived)}
            hint={ADMISSION_METRIC_HINTS.offersDecisionsReceived}
            title={ADMISSION_METRIC_DEFINITIONS.offersDecisionsReceived}
            icon={<ClipboardCheck />}
            tone="green"
            onClick={() =>
              void router.navigate({ to: "/staff/applications", search: { focus: "offers" } })
            }
          />
          <StatCard
            label="Deposit / CAS"
            value={String(am.depositCasPending)}
            hint={ADMISSION_METRIC_HINTS.depositCasPending}
            title={ADMISSION_METRIC_DEFINITIONS.depositCasPending}
            icon={<Landmark />}
            tone="yellow"
            onClick={() =>
              void router.navigate({
                to: "/staff/offers",
                search: { metric: "cas_confirmation_pending" },
              })
            }
          />
          <StatCard
            label="Visa in progress"
            value={String(am.visaInProgress)}
            hint={ADMISSION_METRIC_HINTS.visaInProgress}
            title={ADMISSION_METRIC_DEFINITIONS.visaInProgress}
            icon={<Plane />}
            tone="teal"
            onClick={() =>
              void router.navigate({
                to: "/staff/offers",
                search: { metric: "visa_in_progress", phase: "visa" },
              })
            }
          />
          <StatCard
            label="Overdue tasks"
            value={String(am.overdueTasks)}
            hint={ADMISSION_METRIC_HINTS.overdueTasks}
            title={ADMISSION_METRIC_DEFINITIONS.overdueTasks}
            icon={<Clock3 />}
            tone="amber"
            onClick={() => void router.navigate({ to: "/staff/tasks", search: { tab: "overdue" } })}
          />
          <StatCard
            label="Rejected"
            value={String(am.refusedRejected)}
            hint={ADMISSION_METRIC_HINTS.refusedRejected}
            title={ADMISSION_METRIC_DEFINITIONS.refusedRejected}
            icon={<XCircle />}
            tone="red"
            onClick={() =>
              void router.navigate({
                to: "/staff/offers",
                search: { metric: "decisions" },
              })
            }
          />
          <StatCard
            label="Action required"
            value={String(am.actionRequired)}
            hint={ADMISSION_METRIC_HINTS.actionRequired}
            title={ADMISSION_METRIC_DEFINITIONS.actionRequired}
            icon={<AlertCircle />}
            tone="red"
            onClick={() =>
              void router.navigate({ to: "/staff/applications", search: { focus: "action" } })
            }
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Assigned students"
              value={String(m.assignedStudents)}
              hint={COUNSELLOR_METRIC_HINTS.assignedStudents}
              title={COUNSELLOR_METRIC_DEFINITIONS.assignedStudents}
              icon={<Users />}
              tone="purple"
              onClick={() => {
                setKpiFilter(null);
                void router.navigate({ to: "/staff/students" });
              }}
            />
            <StatCard
              label="Action required"
              value={String(m.actionRequired ?? 0)}
              hint={COUNSELLOR_METRIC_HINTS.actionRequired}
              title={COUNSELLOR_METRIC_DEFINITIONS.actionRequired}
              icon={<AlertCircle />}
              tone="red"
              selected={kpiFilter === "action_required"}
              onClick={() => {
                setKpiFilter("action_required");
                scrollToAttention();
                void router.navigate({
                  to: "/staff/students",
                  search: { focus: "action_required" },
                });
              }}
            />
            <StatCard
              label="Awaiting assessment"
              value={String(m.awaitingInitialAssessment ?? 0)}
              hint={COUNSELLOR_METRIC_HINTS.awaitingInitialAssessment}
              title={COUNSELLOR_METRIC_DEFINITIONS.awaitingInitialAssessment}
              icon={<ClipboardCheck />}
              tone="amber"
              selected={kpiFilter === "awaiting_assessment"}
              onClick={() => {
                setKpiFilter("awaiting_assessment");
                scrollToAttention();
                void router.navigate({
                  to: "/staff/students",
                  search: { focus: "awaiting_assessment" },
                });
              }}
            />
            <StatCard
              label="Consent recorded"
              value={String(m.counsellingCompleted ?? 0)}
              hint={COUNSELLOR_METRIC_HINTS.counsellingCompleted}
              title={COUNSELLOR_METRIC_DEFINITIONS.counsellingCompleted}
              icon={<ClipboardCheck />}
              tone="green"
              selected={kpiFilter === "consent_recorded"}
              onClick={() => {
                setKpiFilter(null);
                void router.navigate({
                  to: "/staff/students",
                  search: { focus: "consent_recorded" },
                });
              }}
            />
            <StatCard
              label="Follow-ups due"
              value={String(m.followUpsDue ?? 0)}
              hint={COUNSELLOR_METRIC_HINTS.followUpsDue}
              title={COUNSELLOR_METRIC_DEFINITIONS.followUpsDue}
              icon={<Clock3 />}
              tone="orange"
              selected={kpiFilter === "follow_ups"}
              onClick={() => {
                setKpiFilter("follow_ups");
                scrollToAttention();
                void router.navigate({
                  to: "/staff/students",
                  search: { focus: "follow_ups" },
                });
              }}
            />
            <StatCard
              label="Awaiting response"
              value={String(m.awaitingResponse ?? 0)}
              hint={COUNSELLOR_METRIC_HINTS.awaitingResponse}
              title={COUNSELLOR_METRIC_DEFINITIONS.awaitingResponse}
              icon={<Hourglass />}
              tone="yellow"
              selected={kpiFilter === "awaiting_response"}
              onClick={() => {
                setKpiFilter("awaiting_response");
                scrollToAttention();
                void router.navigate({
                  to: "/staff/students",
                  search: { focus: "awaiting_response" },
                });
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatCard
              label="Applications"
              value={String(m.appsInProgress)}
              hint={COUNSELLOR_METRIC_HINTS.applicationsInProgress}
              title={COUNSELLOR_METRIC_DEFINITIONS.applicationsInProgress}
              icon={<FolderKanban />}
              tone="indigo"
              onClick={() => {
                setKpiFilter(null);
                void router.navigate({ to: "/staff/applications" });
              }}
            />
            {kpiFilter ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-xs text-navy/70"
                onClick={() => setKpiFilter(null)}
              >
                Clear KPI filter
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {isAdmission ? (
        <>
          {am?.pipeline ? (
            <Panel compact title="Application pipeline">
              <div className="grid gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  className="rounded-lg border border-border bg-white px-3 py-2.5 text-left transition-colors hover:border-royal/40"
                  onClick={() => void router.navigate({ to: "/staff/students" })}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                    Assigned
                  </span>
                  <b className="mt-1 block text-xl font-semibold text-navy">
                    {am.pipeline.assigned}
                  </b>
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-border bg-white px-3 py-2.5 text-left transition-colors hover:border-royal/40"
                  onClick={() =>
                    void router.navigate({
                      to: "/staff/applications",
                      search: { focus: "submitted" },
                    })
                  }
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                    Submitted
                  </span>
                  <b className="mt-1 block text-xl font-semibold text-navy">
                    {am.pipeline.submitted}
                  </b>
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-border bg-white px-3 py-2.5 text-left transition-colors hover:border-royal/40"
                  onClick={() =>
                    void router.navigate({
                      to: "/staff/applications",
                      search: { focus: "offers" },
                    })
                  }
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                    Offers
                  </span>
                  <b className="mt-1 block text-xl font-semibold text-navy">{am.pipeline.offers}</b>
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-border bg-white px-3 py-2.5 text-left transition-colors hover:border-royal/40"
                  onClick={() =>
                    void router.navigate({
                      to: "/staff/offers",
                      search: { metric: "visa_in_progress", phase: "visa" },
                    })
                  }
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                    Visa
                  </span>
                  <b className="mt-1 block text-xl font-semibold text-navy">{am.pipeline.visa}</b>
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-border bg-white px-3 py-2.5 text-left transition-colors hover:border-royal/40"
                  onClick={() =>
                    void router.navigate({
                      to: "/staff/offers",
                      search: { metric: "decisions" },
                    })
                  }
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                    Refused
                  </span>
                  <b className="mt-1 block text-xl font-semibold text-navy">
                    {am.pipeline.refused}
                  </b>
                </button>
              </div>
            </Panel>
          ) : null}

          <div id="wb-attention-panel">
            <Panel
              compact
              title="Needs my attention"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  {(am?.actionRequired ?? 0) > (data.needsAttention ?? []).length ? (
                    <span className="text-xs text-navy/65">
                      Showing {(data.needsAttention ?? []).length} of {am?.actionRequired}
                    </span>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <Link to="/staff/applications">Open applications</Link>
                  </Button>
                </div>
              }
            >
              {(data.needsAttention ?? []).length === 0 ? (
                <EmptyState title="Nothing needs attention" body="No open admission actions." />
              ) : (
                <ul className="divide-y divide-border">
                  {(data.needsAttention ?? []).map((item) => {
                    const actionLabel = item.primaryActionLabel ?? "Open record";
                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-navy">
                            {item.fullName}{" "}
                            <span className="font-normal text-navy/60">· {item.caseId}</span>
                          </p>
                          <p className="text-sm font-medium text-navy/90">{item.title}</p>
                          <p className="text-sm leading-snug text-navy/65 line-clamp-2">
                            {item.detail}
                          </p>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-xs text-navy/55">
                            <span>{attentionKindLabel(item.kind)}</span>
                            {item.urgencyGroup ? (
                              <span>{attentionUrgencyLabel(item.urgencyGroup)}</span>
                            ) : null}
                            {item.workflowStatus ? (
                              <span>Status: {item.workflowStatus}</span>
                            ) : null}
                            {item.at ? <span>Updated {fmtDate(item.at.slice(0, 10))}</span> : null}
                          </div>
                        </div>
                        <Button
                          asChild
                          size="sm"
                          variant="navy"
                          className="shrink-0 self-start sm:mt-0.5"
                        >
                          <Link
                            to="/staff/applications"
                            search={(() => {
                              const focus = admissionFocusForAttentionKind(item.kind);
                              return admissionAppsSearch({
                                ...(focus ? { focus } : {}),
                                applicationId: item.applicationId ?? null,
                                studentId: item.studentId,
                              });
                            })()}
                          >
                            {actionLabel}
                          </Link>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              compact
              title="Today's tasks"
              action={
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/staff/tasks">Add</Link>
                  </Button>
                  <Link
                    to="/staff/tasks"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    All tasks »
                  </Link>
                </div>
              }
            >
              {!data.todaysTasks.length ? (
                <EmptyState
                  title="No tasks due today"
                  body="Overdue and due-today admission tasks appear here."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link to="/staff/tasks">Open tasks</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {data.todaysTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-sm font-semibold text-navy",
                            t.priority === "overdue" && "text-danger",
                          )}
                        >
                          {t.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {t.studentName ?? "General"}
                          {" · "}
                          {t.priority === "overdue"
                            ? "Overdue"
                            : t.priority === "due_today"
                              ? "Due today"
                              : fmtDate(t.dueAt.slice(0, 10))}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="ghost">
                        {t.studentId ? (
                          <Link
                            to="/staff/students/$studentId"
                            params={{ studentId: t.studentId }}
                            search={{ tab: "overview" }}
                          >
                            Open
                          </Link>
                        ) : (
                          <Link to="/staff/tasks">Open</Link>
                        )}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              compact
              title="Today's appointments"
              action={
                <Link
                  to="/staff/appointments"
                  className="text-xs font-semibold text-royal hover:underline"
                >
                  All appointments »
                </Link>
              }
            >
              {!(data.todaysAppointments ?? []).length ? (
                <EmptyState
                  title="No appointments today"
                  body="Appointments scheduled for today (Pakistan time) appear here."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link to="/staff/appointments">Open appointments</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {(data.todaysAppointments ?? []).map((a) => (
                    <li
                      key={a.id}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">{a.studentName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {a.purpose}
                          {" · "}
                          {a.scheduledAt
                            ? new Date(a.scheduledAt).toLocaleTimeString("en-PK", {
                                timeZone: "Asia/Karachi",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                          {" · "}
                          {a.status}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/staff/appointments">Open</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              compact
              title="Upcoming deadlines"
              action={
                <Link
                  to="/staff/applications"
                  className="text-xs font-semibold text-royal hover:underline"
                >
                  Applications »
                </Link>
              }
            >
              {!data.upcomingDeadlines.length ? (
                <EmptyState
                  title="No upcoming deadlines"
                  body="Application deadlines within two weeks appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {data.upcomingDeadlines.slice(0, 8).map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 first:border-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">{d.label}</p>
                        <p className="text-xs text-muted-foreground">{d.studentName}</p>
                      </div>
                      <div className="shrink-0 text-right text-xs">
                        <p className="font-semibold text-navy">{fmtDate(d.deadline)}</p>
                        <p
                          className={cn(
                            d.daysLeft <= 3 ? "font-bold text-danger" : "text-muted-foreground",
                          )}
                        >
                          {d.daysLeft === 0 ? "Today" : `${d.daysLeft} days left`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              compact
              title="Documents awaiting review"
              action={
                <Link
                  to="/staff/documents"
                  search={{ tab: "pending" }}
                  className="text-xs font-semibold text-royal hover:underline"
                >
                  Documents »
                </Link>
              }
            >
              {!data.docsWaiting.length ? (
                <EmptyState
                  title="No documents waiting"
                  body="Pending and correction-needed uploads appear here."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {data.docsWaiting.slice(0, 8).map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">{d.studentName}</p>
                        <p className="text-xs text-muted-foreground">
                          {d.category} · {d.status}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link to="/staff/documents" search={{ tab: "pending" }}>
                          {d.status === "Needs Correction" ? "Follow up" : "Review"}
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            compact
            title="Recent application activity"
            action={
              <Link
                to="/staff/applications"
                className="text-xs font-semibold text-royal hover:underline"
              >
                All applications »
              </Link>
            }
          >
            {(data.recentActivity ?? data.assignedOverview).length === 0 ? (
              <EmptyState title="No applications yet" body="No applications yet." />
            ) : (
              <TableWrap compact>
                <thead>
                  <tr>
                    <th>Student / destination</th>
                    <th className="hidden md:table-cell">App stage</th>
                    <th>Next</th>
                    <th> </th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recentActivity ?? data.assignedOverview).map((s) => (
                    <tr key={`${s.id}-${s.destination}-${s.applicationId ?? ""}`}>
                      <td>
                        <div className="font-medium text-navy">{s.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.caseId ?? s.destination}
                          {s.lastActivity ? ` · ${fmtDate(s.lastActivity.slice(0, 10))}` : ""}
                        </div>
                      </td>
                      <td className="hidden text-xs md:table-cell">{s.stageLabel}</td>
                      <td className="max-w-[12rem] text-xs text-muted-foreground">
                        {s.nextActionLabel ?? "—"}
                      </td>
                      <td>
                        <Button asChild size="sm" variant="outline">
                          <Link
                            to="/staff/applications"
                            search={admissionAppsSearch({
                              applicationId: s.applicationId ?? null,
                              studentId: s.id,
                            })}
                          >
                            Open
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Panel>
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          <div id="wb-attention-panel" className="lg:col-span-3">
            <Panel
              compact
              title="Needs my attention"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-md border border-border p-0.5">
                    {(
                      [
                        ["all", "All"],
                        ["urgent", "Urgent"],
                        ["today", "Today"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className={cn(
                          "rounded px-2 py-1 text-[11px] font-semibold",
                          attentionFilter === key
                            ? "bg-navy text-white"
                            : "text-navy/65 hover:bg-navy/[0.04]",
                        )}
                        onClick={() => setAttentionFilter(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {(m.actionRequired ?? 0) > (data.needsAttention ?? []).length ? (
                    <span className="text-xs text-navy/65">
                      Showing {filteredAttention.length} of {m.actionRequired}
                    </span>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <Link
                      to="/staff/students"
                      search={
                        kpiFilter === "awaiting_assessment" ||
                        kpiFilter === "awaiting_response" ||
                        kpiFilter === "action_required" ||
                        kpiFilter === "follow_ups"
                          ? { focus: kpiFilter }
                          : kpiFilter === "consent_recorded"
                            ? { focus: "consent_recorded" }
                            : {}
                      }
                    >
                      Open directory
                    </Link>
                  </Button>
                </div>
              }
            >
              {filteredAttention.length === 0 ? (
                <EmptyState
                  title={
                    kpiFilter || attentionFilter !== "all"
                      ? "No matching items"
                      : "Nothing needs attention"
                  }
                  body={
                    kpiFilter || attentionFilter !== "all"
                      ? "Clear filters to see the full attention queue."
                      : "No open counsellor actions."
                  }
                  action={
                    kpiFilter || attentionFilter !== "all" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setKpiFilter(null);
                          setAttentionFilter("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {filteredAttention.map((item) => {
                    const actionLabel = item.primaryActionLabel ?? "Open";
                    const target = resolveAttentionOpenTarget({
                      kind: item.kind,
                      studentId: item.studentId,
                      profileTab: item.profileTab ?? null,
                    });
                    const urgencyTone =
                      item.urgencyGroup === "critical"
                        ? "bg-danger/15 text-danger"
                        : item.urgencyGroup === "high"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-navy/[0.06] text-navy/70";
                    const studentTab = (item.profileTab ?? "assessment") as ProfileTabId;
                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                                urgencyTone,
                              )}
                            >
                              {attentionUrgencyLabel(item.urgencyGroup ?? "normal")}
                            </span>
                            <span className="text-[11px] text-navy/50">
                              {attentionKindLabel(item.kind)}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-navy">{item.title}</p>
                          <p className="text-xs text-navy/70">
                            {item.fullName}
                            <span className="text-navy/45"> · {item.caseId}</span>
                          </p>
                          <p className="text-xs leading-snug text-navy/55 line-clamp-2">
                            {item.detail}
                          </p>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-navy/45">
                            {item.workflowStatus ? <span>{item.workflowStatus}</span> : null}
                            {item.at ? <span>Updated {fmtDate(item.at.slice(0, 10))}</span> : null}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-1.5 self-start sm:self-center">
                          <Button asChild size="sm" variant="outline">
                            <Link
                              to="/staff/students/$studentId"
                              params={{ studentId: item.studentId }}
                              search={{ tab: studentTab }}
                            >
                              Open
                            </Link>
                          </Button>
                          <Button asChild size="sm" variant="navy">
                            {target.to === "/staff/tasks" ? (
                              <Link to="/staff/tasks">{actionLabel}</Link>
                            ) : (
                              <Link
                                to="/staff/students/$studentId"
                                params={{ studentId: item.studentId }}
                                search={{ tab: (target.search?.tab ?? studentTab) as ProfileTabId }}
                              >
                                {actionLabel}
                              </Link>
                            )}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <Panel
              compact
              title="Follow-ups due"
              action={
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/staff/tasks">Add</Link>
                  </Button>
                  <Link
                    to="/staff/tasks"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    All tasks »
                  </Link>
                </div>
              }
            >
              {!data.todaysTasks.length ? (
                <EmptyState
                  title="No follow-ups due"
                  body="Overdue and due-today tasks for your desk appear here."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link to="/staff/tasks">Open tasks</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {data.todaysTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-sm font-semibold text-navy",
                            t.priority === "overdue" && "text-danger",
                          )}
                        >
                          {t.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {t.studentName ?? "General"}
                          {" · "}
                          {t.priority === "overdue"
                            ? "Overdue"
                            : t.priority === "due_today"
                              ? "Due today"
                              : fmtDate(t.dueAt.slice(0, 10))}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="ghost">
                        {t.studentId ? (
                          <Link
                            to="/staff/students/$studentId"
                            params={{ studentId: t.studentId }}
                            search={{ tab: "overview" }}
                          >
                            Open
                          </Link>
                        ) : (
                          <Link to="/staff/tasks">Open</Link>
                        )}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              compact
              title="Recent cases"
              action={
                <div className="flex items-center gap-2">
                  <Link
                    to="/staff/activity"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    Audit log »
                  </Link>
                  <Link
                    to="/staff/students"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    All students »
                  </Link>
                </div>
              }
            >
              {filteredRecentCases.length === 0 ? (
                <EmptyState
                  title={kpiFilter ? "No matching cases" : "No assigned students"}
                  body={
                    kpiFilter
                      ? "Clear the KPI filter to see recent assigned cases."
                      : "Students appear here once Front Desk assigns them to your desk."
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {filteredRecentCases.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.caseId ?? s.destination}
                          {s.lastActivity ? ` · ${fmtDate(s.lastActivity.slice(0, 10))}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-navy/60">
                          {s.nextActionLabel ?? s.stageLabel}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to="/staff/students/$studentId"
                          params={{ studentId: s.id }}
                          search={{ tab: "assessment" }}
                        >
                          Open
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}

      {(data.docsWaiting.length > 0 || (!isAdmission && data.upcomingDeadlines.length > 0)) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {data.docsWaiting.length > 0 ? (
            <Panel
              title="Documents to review"
              action={
                <Link
                  to="/staff/documents"
                  className="text-xs font-semibold text-royal hover:underline"
                >
                  Documents »
                </Link>
              }
            >
              {reviewError ? (
                <div className="mb-3">
                  <ErrorState body={reviewError} />
                </div>
              ) : null}
              <ul className="space-y-3">
                {data.docsWaiting.slice(0, 5).map((d) => (
                  <li
                    key={d.id}
                    className="flex flex-col gap-2 border-t border-border/70 pt-3 first:border-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy">
                        {d.studentName} · {d.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Uploaded {fmtDate(d.uploaded)} · {d.status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to="/staff/students/$studentId"
                          params={{ studentId: d.studentId }}
                          search={{ tab: "documents" }}
                        >
                          Review
                        </Link>
                      </Button>
                      {!isAdmission ? (
                        <Button
                          size="sm"
                          variant="navy"
                          disabled={reviewM.isPending}
                          onClick={() => reviewM.mutate({ id: d.id, action: "Approved" })}
                        >
                          Approve
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {!isAdmission && data.upcomingDeadlines.length > 0 ? (
            <Panel title="Upcoming deadlines">
              <ul className="space-y-3">
                {data.upcomingDeadlines.slice(0, 5).map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 first:border-0 first:pt-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy">{d.label}</p>
                      <p className="text-xs text-muted-foreground">{d.studentName}</p>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      <p className="font-semibold text-navy">{fmtDate(d.deadline)}</p>
                      <p
                        className={cn(
                          d.daysLeft <= 3 ? "font-bold text-danger" : "text-muted-foreground",
                        )}
                      >
                        {d.daysLeft === 0 ? "Today" : `${d.daysLeft} days left`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      )}

      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Notifications</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            {notifQ.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading notifications…</p>
            ) : notifQ.isError ? (
              <div className="space-y-2">
                <p className="text-sm text-danger">Could not load notifications.</p>
                <Button size="sm" variant="outline" onClick={() => void notifQ.refetch()}>
                  Retry
                </Button>
              </div>
            ) : !(notifQ.data ?? []).length ? (
              <EmptyState
                title="No notifications"
                body={
                  isAdmission
                    ? "Handover, document, and decision alerts for your account appear here."
                    : "Assignment, fee, Admission, and document alerts for your account appear here."
                }
              />
            ) : (
              <ul className="space-y-2">
                {(notifQ.data ?? []).map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={cn(
                        "w-full rounded-md border border-border px-3 py-2.5 text-left transition-colors hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-ring",
                        !n.read && "border-navy/25 bg-navy/[0.03]",
                      )}
                      onClick={() => void openNotification(n)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-navy">{n.title}</p>
                        <span className="shrink-0 text-[11px] text-muted-foreground">{n.time}</span>
                      </div>
                      {n.body ? (
                        <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{n.body}</p>
                      ) : null}
                      <p className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                        {n.read ? "Read" : "Unread"}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </PortalPage>
  );
}
