import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, CircleDashed, AlertCircle } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  InlineFeedback,
  LoadingRows,
  Panel,
  StatCard,
  TableWrap,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addStudentNote,
  createStudentApplication,
  getAppointments,
  getSignupFeeStatus,
  getStudentJourneyTimeline,
  lookupConsultant,
  handoverToAdmission,
  recordCounsellingAgreement,
  requestFeeVerification,
  saveShortlistItem,
  saveStudentAssessment,
  updateAdmissionHandover,
} from "@/services";
import type { StudentProfileWorkspace } from "@/types/student-profile";
import {
  STUDENT_PROFILE_TABS,
  type AssessmentSaveInput,
  type ProfileTabId,
} from "@/types/student-profile";
import { cn } from "@/lib/utils";
import { SearchableSelect } from "@/components/portal/SearchableSelect";
import { StaffStudentDocumentsPanel } from "@/components/portal/StaffStudentDocumentsPanel";
import { CounsellingAssessmentFormA4 } from "@/components/portal/CounsellingAssessmentFormA4";
import { validateAssessmentForSave } from "@/lib/counsellor-handover-rules";
import { printAssessmentFormPdf } from "@/lib/registration-form-a4";
import {
  formatAdmissionHandoverStatusLabel,
  deriveAdmissionNextAction,
} from "@/lib/admission-workspace";
import {
  counsellorLifecycleProgressSteps,
  DEFAULT_ADMISSION_HANDOVER_SUMMARY,
  DEFAULT_FEE_VERIFICATION_SUMMARY,
  describeCounsellorConsentStatus,
  normalizeOptionalActionSummary,
  resolveCounsellorLifecycleNext,
} from "@/lib/counsellor-lifecycle-next";
import {
  assessmentChecklistProgress,
  assessmentStatusLabel,
  buildCounsellorAssessmentChecklist,
  type AssessmentSectionStatus,
} from "@/lib/counsellor-assessment-checklist";
import {
  COUNSELLOR_DESTINATIONS,
  COUNSELLOR_ELIGIBILITY,
  COUNSELLOR_FUNDING_SOURCES,
  COUNSELLOR_LANGUAGE_TESTS,
  COUNSELLOR_QUALIFICATIONS,
  COUNSELLOR_SEASONS,
  COUNSELLOR_STUDY_LEVELS,
  formatIntakeLabel,
  intakeYearOptions,
  parseIntakeSeasonYear,
  type IntakeSeason,
} from "@/lib/counsellor-form-options";
import { resolveCatalogOrOther } from "@/lib/intake-form-options";
import { displayAppointmentTimeUtc } from "@/lib/appointment-upcoming";
import { isLiveRecordId, resolveConsultantDisplayName } from "@/lib/live-display-names";

function assessmentSectionIcon(status: AssessmentSectionStatus) {
  switch (status) {
    case "completed":
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />;
    case "needs_review":
      return <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />;
    case "in_progress":
      return <CircleDashed className="h-4 w-4 shrink-0 text-royal" aria-hidden />;
    case "optional":
      return <Circle className="h-4 w-4 shrink-0 text-navy/30" aria-hidden />;
    default:
      return <Circle className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />;
  }
}

function scrollToAssessmentSection(anchor: string) {
  const el = document.getElementById(anchor);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

type Props = {
  workspace: StudentProfileWorkspace;
  tab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
  directoryTo?: "/staff/students" | "/admin/students";
  documentsQueueTo?: "/staff/documents" | "/admin/documents";
};

function Field({
  label,
  children,
  error,
  hint,
  optional = false,
}: {
  label: string;
  children: ReactNode;
  error?: string | null | undefined;
  hint?: string | null | undefined;
  optional?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 flex flex-wrap items-baseline gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span>{label}</span>
        {optional ? (
          <span className="font-normal normal-case tracking-normal text-navy/40">(optional)</span>
        ) : null}
      </span>
      {children}
      {hint && !error ? (
        <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-navy/50">
          {hint}
        </span>
      ) : null}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}

export function StudentProfileWorkspaceView({
  workspace,
  tab,
  onTabChange,
  directoryTo = "/staff/students",
  documentsQueueTo = "/staff/documents",
}: Props) {
  const queryClient = useQueryClient();
  const s = workspace.student;
  const [form, setForm] = useState<AssessmentSaveInput>(() => toForm(workspace.assessment));
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [appOpen, setAppOpen] = useState(false);
  const [shortOpen, setShortOpen] = useState(false);
  const [appForm, setAppForm] = useState({
    university: "",
    country: s.destination,
    program: "",
    intake: s.intake === "-" ? "" : s.intake,
    deadline: "",
  });
  const [handoverSummary, setHandoverSummary] = useState("");
  const [feeRequestSummary, setFeeRequestSummary] = useState("");
  const [showFeeNote, setShowFeeNote] = useState(false);
  const [showHandoverNote, setShowHandoverNote] = useState(false);
  const [lifecycleMsg, setLifecycleMsg] = useState<string | null>(null);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [consentChoice, setConsentChoice] = useState<boolean | null>(null);
  const [consentSummaryNote, setConsentSummaryNote] = useState("");
  const [consentEditing, setConsentEditing] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [consentMsg, setConsentMsg] = useState<string | null>(null);
  const [saveContinueAfter, setSaveContinueAfter] = useState(false);
  const [returnNote, setReturnNote] = useState("");
  const [returnOpen, setReturnOpen] = useState(false);
  const isAdmissionWorkbench =
    workspace.workbenchKind === "admission" || Boolean(workspace.canManageAdmissionHandover);
  const [editingAssessment, setEditingAssessment] = useState(
    () => workspace.canEdit && !workspace.assessment.assessedAt,
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof AssessmentSaveInput, string>>
  >({});
  const [showPrintAssessment, setShowPrintAssessment] = useState(false);
  const parsedIntake = parseIntakeSeasonYear(workspace.assessment.targetIntake);
  const [intakeSeason, setIntakeSeason] = useState<IntakeSeason | "">(parsedIntake.season);
  const [intakeYear, setIntakeYear] = useState<number | "">(parsedIntake.year);
  const [qualificationOther, setQualificationOther] = useState("");
  const [levelOther, setLevelOther] = useState("");
  const [countryOther, setCountryOther] = useState("");
  const [langOther, setLangOther] = useState("");
  const [fundingOther, setFundingOther] = useState("");
  const feeQ = useQuery({
    queryKey: ["officer", "signup-fee", s.id],
    queryFn: () => getSignupFeeStatus(s.id),
    staleTime: 30_000,
  });
  const [shortForm, setShortForm] = useState({
    universityName: "",
    programName: "",
    country: s.destination,
    suitabilityNote: "",
  });

  const baselineForm = useMemo(() => toForm(workspace.assessment), [workspace.assessment]);
  const assessmentDirty = useMemo(() => {
    if (!editingAssessment) return false;
    const intakeLabel = formatIntakeLabel(intakeSeason, intakeYear) || form.targetIntake;
    return (
      JSON.stringify({ ...form, targetIntake: intakeLabel }) !==
      JSON.stringify({ ...baselineForm, targetIntake: workspace.assessment.targetIntake })
    );
  }, [
    editingAssessment,
    form,
    intakeSeason,
    intakeYear,
    baselineForm,
    workspace.assessment.targetIntake,
  ]);

  useEffect(() => {
    setForm(toForm(workspace.assessment));
    const parsed = parseIntakeSeasonYear(workspace.assessment.targetIntake);
    setIntakeSeason(parsed.season);
    setIntakeYear(parsed.year);
    setFieldErrors({});
  }, [workspace.assessment]);

  useEffect(() => {
    if (!assessmentDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [assessmentDirty]);

  const invalidateProfile = async () => {
    await queryClient.invalidateQueries({ queryKey: ["officer", "student-profile", s.id] });
  };

  const invalidate = async () => {
    await invalidateProfile();
    await queryClient.invalidateQueries({ queryKey: ["officer", "dashboard"] });
    await queryClient.invalidateQueries({ queryKey: ["officer", "students-directory"] });
    await queryClient.invalidateQueries({ queryKey: ["applications"] });
  };

  const buildAssessmentPayload = (): AssessmentSaveInput | null => {
    const qual = catalogOrKeep(
      form.lastQualification,
      qualificationOther,
      COUNSELLOR_QUALIFICATIONS,
    );
    const level = catalogOrKeep(form.preferredLevel, levelOther, COUNSELLOR_STUDY_LEVELS);
    const country = catalogOrKeep(form.targetCountries, countryOther, COUNSELLOR_DESTINATIONS);
    const lang = catalogOrKeep(form.languageTest, langOther, COUNSELLOR_LANGUAGE_TESTS);
    const funding = catalogOrKeep(form.fundingSource, fundingOther, COUNSELLOR_FUNDING_SOURCES);
    if (!qual.ok) {
      setSaveMsg(qual.error);
      return null;
    }
    if (!level.ok) {
      setSaveMsg(level.error);
      return null;
    }
    if (!country.ok) {
      setSaveMsg(country.error);
      return null;
    }
    if (!lang.ok) {
      setSaveMsg(lang.error);
      return null;
    }
    if (!funding.ok) {
      setSaveMsg(funding.error);
      return null;
    }
    const intakeLabel = formatIntakeLabel(intakeSeason, intakeYear) || form.targetIntake.trim();
    return {
      ...form,
      lastQualification: qual.value,
      preferredLevel: level.value,
      targetCountries: country.value,
      languageTest: lang.value,
      fundingSource: funding.value,
      targetIntake: intakeLabel,
    };
  };

  const saveM = useMutation({
    mutationFn: (payload: AssessmentSaveInput) =>
      saveStudentAssessment(s.id, payload, workspace.assessment.updatedAt),
    onSuccess: async () => {
      const continueNext = saveContinueAfter;
      setSaveContinueAfter(false);
      setSaveMsg(
        continueNext ? "Assessment saved. Continue with the next section." : "Assessment saved.",
      );
      setFieldErrors({});
      await invalidateProfile();
      if (continueNext) {
        setEditingAssessment(true);
        window.setTimeout(() => {
          const nextIncomplete = document.querySelector<HTMLElement>(
            "[data-assess-incomplete='true']",
          );
          if (nextIncomplete?.id) {
            scrollToAssessmentSection(nextIncomplete.id);
            return;
          }
          scrollToAssessmentSection("assess-section-consent");
        }, 80);
      } else {
        setEditingAssessment(false);
      }
    },
    onError: (err) => {
      setSaveContinueAfter(false);
      setSaveMsg(portalErrorMessage(err, "Could not save assessment."));
    },
  });

  const feeStatus = feeQ.data?.fee?.status ?? null;
  const hasSavedAssessment = Boolean(workspace.assessment.assessedAt);
  const lifecycleSnap = feeQ.data?.lifecycle;
  const savedAgreement = lifecycleSnap?.agreement ?? null;
  const openFeeRequestStatus =
    lifecycleSnap?.feeRequest && ["open", "in_progress"].includes(lifecycleSnap.feeRequest.status)
      ? lifecycleSnap.feeRequest.status
      : null;
  const lifecycleInput = {
    hasSavedAssessment,
    hasConsent: Boolean(lifecycleSnap?.hasConsent),
    signupFeeStatus: feeStatus,
    openFeeRequestStatus,
    handoverStatus: lifecycleSnap?.handover?.status ?? null,
  };
  const nextStep = resolveCounsellorLifecycleNext(lifecycleInput);
  const progressSteps = counsellorLifecycleProgressSteps(lifecycleInput);
  const fieldsEditable = workspace.canEdit && editingAssessment;
  const assessmentChecklist = useMemo(
    () =>
      buildCounsellorAssessmentChecklist({
        form: {
          ...form,
          targetIntake: formatIntakeLabel(intakeSeason, intakeYear) || form.targetIntake,
        },
        studentName: s.name,
        studentCaseId: s.caseId,
        studentDestination: s.destination,
        studentProgram: s.program,
        shortlistCount: workspace.shortlist.length,
        hasConsent: Boolean(lifecycleSnap?.hasConsent),
        hasSavedAssessment,
        handoverStatus: lifecycleSnap?.handover?.status ?? null,
        assessmentDirty,
      }),
    [
      form,
      intakeSeason,
      intakeYear,
      s.name,
      s.caseId,
      s.destination,
      s.program,
      workspace.shortlist.length,
      lifecycleSnap?.hasConsent,
      lifecycleSnap?.handover?.status,
      hasSavedAssessment,
      assessmentDirty,
    ],
  );
  const assessmentProgress = useMemo(
    () => assessmentChecklistProgress(assessmentChecklist),
    [assessmentChecklist],
  );
  const incompleteAnchors = useMemo(() => {
    const set = new Set<string>();
    for (const section of assessmentChecklist) {
      if (section.status === "completed" || section.status === "optional") continue;
      set.add(section.anchor);
    }
    return set;
  }, [assessmentChecklist]);
  const formSectionsReadyForComplete = useMemo(() => {
    const required = assessmentChecklist.filter(
      (section) =>
        !["consent", "next_steps", "counsellor_summary"].includes(section.id) &&
        section.status !== "optional",
    );
    return required.every((section) => section.status === "completed");
  }, [assessmentChecklist]);
  const admissionNext = deriveAdmissionNextAction({
    stage: workspace.applications[0]?.status ?? "",
    handoverStatus: lifecycleSnap?.handover?.status ?? null,
    docsNeedingAttention: workspace.documents.some(
      (d) => d.status === "Pending Review" || d.status === "Needs Correction" || d.awaitingUpload,
    ),
    deadlineWarning: false,
  });

  const persistAssessment = (opts?: { continueNext?: boolean; complete?: boolean }) => {
    if (saveM.isPending) return;
    setSaveMsg(null);
    setFieldErrors({});
    const payload = buildAssessmentPayload();
    if (!payload) return;
    const check = validateAssessmentForSave(payload);
    if (!check.ok) {
      setSaveMsg(check.message);
      const next: Partial<Record<keyof AssessmentSaveInput, string>> = {};
      for (const key of check.missing) {
        if (key.includes("eligibility")) next.eligibility = check.message;
        if (key.includes("application")) next.applicationTarget = check.message;
      }
      if (!check.missing.length && check.message.toLowerCase().includes("eligibility")) {
        next.eligibility = check.message;
      }
      if (check.message.toLowerCase().includes("application target")) {
        next.applicationTarget = check.message;
      }
      setFieldErrors(next);
      if (next.eligibility) scrollToAssessmentSection("assess-section-eligibility");
      else if (next.applicationTarget) scrollToAssessmentSection("assess-section-career");
      return;
    }
    setSaveContinueAfter(Boolean(opts?.continueNext));
    if (opts?.complete) {
      setSaveMsg(null);
    }
    saveM.mutate({ ...payload, eligibility: check.eligibility });
  };

  const consentStatusLabel = describeCounsellorConsentStatus({
    hasConsent: Boolean(lifecycleSnap?.hasConsent),
    latestConsented: savedAgreement?.consented,
    draftChoice: consentChoice,
    editing: consentEditing,
  });

  const discardConsentEdits = () => {
    setConsentChoice(savedAgreement ? savedAgreement.consented : null);
    setConsentSummaryNote(savedAgreement?.summary ?? "");
    setConsentError(null);
    setConsentMsg(null);
    setConsentEditing(false);
  };

  const saveConsent = async () => {
    if (lifecycleBusy || !workspace.canEdit) return;
    if (consentChoice === null) {
      setConsentError("Select Yes or No before saving consent.");
      setConsentMsg(null);
      return;
    }
    try {
      setLifecycleBusy(true);
      setConsentError(null);
      setConsentMsg(null);
      await recordCounsellingAgreement({
        studentId: s.id,
        consented: consentChoice,
        consentLabel: "Counselling agreement / consent recorded",
        summary:
          consentSummaryNote.trim() ||
          (consentChoice
            ? "Counselling session consent recorded in portal."
            : "Student declined counselling agreement."),
        outcome: consentChoice
          ? "Proceed to assessment and fee verification"
          : "Consent declined — do not treat as accepted",
      });
      setConsentMsg(
        consentChoice ? "Consent saved." : "Decline recorded. Status is not Completed.",
      );
      setConsentEditing(false);
      setLifecycleMsg(null);
      await invalidateProfile();
      await feeQ.refetch();
    } catch (e) {
      setConsentError(portalErrorMessage(e, "Could not save consent."));
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handoverM = useMutation({
    mutationFn: (input: { action: "accept" | "return"; note?: string }) => {
      const handoverId = lifecycleSnap?.handover?.id;
      if (!handoverId) throw new Error("No handover record on this student.");
      return updateAdmissionHandover({
        handoverId,
        action: input.action,
        ...(input.note ? { note: input.note } : {}),
      });
    },
    onSuccess: async (_data, vars) => {
      setLifecycleMsg(
        vars.action === "accept"
          ? "Handover accepted. This file is now in your Admission workspace."
          : "Handover returned to the counsellor with your note.",
      );
      setReturnOpen(false);
      setReturnNote("");
      await invalidateProfile();
      await queryClient.invalidateQueries({ queryKey: ["officer", "admission-handovers"] });
      await queryClient.invalidateQueries({ queryKey: ["officer", "applications-pipeline"] });
      await queryClient.invalidateQueries({ queryKey: ["officer", "dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["officer", "signup-fee"] });
    },
    onError: (err) =>
      setLifecycleMsg(portalErrorMessage(err, "Could not update the counsellor handover.")),
  });

  const printAssessment = () => {
    if (!hasSavedAssessment) {
      setSaveMsg("Save the assessment before printing or downloading.");
      return;
    }
    if (assessmentDirty) {
      setSaveMsg(
        "Save assessment changes before downloading. The PDF uses the last saved version only.",
      );
      return;
    }
    setShowPrintAssessment(true);
    // Match Front Desk: set Save-as-PDF filename from case ID, then print.
    window.setTimeout(() => printAssessmentFormPdf(s.caseId), 40);
  };

  const noteM = useMutation({
    mutationFn: () => addStudentNote(s.id, noteBody),
    onSuccess: async () => {
      setNoteOpen(false);
      setNoteBody("");
      await invalidate();
    },
  });

  const appM = useMutation({
    mutationFn: () =>
      createStudentApplication({
        studentId: s.id,
        university: appForm.university,
        country: appForm.country,
        program: appForm.program,
        intake: appForm.intake,
        deadline: appForm.deadline,
      }),
    onSuccess: async () => {
      setAppOpen(false);
      setAppForm({
        university: "",
        country: s.destination,
        program: "",
        intake: s.intake === "-" ? "" : s.intake,
        deadline: "",
      });
      await invalidate();
      onTabChange("applications");
    },
  });

  const shortM = useMutation({
    mutationFn: () =>
      saveShortlistItem({
        studentId: s.id,
        ...shortForm,
      }),
    onSuccess: async () => {
      setShortOpen(false);
      setShortForm({
        universityName: "",
        programName: "",
        country: s.destination,
        suitabilityNote: "",
      });
      await invalidate();
    },
  });

  const docsLabel = useMemo(() => {
    if (!workspace.docsTotalCount) return "No documents";
    return `Docs ${workspace.docsApprovedCount}/${workspace.docsTotalCount} approved`;
  }, [workspace.docsApprovedCount, workspace.docsTotalCount]);

  const setField = <K extends keyof AssessmentSaveInput>(key: K, value: AssessmentSaveInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <div className="student-profile-no-print">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Counsellor workbench · Case {s.caseId}
            </p>
            <h1 className="font-display text-2xl font-semibold text-navy md:text-[1.75rem]">
              {s.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={s.stageLabel} />
              <span className="text-xs text-muted-foreground">{docsLabel}</span>
              <span className="text-xs text-muted-foreground">
                Updated {s.lastActivity ? s.lastActivity.slice(0, 10) : "—"}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Destination: {s.destination || "—"} · Programme: {s.program || "—"} · Intake:{" "}
              {s.intake} · Assigned: {s.consultantName}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={directoryTo}>Directory</Link>
            </Button>
            {workspace.canAddNote ? (
              <Button size="sm" variant="outline" onClick={() => setNoteOpen(true)}>
                + Add note
              </Button>
            ) : null}
            {workspace.canCreateApplication ? (
              <Button size="sm" variant="outline" onClick={() => setAppOpen(true)}>
                + Application
              </Button>
            ) : null}
          </div>
        </div>

        <Panel title="Next step">
          <div id="wb-lifecycle-panel" className="scroll-mt-6 space-y-4 text-sm">
            <ol className="flex flex-wrap gap-2">
              {progressSteps.map((step) => (
                <li
                  key={step.id}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs font-medium",
                    step.done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : step.current
                        ? "border-navy/30 bg-navy/5 text-navy"
                        : "border-border text-muted-foreground",
                  )}
                >
                  {step.done ? "✓ " : step.current ? "→ " : ""}
                  {step.label}
                </li>
              ))}
            </ol>

            <div className="rounded-md border border-border bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {nextStep.feeStatusLabel}
                {feeQ.isLoading ? " · Loading…" : null}
                {feeQ.data?.fee?.portalActivatedAt ? " · Portal activated" : null}
                {" · Consent: "}
                {feeQ.isLoading ? "…" : consentStatusLabel}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-navy">
                {nextStep.title}
              </h2>
              <p className="mt-1 text-muted-foreground">{nextStep.body}</p>

              {nextStep.primaryAction === "go_assessment" ? (
                <Button
                  className="mt-3"
                  size="sm"
                  variant="navy"
                  onClick={() => onTabChange("assessment")}
                >
                  {nextStep.primaryLabel}
                </Button>
              ) : null}

              {nextStep.primaryAction === "record_consent" ? (
                <Button
                  className="mt-3"
                  size="sm"
                  variant="navy"
                  disabled={!workspace.canEdit}
                  onClick={() => {
                    onTabChange("assessment");
                    window.setTimeout(() => {
                      setConsentEditing(true);
                      if (consentChoice === null && savedAgreement) {
                        setConsentChoice(savedAgreement.consented);
                        setConsentSummaryNote(savedAgreement.summary ?? "");
                      }
                      scrollToAssessmentSection("assess-section-consent");
                    }, 40);
                  }}
                >
                  {nextStep.primaryLabel}
                </Button>
              ) : null}

              {nextStep.primaryAction === "request_fee_verification" ? (
                <div className="mt-3 space-y-2">
                  {!workspace.canEdit ? (
                    <p className="text-xs text-muted-foreground">
                      Only the assigned counsellor can request fee verification.
                    </p>
                  ) : (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-auto px-0 text-xs text-muted-foreground"
                        onClick={() => setShowFeeNote((v) => !v)}
                      >
                        {showFeeNote ? "Hide optional note" : "Add optional note for Front Desk"}
                      </Button>
                      {showFeeNote ? (
                        <Textarea
                          placeholder="Optional note (leave blank if not needed)"
                          value={feeRequestSummary}
                          disabled={lifecycleBusy}
                          onChange={(e) => setFeeRequestSummary(e.target.value)}
                        />
                      ) : null}
                      <Button
                        size="sm"
                        variant="navy"
                        disabled={lifecycleBusy}
                        onClick={async () => {
                          try {
                            setLifecycleBusy(true);
                            setLifecycleMsg(null);
                            const result = await requestFeeVerification({
                              studentId: s.id,
                              summary: normalizeOptionalActionSummary(
                                feeRequestSummary,
                                DEFAULT_FEE_VERIFICATION_SUMMARY,
                              ),
                            });
                            if (!result?.ok || !result?.requestId) {
                              setLifecycleMsg(
                                "Request was not saved. Confirm assessment and consent first.",
                              );
                              return;
                            }
                            setLifecycleMsg(
                              result.message || "Sent to Front Desk for fee verification.",
                            );
                            setFeeRequestSummary("");
                            setShowFeeNote(false);
                            await feeQ.refetch();
                            await queryClient.invalidateQueries({
                              queryKey: ["front-desk", "fee-verification-requests"],
                            });
                          } catch (e) {
                            setLifecycleMsg(
                              portalErrorMessage(
                                e,
                                "Could not request fee verification. Save assessment and consent first.",
                              ),
                            );
                          } finally {
                            setLifecycleBusy(false);
                          }
                        }}
                      >
                        {lifecycleBusy ? "Sending…" : nextStep.primaryLabel}
                      </Button>
                    </>
                  )}
                </div>
              ) : null}

              {nextStep.primaryAction === "forward_admission" ? (
                <div className="mt-3 space-y-2">
                  {!workspace.canEdit ? (
                    <p className="text-xs text-muted-foreground">
                      Only the assigned counsellor can forward to Admission.
                    </p>
                  ) : (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-auto px-0 text-xs text-muted-foreground"
                        onClick={() => setShowHandoverNote((v) => !v)}
                      >
                        {showHandoverNote
                          ? "Hide optional note"
                          : "Add optional note for Admission"}
                      </Button>
                      {showHandoverNote ? (
                        <Textarea
                          placeholder="Optional note (leave blank if not needed)"
                          value={handoverSummary}
                          disabled={lifecycleBusy}
                          onChange={(e) => setHandoverSummary(e.target.value)}
                        />
                      ) : null}
                      <Button
                        size="sm"
                        variant="navy"
                        disabled={lifecycleBusy}
                        onClick={async () => {
                          try {
                            setLifecycleBusy(true);
                            setLifecycleMsg(null);
                            const result = await handoverToAdmission({
                              studentId: s.id,
                              summary: normalizeOptionalActionSummary(
                                handoverSummary,
                                DEFAULT_ADMISSION_HANDOVER_SUMMARY,
                              ),
                              checklist: {
                                assessmentComplete: true,
                                agreementRecorded: true,
                              },
                            });
                            if (result && "alreadySubmitted" in result && result.alreadySubmitted) {
                              setLifecycleMsg(
                                result.message ??
                                  "This student is already in the Admission Team queue.",
                              );
                            } else {
                              const warning =
                                result && "warning" in result && typeof result.warning === "string"
                                  ? result.warning
                                  : null;
                              setLifecycleMsg(
                                warning
                                  ? `Sent to Admission. Note: ${warning}`
                                  : "Sent to Admission — case is in the Admission Team queue.",
                              );
                              setHandoverSummary("");
                              setShowHandoverNote(false);
                            }
                            await invalidateProfile();
                            await feeQ.refetch();
                            await queryClient.invalidateQueries({
                              queryKey: ["officer", "students-directory"],
                            });
                            await queryClient.invalidateQueries({
                              queryKey: ["officer", "admission-handovers"],
                            });
                            await queryClient.invalidateQueries({
                              queryKey: ["officer", "dashboard"],
                            });
                            await queryClient.invalidateQueries({
                              queryKey: ["officer", "applications-pipeline"],
                            });
                          } catch (e) {
                            setLifecycleMsg(
                              portalErrorMessage(
                                e,
                                "Handover blocked. Confirm fee is verified/waived, assessment, and consent.",
                              ),
                            );
                          } finally {
                            setLifecycleBusy(false);
                          }
                        }}
                      >
                        {lifecycleBusy ? "Sending…" : nextStep.primaryLabel}
                      </Button>
                    </>
                  )}
                </div>
              ) : null}

              {lifecycleSnap?.handover ? (
                <details className="mt-3 text-xs text-muted-foreground" open>
                  <summary className="cursor-pointer font-medium text-navy">
                    Handover status:{" "}
                    {formatAdmissionHandoverStatusLabel(lifecycleSnap.handover.status)}
                  </summary>
                  <p className="mt-1">
                    Last update{" "}
                    {lifecycleSnap.handover.handedOverAt
                      ? fmtDate(lifecycleSnap.handover.handedOverAt.slice(0, 10))
                      : "—"}
                    .{" "}
                    {isAdmissionWorkbench
                      ? admissionNext.label
                      : "Admission Team owns the next decision."}
                  </p>
                </details>
              ) : null}

              {isAdmissionWorkbench &&
              workspace.canManageAdmissionHandover &&
              lifecycleSnap?.handover?.status === "submitted" ? (
                <div className="mt-3 space-y-2 rounded-md border border-royal/30 bg-royal/[0.04] p-3">
                  <p className="text-sm font-semibold text-navy">Incoming counsellor handover</p>
                  <p className="text-xs text-muted-foreground">
                    Accept to take ownership, or return with a clear note for the counsellor.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="navy"
                      disabled={handoverM.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Accept this handover and take admissions ownership for this student?",
                          )
                        ) {
                          handoverM.mutate({ action: "accept" });
                        }
                      }}
                    >
                      {handoverM.isPending ? "Saving…" : "Accept handover"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={handoverM.isPending}
                      onClick={() => setReturnOpen((v) => !v)}
                    >
                      Return with note
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link
                        to="/staff/applications"
                        search={{ focus: "handovers", studentId: s.id }}
                      >
                        Open applications queue
                      </Link>
                    </Button>
                  </div>
                  {returnOpen ? (
                    <div className="space-y-2 pt-1">
                      <Textarea
                        value={returnNote}
                        onChange={(e) => setReturnNote(e.target.value)}
                        placeholder="Explain what the counsellor must correct before re-forwarding…"
                        rows={3}
                        className="text-sm"
                      />
                      <Button
                        size="sm"
                        variant="navy"
                        disabled={handoverM.isPending || returnNote.trim().length < 5}
                        onClick={() =>
                          handoverM.mutate({ action: "return", note: returnNote.trim() })
                        }
                      >
                        Confirm return
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {lifecycleSnap?.feeRequest &&
              !["open", "in_progress"].includes(lifecycleSnap.feeRequest.status) ? (
                <details
                  className="mt-2 text-xs text-muted-foreground"
                  open={lifecycleSnap.feeRequest.status === "cancelled"}
                >
                  <summary className="cursor-pointer font-medium text-navy">
                    Fee request: {lifecycleSnap.feeRequest.status.replaceAll("_", " ")}
                    {lifecycleSnap.feeRequest.status === "cancelled" ? " — correction needed" : ""}
                  </summary>
                  <p className="mt-1">{lifecycleSnap.feeRequest.summary || "—"}</p>
                  {lifecycleSnap.feeRequest.status === "cancelled" ? (
                    <p className="mt-1 text-amber-800">
                      Front Desk or Finance returned this request. Review the note, then send a new
                      verification request when ready. Counsellors cannot mark fees verified.
                    </p>
                  ) : null}
                </details>
              ) : null}
            </div>

            {lifecycleMsg ? <p className="text-xs text-navy">{lifecycleMsg}</p> : null}
            {feeQ.isError ? (
              <p className="text-xs text-danger">
                Could not load fee status: {portalErrorMessage(feeQ.error)}. Retry refresh.
              </p>
            ) : null}
          </div>
        </Panel>

        <Tabs
          value={tab}
          onValueChange={(v) => onTabChange(v as ProfileTabId)}
          className="space-y-5"
        >
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-none border-b border-border bg-transparent p-0">
            {STUDENT_PROFILE_TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="rounded-none border-b-2 border-transparent px-3 py-2 data-[state=active]:border-royal data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {t.label}
                {t.id === "applications" ? (
                  <span className="ml-1.5 rounded bg-accent px-1.5 py-0.5 text-[0.65rem] font-semibold text-royal">
                    {workspace.appsSubmittedCount} submitted
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="assessment" className="space-y-5">
            <div className="grid gap-6 lg:grid-cols-[minmax(220px,260px)_minmax(0,1fr)] lg:items-start">
              <aside className="rounded-lg border border-border bg-card p-3 lg:sticky lg:top-4">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Assessment progress
                </p>
                <p className="mt-1 text-sm font-medium text-navy">
                  {assessmentProgress.completed} of {assessmentProgress.tracked} sections completed
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="gr-progress h-full rounded-full bg-royal"
                    style={{ width: `${assessmentProgress.percent}%` }}
                    aria-hidden
                  />
                </div>
                <ul className="mt-3 space-y-0.5">
                  {assessmentChecklist.map((section) => (
                    <li key={section.id}>
                      <button
                        type="button"
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-muted/60",
                          section.status === "needs_review" && "bg-amber-50/80",
                          section.status === "in_progress" && "bg-navy/5",
                        )}
                        onClick={() => scrollToAssessmentSection(section.anchor)}
                      >
                        {assessmentSectionIcon(section.status)}
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-navy">{section.title}</span>
                          <span className="block text-[0.7rem] text-muted-foreground">
                            {assessmentStatusLabel(section.status)}
                            {section.hint ? ` · ${section.hint}` : ""}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 grid gap-2 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-1">
                  <StatCard
                    variant="bare"
                    label="Eligibility outcome"
                    value={form.eligibility || "Not set"}
                  />
                  <StatCard
                    variant="bare"
                    label="Apps vs target"
                    value={`${workspace.appsSubmittedCount} / ${form.applicationTarget || 0}`}
                  />
                </div>
              </aside>

              <div className="space-y-4">
                <Panel compact title="1. Student Information">
                  <div
                    id="assess-section-student"
                    className="scroll-mt-6 grid gap-3 sm:grid-cols-2"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-student") ? "true" : undefined
                    }
                  >
                    <OverviewItem label="Student" value={s.name} />
                    <OverviewItem label="Case ID" value={s.caseId} />
                    <OverviewItem label="Programme interest" value={s.program || "—"} />
                    <OverviewItem label="Destination on file" value={s.destination || "—"} />
                    <OverviewItem label="Assigned counsellor" value={s.consultantName || "—"} />
                    <OverviewItem label="Stage" value={s.stageLabel || "—"} />
                  </div>
                </Panel>

                <Panel compact title="2. Academic Background">
                  <div
                    id="assess-section-academic"
                    className="scroll-mt-6 grid gap-3 sm:grid-cols-2"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-academic") ? "true" : undefined
                    }
                  >
                    <Field
                      label="Last qualification"
                      optional
                      hint="Highest completed qualification"
                    >
                      <CatalogOrCustom
                        value={form.lastQualification}
                        other={qualificationOther}
                        options={COUNSELLOR_QUALIFICATIONS}
                        disabled={!fieldsEditable}
                        onValue={(v) => setField("lastQualification", v)}
                        onOther={setQualificationOther}
                      />
                    </Field>
                    <Field label="Marks / CGPA" optional>
                      <Input
                        value={form.marksCgpa}
                        disabled={!fieldsEditable}
                        onChange={(e) => setField("marksCgpa", e.target.value)}
                      />
                    </Field>
                    <Field label="Education gap" optional hint="e.g. 1 year">
                      <Input
                        value={form.educationGap}
                        disabled={!fieldsEditable}
                        placeholder="e.g. 1 year"
                        onChange={(e) => setField("educationGap", e.target.value)}
                      />
                    </Field>
                    <Field label="Work experience (years)" optional>
                      <Input
                        value={form.workExperience}
                        disabled={!fieldsEditable}
                        onChange={(e) => setField("workExperience", e.target.value)}
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel compact title="3. Study Preferences">
                  <div
                    id="assess-section-study"
                    className="scroll-mt-6 grid gap-3 sm:grid-cols-2"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-study") ? "true" : undefined
                    }
                  >
                    <Field label="Study level" optional>
                      <CatalogOrCustom
                        value={form.preferredLevel}
                        other={levelOther}
                        options={COUNSELLOR_STUDY_LEVELS}
                        disabled={!fieldsEditable}
                        onValue={(v) => setField("preferredLevel", v)}
                        onOther={setLevelOther}
                      />
                    </Field>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:col-span-2">
                      <Field label="Intake season" optional>
                        <select
                          className="field-control w-full"
                          value={intakeSeason}
                          disabled={!fieldsEditable}
                          onChange={(e) => setIntakeSeason(e.target.value as IntakeSeason | "")}
                        >
                          <option value="">Season</option>
                          {COUNSELLOR_SEASONS.map((season) => (
                            <option key={season} value={season}>
                              {season}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Intake year" optional>
                        <select
                          className="field-control w-full"
                          value={intakeYear === "" ? "" : String(intakeYear)}
                          disabled={!fieldsEditable}
                          onChange={(e) =>
                            setIntakeYear(e.target.value ? Number(e.target.value) : "")
                          }
                        >
                          <option value="">Year</option>
                          {intakeYearOptions().map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    {(intakeSeason && intakeYear) || form.targetIntake ? (
                      <p className="text-xs text-muted-foreground sm:col-span-2">
                        Intake:{" "}
                        <span className="font-medium text-navy">
                          {formatIntakeLabel(intakeSeason, intakeYear) || form.targetIntake}
                        </span>
                      </p>
                    ) : null}
                  </div>
                </Panel>

                <Panel compact title="4. Career & Programme Assessment">
                  <div
                    id="assess-section-career"
                    className="scroll-mt-6 grid gap-3"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-career") ? "true" : undefined
                    }
                  >
                    <Field
                      label="Application target"
                      error={fieldErrors.applicationTarget ?? null}
                      hint="How many university applications you plan with this student"
                    >
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        value={form.applicationTarget}
                        disabled={!fieldsEditable}
                        onChange={(e) => {
                          setField("applicationTarget", Number(e.target.value) || 0);
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.applicationTarget;
                            return next;
                          });
                        }}
                      />
                    </Field>
                    <Field label="Study plan / counselling notes" optional>
                      <Textarea
                        value={form.studyPlan}
                        disabled={!fieldsEditable}
                        rows={3}
                        onChange={(e) => setField("studyPlan", e.target.value)}
                      />
                    </Field>
                    <Field label="Immediate next step" optional>
                      <Input
                        value={form.immediateNextStep}
                        disabled={!fieldsEditable}
                        onChange={(e) => setField("immediateNextStep", e.target.value)}
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel compact title="5. Destination & University Preferences">
                  <div
                    id="assess-section-destination"
                    className="scroll-mt-6 space-y-4"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-destination") ? "true" : undefined
                    }
                  >
                    <Field label="Preferred destination" optional>
                      <CatalogOrCustom
                        value={form.targetCountries}
                        other={countryOther}
                        options={COUNSELLOR_DESTINATIONS}
                        disabled={!fieldsEditable}
                        onValue={(v) => setField("targetCountries", v)}
                        onOther={setCountryOther}
                      />
                    </Field>
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          University shortlist
                        </p>
                        {workspace.canEdit ? (
                          <Button size="sm" variant="outline" onClick={() => setShortOpen(true)}>
                            Add shortlist item
                          </Button>
                        ) : null}
                      </div>
                      {!workspace.shortlist.length ? (
                        <EmptyState
                          title="No shortlist items yet"
                          body="Add universities and programmes you are considering with this student."
                        />
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                          {workspace.shortlist.map((item) => (
                            <div key={item.id} className="border-b border-border pb-3">
                              <p className="font-semibold text-navy">{item.universityName}</p>
                              <p className="text-sm text-muted-foreground">{item.programName}</p>
                              <p className="mt-2 text-xs text-navy">
                                {item.suitabilityNote || "—"}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>

                <Panel compact title="6. English Language Proficiency">
                  <div
                    id="assess-section-english"
                    className="scroll-mt-6 grid gap-3 sm:grid-cols-2"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-english") ? "true" : undefined
                    }
                  >
                    <Field label="English test" optional>
                      <CatalogOrCustom
                        value={form.languageTest}
                        other={langOther}
                        options={COUNSELLOR_LANGUAGE_TESTS}
                        disabled={!fieldsEditable}
                        onValue={(v) => {
                          setField("languageTest", v);
                          if (v === "Not taken yet") setField("languageScore", "");
                        }}
                        onOther={setLangOther}
                        searchable={false}
                      />
                    </Field>
                    <Field
                      label="Test score"
                      optional
                      hint={
                        form.languageTest === "Not taken yet"
                          ? "Disabled when test not taken"
                          : undefined
                      }
                    >
                      <Input
                        value={form.languageScore}
                        disabled={!fieldsEditable || form.languageTest === "Not taken yet"}
                        onChange={(e) => setField("languageScore", e.target.value)}
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel compact title="7. Financial Readiness">
                  <div
                    id="assess-section-financial"
                    className="scroll-mt-6 grid gap-3 sm:grid-cols-2"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-financial") ? "true" : undefined
                    }
                  >
                    <Field label="Annual budget" optional>
                      <Input
                        value={form.annualBudget}
                        disabled={!fieldsEditable}
                        placeholder="e.g. PKR 3–4 million"
                        onChange={(e) => setField("annualBudget", e.target.value)}
                      />
                    </Field>
                    <Field label="Funding source" optional>
                      <CatalogOrCustom
                        value={form.fundingSource}
                        other={fundingOther}
                        options={COUNSELLOR_FUNDING_SOURCES}
                        disabled={!fieldsEditable}
                        onValue={(v) => setField("fundingSource", v)}
                        onOther={setFundingOther}
                        searchable={false}
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel compact title="8. Counselling Assessment & Outcome">
                  <div
                    id="assess-section-eligibility"
                    className="scroll-mt-6 grid gap-3"
                    data-assess-incomplete={
                      incompleteAnchors.has("assess-section-eligibility") ? "true" : undefined
                    }
                  >
                    <Field
                      label="Eligibility outcome *"
                      error={fieldErrors.eligibility ?? null}
                      hint="Blank saves as Pending Review."
                    >
                      <select
                        className="field-control w-full"
                        value={form.eligibility}
                        disabled={!fieldsEditable}
                        onChange={(e) => {
                          setField("eligibility", e.target.value);
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.eligibility;
                            return next;
                          });
                        }}
                      >
                        <option value="">Select outcome (blank saves as Pending Review)</option>
                        {COUNSELLOR_ELIGIBILITY.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <dl className="grid gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">Saved outcome</dt>
                        <dd className="font-medium text-navy">
                          {workspace.assessment.eligibility || form.eligibility || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Assessment status</dt>
                        <dd className="font-medium text-navy">
                          {hasSavedAssessment
                            ? assessmentDirty
                              ? "Saved — unsaved edits"
                              : "Saved"
                            : editingAssessment
                              ? "Draft (not saved)"
                              : "Not started"}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-muted-foreground">Assessed by</dt>
                        <dd className="font-medium text-navy">
                          {workspace.assessment.assessedByName || "—"}
                          {workspace.assessment.assessedAt
                            ? ` (${fmtDate(workspace.assessment.assessedAt.slice(0, 10))})`
                            : ""}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </Panel>

                <Panel compact title="9. Student Consent">
                  <div
                    id="assess-section-consent"
                    className="scroll-mt-6 space-y-3 text-sm"
                    data-assess-incomplete={lifecycleSnap?.hasConsent ? undefined : "true"}
                  >
                    <p className="text-muted-foreground">
                      Record the student&apos;s consent and preferences.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-xs font-semibold",
                          consentStatusLabel === "Completed" &&
                            "border-emerald-200 bg-emerald-50 text-emerald-900",
                          consentStatusLabel === "Needs Review" &&
                            "border-amber-200 bg-amber-50 text-amber-900",
                          consentStatusLabel === "Partially Recorded" &&
                            "border-navy/20 bg-navy/5 text-navy",
                          consentStatusLabel === "Not Recorded" &&
                            "border-border bg-muted/40 text-muted-foreground",
                        )}
                      >
                        {consentStatusLabel}
                      </span>
                    </div>

                    {!consentEditing && savedAgreement ? (
                      <div className="rounded-md border border-border bg-white px-3 py-2 space-y-1.5">
                        <dl className="grid gap-1.5 sm:grid-cols-2">
                          <OverviewItem
                            label="Consent status"
                            value={savedAgreement.consented ? "Yes — agreed" : "No — declined"}
                          />
                          <OverviewItem
                            label="Recorded"
                            value={fmtDate(savedAgreement.createdAt.slice(0, 10))}
                          />
                          <OverviewItem
                            label="Agreement"
                            value={savedAgreement.consentLabel || "—"}
                          />
                          {savedAgreement.summary ? (
                            <OverviewItem label="Note" value={savedAgreement.summary} />
                          ) : null}
                        </dl>
                        {workspace.canEdit ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="mt-2"
                            onClick={() => {
                              setConsentChoice(savedAgreement.consented);
                              setConsentSummaryNote(savedAgreement.summary ?? "");
                              setConsentError(null);
                              setConsentMsg(null);
                              setConsentEditing(true);
                            }}
                          >
                            Edit Consent
                          </Button>
                        ) : null}
                      </div>
                    ) : null}

                    {(consentEditing || !savedAgreement) && workspace.canEdit ? (
                      <div className="space-y-3 rounded-md border border-border bg-white px-3 py-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Question 1 — Counselling agreement / consent
                          </p>
                          <p className="mt-1 text-navy">
                            Does the student agree to the counselling agreement?
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={consentChoice === true ? "navy" : "outline"}
                              className={cn(consentChoice === true && "ring-2 ring-navy/20")}
                              disabled={lifecycleBusy}
                              onClick={() => {
                                setConsentChoice(true);
                                setConsentError(null);
                              }}
                            >
                              Yes
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={consentChoice === false ? "outline" : "outline"}
                              className={cn(
                                consentChoice === false
                                  ? "border-danger/40 bg-danger/5 text-danger ring-2 ring-danger/15"
                                  : "text-muted-foreground",
                              )}
                              disabled={lifecycleBusy}
                              onClick={() => {
                                setConsentChoice(false);
                                setConsentError(null);
                              }}
                            >
                              No
                            </Button>
                          </div>
                          {consentChoice === null ? (
                            <p className="mt-1.5 text-xs text-amber-800">
                              Required — select Yes or No
                            </p>
                          ) : null}
                        </div>
                        <Field label="Session note" optional>
                          <Textarea
                            value={consentSummaryNote}
                            rows={2}
                            disabled={lifecycleBusy}
                            onChange={(e) => setConsentSummaryNote(e.target.value)}
                          />
                        </Field>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="navy"
                            disabled={lifecycleBusy}
                            onClick={() => void saveConsent()}
                          >
                            {lifecycleBusy ? "Saving…" : "Save Consent"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={lifecycleBusy}
                            onClick={discardConsentEdits}
                          >
                            {savedAgreement ? "Cancel" : "Discard Changes"}
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {!workspace.canEdit && !savedAgreement ? (
                      <p className="text-xs text-muted-foreground">
                        Only the assigned counsellor can record consent.
                      </p>
                    ) : null}

                    {consentError ? (
                      <InlineFeedback kind="err">{consentError}</InlineFeedback>
                    ) : null}
                    {consentMsg ? <InlineFeedback kind="ok">{consentMsg}</InlineFeedback> : null}
                  </div>
                </Panel>

                <Panel compact title="10. Counsellor Summary">
                  <div id="assess-section-summary" className="scroll-mt-6 grid gap-3">
                    <Field label="Study plan / findings" optional>
                      <Textarea
                        value={form.studyPlan}
                        disabled={!fieldsEditable}
                        rows={3}
                        onChange={(e) => setField("studyPlan", e.target.value)}
                      />
                    </Field>
                    <Field label="Recommended next steps" optional>
                      <Input
                        value={form.immediateNextStep}
                        disabled={!fieldsEditable}
                        onChange={(e) => setField("immediateNextStep", e.target.value)}
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel compact title="11. Next Steps & Handover">
                  <div className="space-y-2 text-sm">
                    <dl className="grid gap-2 text-sm sm:grid-cols-2">
                      <OverviewItem
                        label="Fee status"
                        value={(feeStatus ?? "—").replaceAll("_", " ")}
                      />
                      <OverviewItem
                        label="Handover"
                        value={
                          lifecycleSnap?.handover
                            ? formatAdmissionHandoverStatusLabel(lifecycleSnap.handover.status)
                            : "Not submitted"
                        }
                      />
                    </dl>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => scrollToAssessmentSection("wb-lifecycle-panel")}
                    >
                      Open workflow actions
                    </Button>
                  </div>
                </Panel>

                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
                  {workspace.canEdit && editingAssessment ? (
                    <>
                      <Button
                        variant="navy"
                        size="sm"
                        disabled={saveM.isPending}
                        onClick={() =>
                          persistAssessment({
                            complete: formSectionsReadyForComplete && !hasSavedAssessment,
                          })
                        }
                      >
                        {saveM.isPending
                          ? "Saving…"
                          : hasSavedAssessment
                            ? "Update Assessment"
                            : formSectionsReadyForComplete
                              ? "Complete Assessment"
                              : "Save Draft"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={saveM.isPending}
                        onClick={() => persistAssessment({ continueNext: true })}
                      >
                        Save &amp; Continue
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={saveM.isPending || !assessmentDirty}
                        onClick={() => {
                          setForm(toForm(workspace.assessment));
                          const parsed = parseIntakeSeasonYear(workspace.assessment.targetIntake);
                          setIntakeSeason(parsed.season);
                          setIntakeYear(parsed.year);
                          setEditingAssessment(
                            Boolean(workspace.canEdit && !workspace.assessment.assessedAt),
                          );
                          setSaveMsg(null);
                          setFieldErrors({});
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : null}
                  {workspace.canEdit && !editingAssessment ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingAssessment(true);
                        setSaveMsg(null);
                      }}
                    >
                      Edit Assessment
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasSavedAssessment || assessmentDirty}
                    onClick={printAssessment}
                    title={
                      assessmentDirty
                        ? "Save assessment changes before printing"
                        : hasSavedAssessment
                          ? "Print or save as PDF (enable Background graphics for full colour)"
                          : "Save the assessment first"
                    }
                  >
                    Print / Download PDF
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => scrollToAssessmentSection("wb-lifecycle-panel")}
                  >
                    Workflow actions
                  </Button>
                  {assessmentDirty ? (
                    <InlineFeedback kind="warn">
                      You have unsaved assessment changes.
                    </InlineFeedback>
                  ) : null}
                  {saveMsg ? (
                    <InlineFeedback
                      kind={
                        saveM.isError ||
                        saveMsg.toLowerCase().includes("missing") ||
                        saveMsg.toLowerCase().includes("overwrite") ||
                        saveMsg.toLowerCase().includes("before") ||
                        saveMsg.toLowerCase().includes("could not")
                          ? "err"
                          : "ok"
                      }
                    >
                      {saveMsg}
                    </InlineFeedback>
                  ) : null}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="overview">
            <Panel title="Overview">
              <dl className="grid gap-3 sm:grid-cols-2 text-sm">
                <OverviewItem label="Email" value={s.email} />
                <OverviewItem label="Phone" value={s.phone} />
                <OverviewItem label="City" value={s.city} />
                <OverviewItem label="Program interest" value={s.program} />
                <OverviewItem label="Destination" value={s.destination} />
                <OverviewItem label="Intake" value={s.intake} />
                <OverviewItem label="Stage" value={s.stageLabel} />
                <OverviewItem label="Consultant" value={s.consultantName} />
                <OverviewItem label="Last activity" value={fmtDate(s.lastActivity)} />
                <OverviewItem
                  label="Next step"
                  value={workspace.assessment.immediateNextStep || "—"}
                />
              </dl>
            </Panel>
            <StudentAppointmentHistory studentId={s.id} />
            <StaffJourneyTimeline studentId={s.id} />
          </TabsContent>

          <TabsContent value="academic">
            <Panel title="Academic profile">
              <dl className="grid gap-3 sm:grid-cols-2 text-sm">
                <OverviewItem
                  label="Last qualification"
                  value={workspace.assessment.lastQualification || s.qualification}
                />
                <OverviewItem label="Institution" value={s.institution} />
                <OverviewItem
                  label="Marks / CGPA"
                  value={workspace.assessment.marksCgpa || s.grade}
                />
                <OverviewItem
                  label="Education gap"
                  value={workspace.assessment.educationGap || "—"}
                />
                <OverviewItem
                  label="Work experience"
                  value={workspace.assessment.workExperience || "—"}
                />
                <OverviewItem
                  label="Preferred level"
                  value={workspace.assessment.preferredLevel || s.studyLevel}
                />
                <OverviewItem
                  label="Language"
                  value={workspace.assessment.languageScore || s.englishTest}
                />
                <OverviewItem label="Funding" value={workspace.assessment.fundingSource || "—"} />
              </dl>
            </Panel>
          </TabsContent>

          <TabsContent value="documents">
            <StaffStudentDocumentsPanel
              studentId={s.id}
              documents={workspace.documents}
              documentsQueueTo={documentsQueueTo}
              canUpload={workspace.canAddNote}
            />
          </TabsContent>

          <TabsContent value="applications">
            <Panel title="Applications">
              {!workspace.applications.length ? (
                <EmptyState
                  title="No applications yet"
                  body="Use New application to create a draft."
                />
              ) : (
                <TableWrap>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>University</th>
                      <th>Program</th>
                      <th>Intake</th>
                      <th>Deadline</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspace.applications.map((a) => (
                      <tr key={a.id}>
                        <td>{a.id}</td>
                        <td className="font-medium text-navy">{a.university}</td>
                        <td>{a.program}</td>
                        <td>{a.intake}</td>
                        <td>{fmtDate(a.deadline)}</td>
                        <td>
                          <StatusBadge status={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="offers-visa">
            <Panel title="Offers and visa">
              {!workspace.offersVisa.length ? (
                <EmptyState
                  title="No offer or visa records"
                  body="Offer/CAS/visa tracking appears here when records exist for this student."
                />
              ) : (
                <TableWrap>
                  <thead>
                    <tr>
                      <th>University</th>
                      <th>Offer type</th>
                      <th>Conditions</th>
                      <th>Status</th>
                      <th>Deadline</th>
                      <th>Deposit</th>
                      <th>CAS/I-20</th>
                      <th>Visa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspace.offersVisa.map((o) => (
                      <tr key={o.id}>
                        <td className="font-medium text-navy">{o.university}</td>
                        <td>{o.offerType}</td>
                        <td>{o.conditionsSummary}</td>
                        <td>{o.status}</td>
                        <td>{fmtDate(o.acceptDeadline)}</td>
                        <td>{o.depositStatus}</td>
                        <td>{o.casI20Status}</td>
                        <td>{o.visaStage}</td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="notes">
            <Panel
              title="Internal notes"
              action={
                workspace.canAddNote ? (
                  <Button size="sm" variant="outline" onClick={() => setNoteOpen(true)}>
                    + Add note
                  </Button>
                ) : null
              }
            >
              {!workspace.notes.length ? (
                <EmptyState title="No notes yet" />
              ) : (
                <ul className="space-y-4">
                  {workspace.notes.map((n) => (
                    <li
                      key={n.id}
                      className="border-t border-border/70 pt-3 first:border-0 first:pt-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {n.authorName} · {fmtDate(n.createdAt.slice(0, 10))}
                          {n.pinned ? " · Pinned" : ""}
                        </p>
                      </div>
                      <p className="mt-1 text-sm text-navy whitespace-pre-wrap">{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>
        </Tabs>

        <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add note</DialogTitle>
            </DialogHeader>
            <Textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Internal note (staff only)"
            />
            {noteM.isError ? <ErrorState body={portalErrorMessage(noteM.error)} /> : null}
            <DialogFooter>
              <Button variant="outline" onClick={() => setNoteOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="navy"
                disabled={noteM.isPending || noteBody.trim().length < 2}
                onClick={() => noteM.mutate()}
              >
                {noteM.isPending ? "Saving..." : "Save note"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={appOpen} onOpenChange={setAppOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New application</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              {(
                [
                  ["university", "University"],
                  ["program", "Program"],
                  ["country", "Country"],
                  ["intake", "Intake"],
                  ["deadline", "Deadline (YYYY-MM-DD)"],
                ] as const
              ).map(([key, label]) => (
                <Input
                  key={key}
                  placeholder={label}
                  aria-label={label}
                  value={appForm[key]}
                  onChange={(e) => setAppForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              ))}
              {appM.isError ? <ErrorState body={portalErrorMessage(appM.error)} /> : null}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAppOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="navy"
                disabled={
                  appM.isPending ||
                  !appForm.university.trim() ||
                  !appForm.program.trim() ||
                  !appForm.country.trim() ||
                  !appForm.intake.trim()
                }
                onClick={() => appM.mutate()}
              >
                {appM.isPending ? "Creating..." : "Create draft"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={shortOpen} onOpenChange={setShortOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add shortlist item</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <Input
                placeholder="University"
                value={shortForm.universityName}
                onChange={(e) => setShortForm((f) => ({ ...f, universityName: e.target.value }))}
              />
              <Input
                placeholder="Program"
                value={shortForm.programName}
                onChange={(e) => setShortForm((f) => ({ ...f, programName: e.target.value }))}
              />
              <Input
                placeholder="Country"
                value={shortForm.country}
                onChange={(e) => setShortForm((f) => ({ ...f, country: e.target.value }))}
              />
              <Textarea
                placeholder="Suitability note (counsellor-authored)"
                value={shortForm.suitabilityNote}
                onChange={(e) => setShortForm((f) => ({ ...f, suitabilityNote: e.target.value }))}
              />
              {shortM.isError ? <ErrorState body={portalErrorMessage(shortM.error)} /> : null}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShortOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="navy"
                disabled={
                  shortM.isPending ||
                  !shortForm.universityName.trim() ||
                  !shortForm.programName.trim()
                }
                onClick={() => shortM.mutate()}
              >
                {shortM.isPending ? "Saving..." : "Add to shortlist"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {hasSavedAssessment ? (
        <div
          id="counselling-assessment-print-host"
          className={cn(showPrintAssessment ? "mt-2" : "hidden")}
          aria-hidden={!showPrintAssessment}
        >
          <CounsellingAssessmentFormA4
            studentName={s.name}
            caseId={s.caseId}
            assessment={workspace.assessment}
          />
        </div>
      ) : null}

      <style>{`
      @media print {
        @page {
          size: A4 portrait;
          margin: 10mm 12mm;
        }
        html, body {
          background: #fff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        body * { visibility: hidden !important; }
        #counselling-assessment-print-host,
        #counselling-assessment-print-host * { visibility: visible !important; }
        .student-profile-no-print { display: none !important; }
        #counselling-assessment-print-host {
          display: block !important;
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        #counselling-assessment-print-host * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
      }
    `}</style>
    </>
  );
}

function StudentAppointmentHistory({ studentId }: { studentId: string }) {
  const apptsQ = useQuery({
    queryKey: ["officer", "student-appointments", studentId],
    queryFn: () => getAppointments(studentId),
    staleTime: 20_000,
  });
  const rows = [...(apptsQ.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Panel title="Appointment history" className="mt-4">
      <p className="mb-3 text-xs text-muted-foreground">
        Dates and times are shown in UTC. Cancelled, rescheduled, and completed slots stay in this
        history.
      </p>
      {apptsQ.isLoading ? (
        <LoadingRows rows={3} />
      ) : apptsQ.isError ? (
        <ErrorState
          body={portalErrorMessage(apptsQ.error, "Could not load appointment history.")}
          onRetry={() => void apptsQ.refetch()}
        />
      ) : !rows.length ? (
        <EmptyState
          title="No appointments"
          body="No counselling slots are recorded for this student yet."
        />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Consultant</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  {fmtDate(row.date)} · {displayAppointmentTimeUtc(row.time)}
                </td>
                <td className="font-medium text-navy">{row.type}</td>
                <td>
                  {resolveConsultantDisplayName({
                    consultantId: row.consultantId,
                    consultantName: row.consultantName,
                    demoLookupName: lookupConsultant(row.consultantId)?.name,
                    livePlane: isLiveRecordId(row.consultantId),
                  }) || "—"}
                </td>
                <td>
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </Panel>
  );
}

function StaffJourneyTimeline({ studentId }: { studentId: string }) {
  const timelineQ = useQuery({
    queryKey: ["officer", "student-timeline", studentId],
    queryFn: () => getStudentJourneyTimeline(studentId),
    staleTime: 20_000,
  });

  return (
    <Panel title="Journey timeline" className="mt-4">
      {timelineQ.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading timeline…</p>
      ) : timelineQ.isError ? (
        <p className="text-sm text-muted-foreground">
          {portalErrorMessage(timelineQ.error, "Timeline unavailable.")}
        </p>
      ) : !timelineQ.data?.items.length ? (
        <p className="text-sm text-muted-foreground">
          No persisted journey events yet for this student.
        </p>
      ) : (
        <ul className="space-y-3 text-sm">
          {timelineQ.data.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-2 border-t border-border/70 pt-2 first:border-0 first:pt-0"
            >
              <div>
                <p className="font-medium text-navy">{item.title}</p>
                {item.detail ? (
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                ) : null}
                {item.pendingAction ? (
                  <p className="text-xs text-royal">{item.pendingAction}</p>
                ) : null}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p className="font-semibold uppercase tracking-wide text-navy">{item.status}</p>
                <p>{item.at ? fmtDate(item.at) : "—"}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function OverviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="font-medium text-navy">{value || "—"}</dd>
    </div>
  );
}

function toForm(a: StudentProfileWorkspace["assessment"]): AssessmentSaveInput {
  return {
    eligibility: a.eligibility,
    languageTest: a.languageTest,
    languageScore: a.languageScore,
    annualBudget: a.annualBudget,
    fundingSource: a.fundingSource,
    applicationTarget: a.applicationTarget,
    lastQualification: a.lastQualification,
    marksCgpa: a.marksCgpa,
    educationGap: a.educationGap,
    workExperience: a.workExperience,
    preferredLevel: a.preferredLevel,
    targetCountries: a.targetCountries,
    targetIntake: a.targetIntake,
    studyPlan: a.studyPlan,
    immediateNextStep: a.immediateNextStep,
  };
}

function catalogOrKeep(
  selected: string,
  otherText: string,
  catalog: readonly string[],
): { ok: true; value: string } | { ok: false; error: string } {
  const value = selected.trim();
  if (!value) return { ok: true, value: "" };
  if ((catalog as readonly string[]).includes(value)) {
    if (value === "Other") return resolveCatalogOrOther("Other", otherText);
    return { ok: true, value };
  }
  // Preserve legacy free-text that is not in the catalog.
  return { ok: true, value };
}

function CatalogOrCustom({
  value,
  other,
  options,
  disabled,
  onValue,
  onOther,
  searchable = true,
}: {
  value: string;
  other: string;
  options: readonly string[];
  disabled?: boolean;
  onValue: (v: string) => void;
  onOther: (v: string) => void;
  searchable?: boolean;
}) {
  const inCatalog = (options as readonly string[]).includes(value);
  const selectValue = !value ? "" : inCatalog ? value : "Other";
  const showOther = selectValue === "Other";

  return (
    <div>
      {searchable ? (
        <SearchableSelect
          value={selectValue}
          options={options}
          disabled={Boolean(disabled)}
          placeholder="Select"
          onChange={(v) => {
            if (v === "Other") {
              onValue("Other");
            } else {
              onValue(v);
              onOther("");
            }
          }}
        />
      ) : (
        <select
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-sm"
          value={selectValue}
          disabled={disabled}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "Other") onValue("Other");
            else {
              onValue(v);
              onOther("");
            }
          }}
        >
          <option value="">Select</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}
      {showOther ? (
        <Input
          className="mt-2"
          value={inCatalog && value === "Other" ? other : inCatalog ? other : value}
          placeholder="Enter value"
          disabled={disabled}
          onChange={(e) => {
            onOther(e.target.value);
            if (value !== "Other") onValue("Other");
          }}
        />
      ) : null}
    </div>
  );
}
