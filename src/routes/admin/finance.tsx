import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  LiveBadge,
  PageHeader,
  PageLoadState,
  Panel,
  PortalPage,
  PermissionDenied,
  FilterToolbar,
  StatCard,
  TableWrap,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  claimUniversityFeePayment,
  createUniversityFeeObligation,
  exportSignupFeeQueue,
  exportUniversityFeeQueue,
  getSignupFeeProofUrl,
  listFeeDecisionHistory,
  listSignupFeeQueue,
  listUniversityFeeQueue,
  searchFinanceStudents,
  verifySignupFee,
  verifyUniversityFeePayment,
} from "@/services";
import { canEditModule } from "@/lib/business-permissions";
import { rolesAtLeastAdmin } from "@/lib/roles";
import type {
  SignupFeeStatusDb,
  UniversityFeeKindDb,
  UniversityFeeStatusDb,
} from "@/types/database";
import { downloadBase64File } from "@/lib/export-formats";
import { getAuthSession } from "@/lib/auth";
import { isSignupFeeVerified } from "@/lib/signup-fee-gate";
import type { SignupFeeLedgerStatusFilter } from "@/lib/signup-fee-ledger";
import { describeSignupFeeOperationalStatus } from "@/lib/signup-fee-voucher";
import { canVerifySignupFeeAction } from "@/lib/staff-business-access";
import { canVerifyUniversityFeePayment } from "@/lib/university-fee-auth";
import {
  FINANCE_SIGNUP_QUEUE_KEY,
  FINANCE_UNIVERSITY_QUEUE_KEY,
  useFinanceWorkspaceRealtime,
} from "@/lib/use-finance-workspace-realtime";
import { cn } from "@/lib/utils";

type SignupFeeQueueStatusFilter = SignupFeeLedgerStatusFilter;

export type FinanceModuleSearch = {
  feeId?: string;
  studentId?: string;
  ledger?: "signup" | "university";
};

export const Route = createFileRoute("/admin/finance")({
  validateSearch: (raw: Record<string, unknown>): FinanceModuleSearch => {
    const out: FinanceModuleSearch = {};
    const feeId = raw["feeId"];
    if (typeof feeId === "string" && feeId.trim()) out.feeId = feeId.trim();
    const studentId = raw["studentId"];
    if (typeof studentId === "string" && studentId.trim()) out.studentId = studentId.trim();
    const ledger = raw["ledger"];
    if (ledger === "signup" || ledger === "university") out.ledger = ledger;
    return out;
  },
  component: AdminFinance,
});

function AdminFinance() {
  const search = Route.useSearch();
  return (
    <FinanceModulePage
      {...(search.feeId ? { initialFeeId: search.feeId } : {})}
      {...(search.studentId ? { initialStudentId: search.studentId } : {})}
      {...(search.ledger ? { initialLedger: search.ledger } : {})}
    />
  );
}

type LedgerTab = "signup" | "university";
type UniStatusFilter = UniversityFeeStatusDb | "queue";

const FEE_KINDS: UniversityFeeKindDb[] = [
  "application_fee",
  "tuition",
  "offer_deposit",
  "visa_fee",
  "other",
];

const SIGNUP_STATUS_TABS: { id: SignupFeeQueueStatusFilter; label: string }[] = [
  { id: "claimed", label: "Review payment" },
  { id: "unpaid", label: "Voucher unpaid" },
  { id: "verified", label: "Verified" },
  { id: "rejected", label: "Rejected" },
  { id: "waived", label: "Waived" },
  { id: "pending", label: "All open" },
  { id: "all", label: "All" },
];

/** Shared fees workspace — also mounted at `/staff/finance` for specialty desks. */
export function FinanceModulePage(props?: {
  initialFeeId?: string;
  initialStudentId?: string;
  initialLedger?: LedgerTab;
}) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onStaffDesk = pathname.startsWith("/staff/");
  const liveStatus = useFinanceWorkspaceRealtime(true);
  const sessionQ = useQuery({
    queryKey: ["auth", "session", "finance-desk"],
    queryFn: () => getAuthSession(),
    staleTime: 60_000,
  });
  const canVerifySignup = canVerifySignupFeeAction({
    appRole: sessionQ.data?.role ?? "consultant",
    businessRole: sessionQ.data?.businessRole ?? null,
  });
  const canVerifyUniversity = canVerifyUniversityFeePayment({
    appRole: sessionQ.data?.role ?? "consultant",
    businessRole: sessionQ.data?.businessRole ?? null,
  });
  const canMutateUniversityFees =
    rolesAtLeastAdmin(sessionQ.data?.role ?? "consultant") ||
    canEditModule(sessionQ.data?.businessRole ?? null, "fees_payments");
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>(() => {
    if (props?.initialLedger) return props.initialLedger;
    return onStaffDesk ? "university" : "signup";
  });
  const [admissionDefaultApplied, setAdmissionDefaultApplied] = useState(
    Boolean(props?.initialLedger),
  );

  useEffect(() => {
    if (admissionDefaultApplied || !sessionQ.data || !onStaffDesk) return;
    if (!canVerifySignup) {
      setLedgerTab("university");
    }
    setAdmissionDefaultApplied(true);
  }, [admissionDefaultApplied, canVerifySignup, onStaffDesk, sessionQ.data]);
  const [signupStatus, setSignupStatus] = useState<SignupFeeQueueStatusFilter>("claimed");
  const [signupSearch, setSignupSearch] = useState(props?.initialStudentId ?? "");
  const [signupSearchApplied, setSignupSearchApplied] = useState(props?.initialStudentId ?? "");
  const [signupOffset, setSignupOffset] = useState(0);
  const signupPageSize = 50;
  const [reviewFeeId, setReviewFeeId] = useState<string | null>(props?.initialFeeId ?? null);
  const [uniStudentFilter] = useState(props?.initialStudentId?.trim() || "");
  const [uniSearch, setUniSearch] = useState("");
  const [uniKind, setUniKind] = useState<UniversityFeeKindDb | "">("");
  const [uniFrom, setUniFrom] = useState("");
  const [uniTo, setUniTo] = useState("");
  const [uniReference, setUniReference] = useState("");
  const [uniNotes, setUniNotes] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [studentHits, setStudentHits] = useState<
    Array<{ id: string; name: string; caseId: string }>
  >([]);
  const [highlightObligationId] = useState(props?.initialFeeId ?? null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofPreviewMsg, setProofPreviewMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<UniStatusFilter>("queue");
  const [msg, setMsg] = useState<string | null>(null);
  const [signupNotes, setSignupNotes] = useState("");
  const [confirmSignup, setConfirmSignup] = useState<{
    studentId: string;
    feeId: string;
    action: "verify" | "waive" | "reject";
    label: string;
    amountLabel: string;
    status: string;
  } | null>(null);
  const [createForm, setCreateForm] = useState({
    studentId: props?.initialStudentId ?? "",
    amount: "",
    kind: "application_fee" as UniversityFeeKindDb,
    label: "",
    currency: "PKR",
    applicationId: "",
    offerId: "",
  });
  const [claimForm, setClaimForm] = useState({
    obligationId: "",
    paymentMethod: "",
    referenceReceipt: "",
    evidenceNotes: "",
  });

  const uniFilters = useMemo(() => {
    const next: {
      status?: UniversityFeeStatusDb;
      studentId?: string;
      kind?: UniversityFeeKindDb;
      search?: string;
      from?: string;
      to?: string;
      reference?: string;
    } = {};
    if (statusFilter !== "queue") next.status = statusFilter;
    if (uniStudentFilter) next.studentId = uniStudentFilter;
    if (uniKind) next.kind = uniKind;
    if (uniSearch.trim()) next.search = uniSearch.trim();
    if (uniFrom) next.from = uniFrom;
    if (uniTo) next.to = uniTo;
    if (uniReference.trim()) next.reference = uniReference.trim();
    return next;
  }, [statusFilter, uniStudentFilter, uniKind, uniSearch, uniFrom, uniTo, uniReference]);

  const feesQ = useQuery({
    queryKey: [...FINANCE_UNIVERSITY_QUEUE_KEY, uniFilters],
    queryFn: () => listUniversityFeeQueue(uniFilters),
    staleTime: 15_000,
    enabled: ledgerTab === "university",
  });

  const signupQ = useQuery({
    queryKey: [
      ...FINANCE_SIGNUP_QUEUE_KEY,
      signupStatus,
      signupSearchApplied,
      signupOffset,
      signupPageSize,
    ],
    queryFn: () => {
      const filters: Parameters<typeof listSignupFeeQueue>[0] = {
        status: signupStatus,
        limit: signupPageSize,
        offset: signupOffset,
      };
      if (signupSearchApplied) filters.search = signupSearchApplied;
      return listSignupFeeQueue(filters);
    },
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    enabled: ledgerTab === "signup",
  });

  const invalidateUni = async () => {
    await queryClient.invalidateQueries({ queryKey: [...FINANCE_UNIVERSITY_QUEUE_KEY] });
  };

  const invalidateSignup = async () => {
    await queryClient.invalidateQueries({ queryKey: [...FINANCE_SIGNUP_QUEUE_KEY] });
  };

  const createM = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof createUniversityFeeObligation>[0] = {
        studentId: createForm.studentId.trim(),
        amount: Number(createForm.amount),
        kind: createForm.kind,
        label: createForm.label.trim() || createForm.kind,
        currency: createForm.currency.trim() || "PKR",
      };
      const applicationId = createForm.applicationId.trim();
      const offerId = createForm.offerId.trim();
      if (applicationId) payload.applicationId = applicationId;
      if (offerId) payload.offerId = offerId;
      return createUniversityFeeObligation(payload);
    },
    onSuccess: async () => {
      setMsg("University fee obligation created (separate from signup fees).");
      setCreateForm({
        studentId: "",
        amount: "",
        kind: "application_fee",
        label: "",
        currency: "PKR",
        applicationId: "",
        offerId: "",
      });
      await invalidateUni();
    },
    onError: (err) => setMsg(portalErrorMessage(err, "Could not create fee obligation.")),
  });

  const claimM = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof claimUniversityFeePayment>[0] = {
        obligationId: claimForm.obligationId.trim(),
      };
      const paymentMethod = claimForm.paymentMethod.trim();
      const referenceReceipt = claimForm.referenceReceipt.trim();
      if (paymentMethod) payload.paymentMethod = paymentMethod;
      if (referenceReceipt) payload.referenceReceipt = referenceReceipt;
      const evidenceNotes = claimForm.evidenceNotes.trim();
      if (evidenceNotes) payload.evidenceNotes = evidenceNotes;
      return claimUniversityFeePayment(payload);
    },
    onSuccess: async () => {
      setMsg("University payment claimed — still pending Accounts verification.");
      setClaimForm({
        obligationId: "",
        paymentMethod: "",
        referenceReceipt: "",
        evidenceNotes: "",
      });
      await invalidateUni();
    },
    onError: (err) => setMsg(portalErrorMessage(err, "Claim failed.")),
  });

  const verifyM = useMutation({
    mutationFn: (input: {
      obligationId: string;
      action: "verify" | "waive" | "reject";
      notes?: string;
    }) => verifyUniversityFeePayment(input),
    onSuccess: async (_data, vars) => {
      setMsg(`University fee ${vars.action} recorded with audit history.`);
      await invalidateUni();
    },
    onError: (err) => setMsg(portalErrorMessage(err, "Verification denied or failed.")),
  });

  const signupVerifyM = useMutation({
    mutationFn: (input: { studentId: string; action: "verify" | "waive" | "reject" }) =>
      verifySignupFee({
        studentId: input.studentId,
        action: input.action,
        activatePortal: input.action === "verify" || input.action === "waive",
        ...(signupNotes.trim() ? { notes: signupNotes.trim() } : {}),
      }),
    onSuccess: async (data, vars) => {
      const unchanged =
        data && typeof data === "object" && "unchanged" in data
          ? Boolean((data as { unchanged?: boolean }).unchanged)
          : false;
      const warn =
        data && typeof data === "object" && "requestSyncWarning" in data
          ? (data as { requestSyncWarning?: string | null }).requestSyncWarning
          : null;
      const serverMsg =
        data && typeof data === "object" && "message" in data
          ? String((data as { message?: string | null }).message ?? "")
          : "";
      setMsg(
        unchanged
          ? serverMsg || `Already ${vars.action}d — ledger refreshed.`
          : warn
            ? `Signup fee ${vars.action} recorded. ${warn}`
            : `Signup fee ${vars.action} recorded. Front Desk request closed when present. Claimed is never treated as verified.`,
      );
      setSignupNotes("");
      setConfirmSignup(null);
      setProofPreviewUrl(null);
      await invalidateSignup();
    },
    onError: (err) => {
      setConfirmSignup(null);
      setMsg(portalErrorMessage(err, "Signup fee verification denied or failed."));
      void invalidateSignup();
    },
  });

  const proofPreviewM = useMutation({
    mutationFn: (input: { feeId: string; studentId: string }) => getSignupFeeProofUrl(input),
    onSuccess: (res) => {
      setProofPreviewMsg(null);
      if (res?.mode === "signed_url" && res.url) {
        setProofPreviewUrl(res.url);
        return;
      }
      setProofPreviewMsg("No proof payload returned.");
    },
    onError: (err) => {
      setProofPreviewUrl(null);
      setProofPreviewMsg(portalErrorMessage(err, "Could not open payment proof."));
    },
  });

  useEffect(() => {
    setProofPreviewUrl(null);
    setProofPreviewMsg(null);
  }, [reviewFeeId]);

  const fees = feesQ.data?.fees ?? [];
  const signupRows = signupQ.data?.rows ?? [];
  const reviewRow = signupRows.find((r) => r.feeId === reviewFeeId) ?? signupRows[0] ?? null;
  const signupHistoryQ = useQuery({
    queryKey: ["finance", "fee-history", "signup", reviewRow?.feeId, reviewRow?.studentId],
    queryFn: () =>
      listFeeDecisionHistory({
        ledger: "signup",
        entityId: reviewRow?.feeId ?? "",
        studentId: reviewRow?.studentId ?? "",
      }),
    enabled: Boolean(reviewRow?.feeId && reviewRow?.studentId && ledgerTab === "signup"),
    staleTime: 15_000,
  });
  const [selectedUniversityFeeId, setSelectedUniversityFeeId] = useState<string | null>(
    highlightObligationId,
  );
  const selectedUniversityFee = fees.find((fee) => fee.id === selectedUniversityFeeId) ?? null;
  const universityHistoryQ = useQuery({
    queryKey: [
      "finance",
      "fee-history",
      "university",
      selectedUniversityFee?.id,
      selectedUniversityFee?.studentId,
    ],
    queryFn: () =>
      listFeeDecisionHistory({
        ledger: "university",
        entityId: selectedUniversityFee?.id ?? "",
        studentId: selectedUniversityFee?.studentId ?? "",
      }),
    enabled: Boolean(
      selectedUniversityFee?.id && selectedUniversityFee?.studentId && ledgerTab === "university",
    ),
    staleTime: 15_000,
  });

  const uniBlocked =
    feesQ.isError &&
    (/403|permission/i.test(portalErrorMessage(feesQ.error)) ||
      portalErrorMessage(feesQ.error).includes("403"));

  const financeTitle = "Fees & Payments";
  const bankingHref = onStaffDesk ? "/staff/banking" : "/admin/banking";
  const financeSubtitle =
    onStaffDesk && !canVerifySignup
      ? "University / application fee obligations for Admission. Signup/intake verification stays with Accounts. Office ledger is under Banking & Finance."
      : onStaffDesk
        ? "Signup fee proofs and university fee ledgers. Verify only through the trusted Accounts RPC — claimed is never verified. Office ledger is under Banking & Finance."
        : "Signup-fee payment proofs and university fee ledgers. Verify only through the trusted Accounts RPC — claimed is never verified. Office ledger is under Banking & Finance.";
  const signupAccountsOnly =
    onStaffDesk && !canVerifySignup && ledgerTab === "signup" && signupQ.isError;

  if (ledgerTab === "signup" && signupQ.isLoading && !signupQ.data) {
    return (
      <PageLoadState title={financeTitle} subtitle={financeSubtitle}>
        <LoadingRows rows={8} />
      </PageLoadState>
    );
  }
  if (ledgerTab === "university" && feesQ.isLoading && !feesQ.data) {
    return (
      <PageLoadState title={financeTitle} subtitle={financeSubtitle}>
        <LoadingRows rows={8} />
      </PageLoadState>
    );
  }
  if (uniBlocked && signupQ.isError) {
    return (
      <PageLoadState title={financeTitle} subtitle={financeSubtitle}>
        <PermissionDenied body={portalErrorMessage(feesQ.error)} />
      </PageLoadState>
    );
  }

  const claimedCount = signupQ.data?.claimedCount ?? signupQ.data?.pendingCount ?? 0;
  const unpaidCount = signupQ.data?.unpaidCount ?? 0;
  const verifiedCount = signupQ.data?.verifiedCount ?? 0;
  const rejectedCount = signupQ.data?.rejectedCount ?? 0;
  const waivedCount = signupQ.data?.waivedCount ?? 0;
  const verifiedByCurrency = signupQ.data?.verifiedByCurrency ?? [];
  const verifiedTodayByCurrency = signupQ.data?.verifiedTodayByCurrency ?? [];
  const signupOutstanding = signupQ.data?.outstandingByCurrency ?? [];
  const universityOutstanding = feesQ.data?.outstandingByCurrency ?? [];
  const matchedCount = signupQ.data?.matchedCount ?? signupRows.length;
  const canPagePrev = signupOffset > 0;
  const canPageNext = signupOffset + signupPageSize < matchedCount;
  const lastSync = signupQ.data?.fetchedAt
    ? new Date(signupQ.data.fetchedAt).toLocaleTimeString()
    : null;
  const formatCash = (rows: { currency: string; total: number }[]) =>
    rows.length ? rows.map((r) => `${r.currency} ${r.total.toLocaleString()}`).join(" · ") : "—";
  const signupCountLabel = (value: number) =>
    signupQ.isError ? "—" : signupQ.isLoading && !signupQ.data ? "…" : String(value);
  const signupCashLabel = (rows: { currency: string; total: number }[]) =>
    signupQ.isError ? "—" : signupQ.isLoading && !signupQ.data ? "…" : formatCash(rows);

  function selectSignupStatus(next: SignupFeeQueueStatusFilter) {
    setLedgerTab("signup");
    setSignupStatus(next);
    setSignupOffset(0);
    setReviewFeeId(null);
  }

  return (
    <PortalPage>
      <PageHeader
        compact
        title={financeTitle}
        subtitle={financeSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" asChild>
              <Link to={bankingHref} search={{ tab: "statements" }}>
                Open Banking & Finance
              </Link>
            </Button>
            <LiveBadge status={liveStatus} lastSync={lastSync} />
          </div>
        }
      />

      {onStaffDesk && !canVerifySignup ? (
        <p
          className="rounded-md border border-royal/25 bg-navy/[0.03] px-3 py-2 text-sm text-navy"
          role="note"
        >
          Signup / intake fee verification is Accounts-only. Use{" "}
          <strong>University / application fees</strong> for admission obligations — verifying a
          university fee does not close signup coordination requests.
        </p>
      ) : null}

      {msg ? (
        <p
          className={cn(
            "rounded-md border px-3 py-2 text-sm",
            /denied|failed|error|already marked/i.test(msg)
              ? "border-danger/30 bg-danger-soft text-danger"
              : "border-emerald-200 bg-emerald-50 text-emerald-900",
          )}
          role="status"
        >
          {msg}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        <Button
          size="sm"
          variant={ledgerTab === "signup" ? "navy" : "outline"}
          onClick={() => setLedgerTab("signup")}
        >
          Signup / intake fees
        </Button>
        <Button
          size="sm"
          variant={ledgerTab === "university" ? "navy" : "outline"}
          onClick={() => setLedgerTab("university")}
        >
          University / application fees
        </Button>
      </div>

      {ledgerTab === "signup" ? (
        <>
          {signupAccountsOnly ? (
            <EmptyState
              title="Signup queue is Accounts-only"
              body="Your desk can track university / application fees. Signup/intake proof verification remains with Accounts & Finance."
              action={
                <Button size="sm" variant="navy" onClick={() => setLedgerTab("university")}>
                  Open university fees
                </Button>
              }
            />
          ) : null}
          {!signupAccountsOnly ? (
            <>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <StatCard
                  label="Awaiting review"
                  value={signupCountLabel(claimedCount)}
                  hint="Claimed proofs — actionable queue"
                  selected={signupStatus === "claimed"}
                  onClick={() => selectSignupStatus("claimed")}
                />
                <StatCard
                  label="Voucher unpaid"
                  value={signupCountLabel(unpaidCount)}
                  hint="Issued obligation, no proof yet"
                  selected={signupStatus === "unpaid"}
                  onClick={() => selectSignupStatus("unpaid")}
                />
                <StatCard
                  label="Verified"
                  value={signupCountLabel(verifiedCount)}
                  hint="Cash received — excludes waived"
                  selected={signupStatus === "verified"}
                  onClick={() => selectSignupStatus("verified")}
                />
                <StatCard
                  label="Rejected"
                  value={signupCountLabel(rejectedCount)}
                  hint="Needs Front Desk correction"
                  selected={signupStatus === "rejected"}
                  onClick={() => selectSignupStatus("rejected")}
                />
                <StatCard
                  label="Waived"
                  value={signupCountLabel(waivedCount)}
                  hint="Not counted as cash received"
                  selected={signupStatus === "waived"}
                  onClick={() => selectSignupStatus("waived")}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <StatCard
                  label="Verified cash (all time)"
                  value={signupCashLabel(verifiedByCurrency)}
                  hint="Sum of verified amounts by currency — no FX conversion"
                />
                <StatCard
                  label="Verified cash (today)"
                  value={signupCashLabel(verifiedTodayByCurrency)}
                  hint="Based on verified_at date (local midnight)"
                />
                <StatCard
                  label="Signup outstanding"
                  value={signupCashLabel(signupOutstanding)}
                  hint="Unpaid, claimed, and rejected amounts still open"
                />
              </div>

              <Panel
                compact
                title="Signup fee verification queue"
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={signupQ.isFetching}
                    onClick={() => void signupQ.refetch()}
                  >
                    {signupQ.isFetching ? "Refreshing…" : "Refresh"}
                  </Button>
                }
              >
                <p className="mb-3 text-sm text-navy/70">
                  Source of truth: <span className="font-medium">signup_fee_payments</span>.
                  Counsellor coordination requests do not replace payment status. Claimed is never
                  verified until you confirm below.
                </p>

                <div className="mb-3 flex flex-wrap gap-2">
                  {SIGNUP_STATUS_TABS.map((t) => (
                    <Button
                      key={t.id}
                      size="sm"
                      variant={signupStatus === t.id ? "navy" : "outline"}
                      onClick={() => {
                        setSignupStatus(t.id);
                        setSignupOffset(0);
                      }}
                    >
                      {t.label}
                    </Button>
                  ))}
                </div>

                <FilterToolbar className="mb-3">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-0 w-full flex-1 sm:min-w-[16rem]">
                      <Input
                        placeholder="Search student name, case ID, or receipt/reference"
                        value={signupSearch}
                        onChange={(e) => setSignupSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setSignupSearchApplied(signupSearch.trim());
                            setSignupOffset(0);
                          }
                        }}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSignupSearchApplied(signupSearch.trim());
                        setSignupOffset(0);
                      }}
                    >
                      Search
                    </Button>
                    {signupSearchApplied ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSignupSearch("");
                          setSignupSearchApplied("");
                          setSignupOffset(0);
                        }}
                      >
                        Clear
                      </Button>
                    ) : null}
                    {!signupQ.isError ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            void exportSignupFeeQueue({
                              status: signupStatus,
                              ...(signupSearchApplied ? { search: signupSearchApplied } : {}),
                              format: "csv",
                            })
                              .then((file) =>
                                downloadBase64File(
                                  file.fileName,
                                  file.mimeType,
                                  file.contentBase64,
                                ),
                              )
                              .catch((err) =>
                                setMsg(portalErrorMessage(err, "Signup fee export failed.")),
                              );
                          }}
                        >
                          Export CSV
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            void exportSignupFeeQueue({
                              status: signupStatus,
                              ...(signupSearchApplied ? { search: signupSearchApplied } : {}),
                              format: "xlsx",
                            })
                              .then((file) =>
                                downloadBase64File(
                                  file.fileName,
                                  file.mimeType,
                                  file.contentBase64,
                                ),
                              )
                              .catch((err) =>
                                setMsg(portalErrorMessage(err, "Signup fee export failed.")),
                              );
                          }}
                        >
                          Export Excel
                        </Button>
                      </>
                    ) : null}
                  </div>
                </FilterToolbar>

                <div className="mb-3">
                  <Textarea
                    placeholder="Notes required for reject / waive (optional for verify)"
                    value={signupNotes}
                    onChange={(e) => setSignupNotes(e.target.value)}
                  />
                </div>

                {confirmSignup ? (
                  <div className="mb-3 rounded border border-amber-300 bg-amber-50 px-3 py-3 text-sm">
                    <p className="font-medium text-navy">
                      Confirm {confirmSignup.action} for {confirmSignup.label}?
                    </p>
                    <dl className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                      <div>
                        <dt className="uppercase tracking-wide">Amount</dt>
                        <dd className="font-medium text-navy">{confirmSignup.amountLabel}</dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wide">Current status</dt>
                        <dd className="font-medium text-navy capitalize">
                          {confirmSignup.status.replaceAll("_", " ")}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Runs the trusted verify RPC (not a direct table edit). Closes open Front Desk
                      coordination requests. Reject/waive require notes above.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="navy"
                        disabled={signupVerifyM.isPending}
                        onClick={() => {
                          setMsg(null);
                          signupVerifyM.mutate({
                            studentId: confirmSignup.studentId,
                            action: confirmSignup.action,
                          });
                        }}
                      >
                        {signupVerifyM.isPending ? "Saving…" : `Confirm ${confirmSignup.action}`}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={signupVerifyM.isPending}
                        onClick={() => setConfirmSignup(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}

                {signupQ.isLoading && !signupQ.data ? (
                  <p className="text-sm text-muted-foreground">Loading signup fee ledger…</p>
                ) : signupQ.isError ? (
                  <div className="space-y-2">
                    <p className="text-sm text-danger">
                      Unable to load signup fees. This is an error, not an empty ledger. Retry.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {portalErrorMessage(signupQ.error)}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void signupQ.refetch()}
                    >
                      Retry
                    </Button>
                  </div>
                ) : !signupRows.length ? (
                  <EmptyState
                    title={
                      signupStatus === "claimed"
                        ? "No payment proofs awaiting review"
                        : signupStatus === "unpaid"
                          ? "No unpaid vouchers"
                          : "No matching signup fee records"
                    }
                    body="Adjust filters or search. Verified, rejected, and waived history remains under those tabs."
                  />
                ) : (
                  <>
                    <TableWrap>
                      <thead>
                        <tr>
                          <th>Student / voucher</th>
                          <th>Amount</th>
                          <th>Proof / claim</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {signupRows.map((row) => {
                          const stillOpen = !isSignupFeeVerified(row.status as SignupFeeStatusDb);
                          const actionable =
                            stillOpen && (row.status === "unpaid" || row.status === "claimed");
                          const ops = describeSignupFeeOperationalStatus(row.status);
                          const selected = (reviewFeeId ?? reviewRow?.feeId) === row.feeId;
                          return (
                            <tr
                              key={row.feeId}
                              className={cn(
                                "border-b border-border/60 align-top",
                                selected && "bg-navy/[0.03]",
                              )}
                            >
                              <td className="px-3 py-2">
                                <div className="font-medium text-navy">
                                  {row.studentName ?? row.studentId.slice(0, 8)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  Case {row.caseId || "—"}
                                </div>
                                <div className="mt-0.5 font-mono text-[11px] text-navy/70">
                                  {row.voucherNumber}
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                {row.currency} {row.amount.toLocaleString()}
                              </td>
                              <td className="max-w-[14rem] px-3 py-2 text-xs text-muted-foreground">
                                {[
                                  row.paymentMethod,
                                  row.referenceReceipt ? `Txn: ${row.referenceReceipt}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ") || "No proof details yet"}
                                <div className="mt-1 text-[11px]">
                                  Updated {fmtDate(row.updatedAt.slice(0, 10))}
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <StatusBadge status={row.status} />
                                <div className="mt-1 text-[11px] text-muted-foreground">
                                  {ops.label}
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setReviewFeeId(row.feeId)}
                                  >
                                    Review payment
                                  </Button>
                                  {actionable && canVerifySignup ? (
                                    <>
                                      {row.status === "claimed" ? (
                                        <Button
                                          size="sm"
                                          variant="navy"
                                          disabled={signupVerifyM.isPending}
                                          onClick={() => {
                                            setMsg(null);
                                            setReviewFeeId(row.feeId);
                                            setConfirmSignup({
                                              studentId: row.studentId,
                                              feeId: row.feeId,
                                              action: "verify",
                                              label: row.caseId || row.studentName || "student",
                                              amountLabel: `${row.currency} ${row.amount.toLocaleString()}`,
                                              status: row.status,
                                            });
                                          }}
                                        >
                                          Verify
                                        </Button>
                                      ) : null}
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={
                                          signupVerifyM.isPending || signupNotes.trim().length < 3
                                        }
                                        onClick={() => {
                                          setMsg(null);
                                          setReviewFeeId(row.feeId);
                                          setConfirmSignup({
                                            studentId: row.studentId,
                                            feeId: row.feeId,
                                            action: "waive",
                                            label: row.caseId || row.studentName || "student",
                                            amountLabel: `${row.currency} ${row.amount.toLocaleString()}`,
                                            status: row.status,
                                          });
                                        }}
                                      >
                                        Waive
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={
                                          signupVerifyM.isPending || signupNotes.trim().length < 3
                                        }
                                        onClick={() => {
                                          setMsg(null);
                                          setReviewFeeId(row.feeId);
                                          setConfirmSignup({
                                            studentId: row.studentId,
                                            feeId: row.feeId,
                                            action: "reject",
                                            label: row.caseId || row.studentName || "student",
                                            amountLabel: `${row.currency} ${row.amount.toLocaleString()}`,
                                            status: row.status,
                                          });
                                        }}
                                      >
                                        Reject
                                      </Button>
                                    </>
                                  ) : null}
                                  {actionable && !canVerifySignup ? (
                                    <span className="text-xs text-muted-foreground">
                                      Accounts verifies signup fees
                                    </span>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </TableWrap>

                    {reviewRow ? (
                      <div className="mt-4 rounded-md border border-border bg-muted/20 px-4 py-3 text-sm">
                        <p className="font-semibold text-navy">Review details</p>
                        <dl className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Student
                            </dt>
                            <dd className="font-medium text-navy">
                              {reviewRow.studentName || "—"} · {reviewRow.caseId || "—"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Voucher
                            </dt>
                            <dd className="font-mono text-navy">{reviewRow.voucherNumber}</dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Amount
                            </dt>
                            <dd className="font-medium text-navy">
                              {reviewRow.currency} {reviewRow.amount.toLocaleString()}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Payment method
                            </dt>
                            <dd>{reviewRow.paymentMethod || "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Transaction / reference
                            </dt>
                            <dd className="break-all">{reviewRow.referenceReceipt || "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Proof submitted
                            </dt>
                            <dd>{fmtDate(reviewRow.updatedAt.slice(0, 10))}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Decision remarks
                            </dt>
                            <dd>{reviewRow.notesDisplay || "—"}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Decision history
                            </dt>
                            <dd>
                              {signupHistoryQ.isLoading ? (
                                <span className="text-muted-foreground">Loading history…</span>
                              ) : signupHistoryQ.isError ? (
                                <span className="text-muted-foreground">
                                  {portalErrorMessage(
                                    signupHistoryQ.error,
                                    "Decision history unavailable.",
                                  )}
                                </span>
                              ) : !(signupHistoryQ.data?.events.length ?? 0) ? (
                                <span className="text-muted-foreground">
                                  No audit events recorded for this fee yet.
                                </span>
                              ) : (
                                <ul className="space-y-1 text-xs text-navy">
                                  {signupHistoryQ.data?.events.map((event) => (
                                    <li key={event.id}>
                                      {event.action} · {fmtDate(event.createdAt.slice(0, 10))}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Uploaded proof
                            </dt>
                            <dd>
                              {reviewRow.hasProofFile ? (
                                <div className="space-y-2">
                                  <p className="text-sm text-navy">
                                    {reviewRow.proofFileName || "Proof on file"}
                                    {reviewRow.proofUploadedAt
                                      ? ` · ${fmtDate(reviewRow.proofUploadedAt.slice(0, 10))}`
                                      : ""}
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={proofPreviewM.isPending}
                                      onClick={() =>
                                        proofPreviewM.mutate({
                                          feeId: reviewRow.feeId,
                                          studentId: reviewRow.studentId,
                                        })
                                      }
                                    >
                                      {proofPreviewM.isPending ? "Opening…" : "Open proof"}
                                    </Button>
                                  </div>
                                  {proofPreviewMsg ? (
                                    <p className="text-xs text-muted-foreground">
                                      {proofPreviewMsg}
                                    </p>
                                  ) : null}
                                  {proofPreviewUrl ? (
                                    <div className="overflow-hidden rounded border border-border bg-white">
                                      {reviewRow.proofMimeType?.startsWith("image/") ? (
                                        <img
                                          src={proofPreviewUrl}
                                          alt="Payment proof"
                                          className="max-h-80 w-full object-contain"
                                        />
                                      ) : (
                                        <iframe
                                          title="Payment proof"
                                          src={proofPreviewUrl}
                                          className="h-80 w-full"
                                        />
                                      )}
                                    </div>
                                  ) : null}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">
                                  No file uploaded — compare transaction reference with proof held
                                  by Front Desk.
                                </span>
                              )}
                            </dd>
                          </div>
                          {reviewRow.openRequestStatus ? (
                            <div className="sm:col-span-2">
                              <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                Related counsellor coordination (not payment truth)
                              </dt>
                              <dd className="text-muted-foreground">
                                {reviewRow.openRequestStatus}: {reviewRow.openRequestSummary || "—"}
                              </dd>
                            </div>
                          ) : null}
                        </dl>
                        <p className="mt-3 text-xs text-muted-foreground">
                          Decisions run only through verify_signup_fee_and_activate. Cancelled
                          counsellor coordination requests never appear in this claimed queue.
                        </p>
                      </div>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        Showing {signupRows.length} of {matchedCount} (offset {signupOffset})
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canPagePrev || signupQ.isFetching}
                          onClick={() => setSignupOffset((o) => Math.max(0, o - signupPageSize))}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canPageNext || signupQ.isFetching}
                          onClick={() => setSignupOffset((o) => o + signupPageSize)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </Panel>
            </>
          ) : null}
        </>
      ) : (
        <div>
          <PageHeader
            title="University fees"
            subtitle="Application, tuition, offer deposit and visa fee obligations — separate from signup fees. Verifying a university fee does not close signup coordination requests."
          />

          {uniStudentFilter ? (
            <p className="mb-3 rounded-md border border-royal/30 bg-royal/[0.04] px-3 py-2 text-sm text-navy">
              Filtered to student <span className="font-semibold">{uniStudentFilter}</span> from
              notification / deep-link.
            </p>
          ) : null}

          <div className="mb-4 grid gap-2 sm:grid-cols-2">
            <StatCard
              label="University outstanding"
              value={feesQ.isLoading && !feesQ.data ? "…" : formatCash(universityOutstanding)}
              hint="Due, claimed, and rejected amounts still open"
            />
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {(
              [
                ["queue", "Pending queue"],
                ["claimed", "Claimed"],
                ["due", "Due"],
                ["verified", "Verified"],
                ["waived", "Waived"],
                ["rejected", "Rejected"],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                variant={statusFilter === value ? "navy" : "outline"}
                onClick={() => setStatusFilter(value)}
              >
                {label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={feesQ.isFetching}
              onClick={() => void feesQ.refetch()}
            >
              {feesQ.isFetching ? "Refreshing…" : "Refresh"}
            </Button>
          </div>

          <FilterToolbar className="mb-4">
            <Input
              placeholder="Search student, case, label, or reference"
              value={uniSearch}
              onChange={(e) => setUniSearch(e.target.value)}
            />
            <select
              className="field-control"
              value={uniKind}
              onChange={(e) => setUniKind(e.target.value as UniversityFeeKindDb | "")}
            >
              <option value="">All kinds</option>
              {FEE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <Input type="date" value={uniFrom} onChange={(e) => setUniFrom(e.target.value)} />
            <Input type="date" value={uniTo} onChange={(e) => setUniTo(e.target.value)} />
            <Input
              placeholder="Reference"
              value={uniReference}
              onChange={(e) => setUniReference(e.target.value)}
            />
            {canMutateUniversityFees && !feesQ.isError ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void exportUniversityFeeQueue({ ...uniFilters, format: "csv" })
                      .then((file) =>
                        downloadBase64File(file.fileName, file.mimeType, file.contentBase64),
                      )
                      .catch((err) =>
                        setMsg(portalErrorMessage(err, "University fee export failed.")),
                      );
                  }}
                >
                  Export CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void exportUniversityFeeQueue({ ...uniFilters, format: "xlsx" })
                      .then((file) =>
                        downloadBase64File(file.fileName, file.mimeType, file.contentBase64),
                      )
                      .catch((err) =>
                        setMsg(portalErrorMessage(err, "University fee export failed.")),
                      );
                  }}
                >
                  Export Excel
                </Button>
              </>
            ) : null}
          </FilterToolbar>

          {canMutateUniversityFees && !feesQ.isError ? (
            <div className="mb-6 grid gap-4 lg:grid-cols-2">
              <Panel title="Create university fee obligation">
                <div className="grid gap-2 text-sm">
                  <Input
                    placeholder="Search student name or case ID"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={studentQuery.trim().length < 2}
                    onClick={() => {
                      void searchFinanceStudents(studentQuery.trim())
                        .then((res) => setStudentHits(res.students))
                        .catch((err) => setMsg(portalErrorMessage(err, "Student search failed.")));
                    }}
                  >
                    Find student
                  </Button>
                  {studentHits.length ? (
                    <select
                      className="field-control"
                      value={createForm.studentId}
                      onChange={(e) => setCreateForm((f) => ({ ...f, studentId: e.target.value }))}
                    >
                      <option value="">Select student</option>
                      {studentHits.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.caseId}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  {createForm.studentId ? (
                    <p className="text-xs text-muted-foreground">
                      Selected student {createForm.studentId}
                    </p>
                  ) : null}
                  <Input
                    placeholder="Amount"
                    type="number"
                    min={0}
                    value={createForm.amount}
                    onChange={(e) => setCreateForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                  <select
                    className="field-control"
                    value={createForm.kind}
                    onChange={(e) =>
                      setCreateForm((f) => ({ ...f, kind: e.target.value as UniversityFeeKindDb }))
                    }
                  >
                    {FEE_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <Input
                    placeholder="Label (optional)"
                    value={createForm.label}
                    onChange={(e) => setCreateForm((f) => ({ ...f, label: e.target.value }))}
                  />
                  <Input
                    placeholder="Currency"
                    value={createForm.currency}
                    onChange={(e) => setCreateForm((f) => ({ ...f, currency: e.target.value }))}
                  />
                  <Input
                    placeholder="Application ID (optional)"
                    value={createForm.applicationId}
                    onChange={(e) =>
                      setCreateForm((f) => ({ ...f, applicationId: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Offer ID (optional)"
                    value={createForm.offerId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, offerId: e.target.value }))}
                  />
                  <Button
                    size="sm"
                    variant="navy"
                    disabled={
                      !createForm.studentId.trim() || !createForm.amount || createM.isPending
                    }
                    onClick={() => {
                      setMsg(null);
                      createM.mutate();
                    }}
                  >
                    Create obligation
                  </Button>
                </div>
              </Panel>

              <Panel title="Claim university payment (not verified)">
                <div className="grid gap-2 text-sm">
                  <select
                    className="field-control"
                    value={claimForm.obligationId}
                    onChange={(e) => setClaimForm((f) => ({ ...f, obligationId: e.target.value }))}
                  >
                    <option value="">Select obligation from the queue</option>
                    {fees
                      .filter((fee) => fee.status === "due" || fee.status === "rejected")
                      .map((fee) => (
                        <option key={fee.id} value={fee.id}>
                          {(fee.studentName ?? fee.studentCaseId ?? "Student") + " · " + fee.label}
                        </option>
                      ))}
                  </select>
                  <Input
                    placeholder="Payment method"
                    value={claimForm.paymentMethod}
                    onChange={(e) => setClaimForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                  />
                  <Input
                    placeholder="Reference / receipt"
                    value={claimForm.referenceReceipt}
                    onChange={(e) =>
                      setClaimForm((f) => ({ ...f, referenceReceipt: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Evidence notes / remarks"
                    value={claimForm.evidenceNotes}
                    onChange={(e) => setClaimForm((f) => ({ ...f, evidenceNotes: e.target.value }))}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!claimForm.obligationId.trim() || claimM.isPending}
                    onClick={() => {
                      setMsg(null);
                      claimM.mutate();
                    }}
                  >
                    Mark claimed
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Claimed university payments stay unpaid until Accounts/Admin verifies.
                  </p>
                </div>
              </Panel>
            </div>
          ) : null}

          {canVerifyUniversity ? (
            <div className="mb-3">
              <Textarea
                placeholder="Notes required for university waive / reject (optional for verify)"
                value={uniNotes}
                onChange={(e) => setUniNotes(e.target.value)}
              />
            </div>
          ) : null}

          {feesQ.isLoading && !feesQ.data ? (
            <p className="text-sm text-muted-foreground">Loading university fee queue…</p>
          ) : feesQ.isError ? (
            <ErrorState
              body={portalErrorMessage(feesQ.error)}
              onRetry={() => void feesQ.refetch()}
            />
          ) : !fees.length ? (
            <EmptyState
              title="No university fee rows"
              body="Create an obligation or claim a payment to populate this ledger. Signup fees are on the Signup / intake tab."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Kind</th>
                  <th>Label</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>Due</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((fee) => (
                  <tr
                    key={fee.id}
                    className={
                      (highlightObligationId && fee.id === highlightObligationId) ||
                      fee.id === selectedUniversityFeeId
                        ? "bg-accent/50"
                        : undefined
                    }
                  >
                    <td className="font-medium text-navy">
                      {fee.studentName ?? fee.studentId.slice(0, 8)}
                      {fee.studentCaseId ? (
                        <span className="block text-xs text-muted-foreground">
                          {fee.studentCaseId}
                        </span>
                      ) : null}
                    </td>
                    <td>{fee.kind}</td>
                    <td>{fee.label}</td>
                    <td>
                      {fee.currency} {fee.amount.toLocaleString()}
                    </td>
                    <td>
                      <StatusBadge status={fee.status} />
                    </td>
                    <td className="max-w-[10rem] truncate text-xs">
                      {fee.referenceReceipt ?? fee.paymentMethod ?? "—"}
                    </td>
                    <td>{fee.dueDate ? fmtDate(fee.dueDate) : "—"}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {fee.status === "due" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setClaimForm({
                                obligationId: fee.id,
                                paymentMethod: fee.paymentMethod ?? "",
                                referenceReceipt: fee.referenceReceipt ?? "",
                                evidenceNotes: fee.evidenceNotes ?? "",
                              });
                            }}
                          >
                            Claim…
                          </Button>
                        ) : null}
                        {canVerifyUniversity && fee.status === "claimed" ? (
                          <>
                            <Button
                              size="sm"
                              variant="navy"
                              disabled={verifyM.isPending}
                              onClick={() => {
                                setMsg(null);
                                verifyM.mutate({ obligationId: fee.id, action: "verify" });
                              }}
                            >
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={verifyM.isPending || uniNotes.trim().length < 3}
                              onClick={() => {
                                setMsg(null);
                                verifyM.mutate({
                                  obligationId: fee.id,
                                  action: "reject",
                                  notes: uniNotes.trim(),
                                });
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                        {canVerifyUniversity &&
                        (fee.status === "due" ||
                          fee.status === "claimed" ||
                          fee.status === "rejected") ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={verifyM.isPending || uniNotes.trim().length < 3}
                            onClick={() => {
                              setMsg(null);
                              verifyM.mutate({
                                obligationId: fee.id,
                                action: "waive",
                                notes: uniNotes.trim(),
                              });
                            }}
                          >
                            Waive
                          </Button>
                        ) : null}
                        {!canVerifyUniversity &&
                        (fee.status === "claimed" || fee.status === "due") ? (
                          <span className="text-xs text-muted-foreground">
                            Accounts verifies university fees
                          </span>
                        ) : null}
                        {fee.verifiedAt ? (
                          <span className="text-xs text-muted-foreground">
                            {fmtDate(fee.verifiedAt)}
                          </span>
                        ) : null}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedUniversityFeeId(fee.id)}
                        >
                          History
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
          {selectedUniversityFee ? (
            <div className="mt-4 rounded-md border border-border bg-muted/20 px-4 py-3 text-sm">
              <p className="font-semibold text-navy">University fee decision history</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {selectedUniversityFee.studentName ?? selectedUniversityFee.studentId} ·{" "}
                {selectedUniversityFee.kind} · {selectedUniversityFee.status}
              </p>
              <p className="mt-2 text-sm">
                Remarks: {selectedUniversityFee.evidenceNotes?.trim() || "—"}
              </p>
              {universityHistoryQ.isLoading ? (
                <p className="mt-2 text-xs text-muted-foreground">Loading history…</p>
              ) : universityHistoryQ.isError ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {portalErrorMessage(universityHistoryQ.error, "Decision history unavailable.")}
                </p>
              ) : !(universityHistoryQ.data?.events.length ?? 0) ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  No audit events recorded for this obligation yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs text-navy">
                  {universityHistoryQ.data?.events.map((event) => (
                    <li key={event.id}>
                      {event.action} · {fmtDate(event.createdAt.slice(0, 10))}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      )}
    </PortalPage>
  );
}
