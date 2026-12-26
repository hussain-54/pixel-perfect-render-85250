import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  FilterToolbar,
  LoadingRows,
  PageHeader,
  PageLoadState,
  Panel,
  PermissionDenied,
  StatCard,
  StatGrid,
  TableWrap,
  PortalPage,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentSecurePreview } from "@/components/portal/DocumentSecurePreview";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { presentDocumentExpiry } from "@/lib/document-expiry-rules";
import { DOCUMENT_UPLOAD_MAX_BYTES } from "@/lib/document-storage";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  getDocumentChecklist,
  getDocumentInspection,
  getDocumentQueue,
  requestStudentDocument,
  reviewQueueDocument,
  uploadStudentDocument,
} from "@/services";
import { DOCUMENT_ALLOWED_MIME, validateDocumentUpload } from "@/lib/document-storage";
import {
  DOCUMENT_QUEUE_TABS,
  type DocumentQueueTab,
  type DocumentReviewAction,
} from "@/types/documents-queue";
import { cn } from "@/lib/utils";

const selectClass =
  "flex h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-navy";

export function DocumentsQueue(props?: {
  initialTab?: DocumentQueueTab;
  initialQ?: string;
  initialStudentId?: string;
  studentProfileTo?: "/staff/students/$studentId" | "/admin/students/$studentId";
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<DocumentQueueTab>(props?.initialTab ?? "pending");
  const [q, setQ] = useState(props?.initialQ ?? props?.initialStudentId ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [checklistStudentId, setChecklistStudentId] = useState("");
  const [noteMode, setNoteMode] = useState<Exclude<DocumentReviewAction, "approve"> | null>(null);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);
  const [uploadExpiresOn, setUploadExpiresOn] = useState("");
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const studentProfileTo = props?.studentProfileTo ?? "/staff/students/$studentId";
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<{
    studentId: string;
    documentId?: string;
    category: string;
  } | null>(null);

  const filters = useMemo(() => {
    const next: { tab: DocumentQueueTab; q?: string } = { tab };
    const trimmed = q.trim();
    if (trimmed) next.q = trimmed;
    return next;
  }, [q, tab]);

  const queueQ = useQuery({
    queryKey: ["officer", "documents-queue", filters],
    queryFn: () => getDocumentQueue(filters),
    staleTime: 20_000,
  });

  const inspectionQ = useQuery({
    queryKey: ["officer", "document-inspection", selectedId],
    queryFn: () => getDocumentInspection(selectedId!),
    enabled: Boolean(selectedId),
  });

  const checklistQ = useQuery({
    queryKey: ["officer", "document-checklist", checklistStudentId],
    queryFn: () => getDocumentChecklist(checklistStudentId),
    enabled: checklistOpen && Boolean(checklistStudentId),
  });

  useEffect(() => {
    const rows = queueQ.data?.rows ?? [];
    if (!rows.length) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !rows.some((row) => row.id === selectedId)) {
      setSelectedId(rows[0]!.id);
    }
  }, [queueQ.data, selectedId]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["officer", "documents-queue"] });
    await queryClient.invalidateQueries({ queryKey: ["officer", "document-inspection"] });
    await queryClient.invalidateQueries({ queryKey: ["officer", "document-checklist"] });
    await queryClient.invalidateQueries({ queryKey: ["officer", "dashboard"] });
    await queryClient.invalidateQueries({ queryKey: ["officer", "student-profile"] });
    await queryClient.invalidateQueries({ queryKey: ["documents"] });
  };

  const reviewM = useMutation({
    mutationFn: ({
      id,
      action,
      reason,
    }: {
      id: string;
      action: DocumentReviewAction;
      reason?: string;
    }) => reviewQueueDocument(id, action, reason),
    onSuccess: async () => {
      setActionError(null);
      setNote("");
      setNoteMode(null);
      await invalidate();
    },
    onError: (err) => setActionError(portalErrorMessage(err, "Review failed.")),
  });

  const requestM = useMutation({
    mutationFn: ({ studentId, category }: { studentId: string; category: string }) =>
      requestStudentDocument({
        studentId,
        category,
        idempotencyKey: `request-${studentId}-${category}`,
      }),
    onSuccess: async (result) => {
      setRequestMessage(
        result.duplicate
          ? `${result.document.category} is already on file for this student.`
          : `Requested ${result.document.category}. The student will see it as action required.`,
      );
      await invalidate();
    },
    onError: (err) => setRequestMessage(portalErrorMessage(err, "Request failed.")),
  });

  const uploadM = useMutation({
    mutationFn: async (file: File) => {
      const target = uploadTargetRef.current;
      if (!target) throw new Error("No document selected.");
      const validated = validateDocumentUpload({
        mimeType: file.type || "application/octet-stream",
        byteLength: file.size,
        fileName: file.name,
      });
      if (!validated.ok) throw new Error(validated.error);
      setUploadProgress(20);
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read the selected file."));
        reader.onload = () => {
          const result = String(reader.result ?? "");
          resolve(result.includes(",") ? (result.split(",")[1] ?? "") : result);
        };
        reader.readAsDataURL(file);
      });
      setUploadProgress(75);
      const result = await uploadStudentDocument({
        studentId: target.studentId,
        ...(target.documentId ? { documentId: target.documentId } : {}),
        category: target.category,
        fileName: validated.fileName,
        mimeType: file.type || "application/octet-stream",
        contentBase64,
        idempotencyKey: `queue-upload-${target.studentId}-${target.documentId ?? target.category}-${file.name}-${file.size}-${file.lastModified}`,
        ...(uploadExpiresOn.trim() ? { expiresOn: uploadExpiresOn.trim() } : {}),
      });
      setUploadProgress(100);
      return result;
    },
    onSuccess: async () => {
      setUploadMessage("File uploaded for review. It is stored privately.");
      setUploadExpiresOn("");
      setTimeout(() => setUploadProgress(0), 600);
      await invalidate();
    },
    onError: (err) => {
      setUploadProgress(0);
      setUploadMessage(portalErrorMessage(err, "Upload failed. You can retry the same file."));
    },
  });

  if (queueQ.isLoading) {
    return (
      <PageLoadState title="Documents" subtitle="Review submitted student compliance documents.">
        <LoadingRows rows={8} />
      </PageLoadState>
    );
  }
  if (queueQ.isError) {
    const msg = portalErrorMessage(queueQ.error);
    if (String(queueQ.error).includes("403") || msg.toLowerCase().includes("permission")) {
      return (
        <PageLoadState title="Documents">
          <PermissionDenied body={msg} />
        </PageLoadState>
      );
    }
    return (
      <PageLoadState title="Documents">
        <ErrorState body={msg} onRetry={() => void queueQ.refetch()} />
      </PageLoadState>
    );
  }

  const data = queueQ.data;
  if (!data) {
    return (
      <PageLoadState title="Documents">
        <EmptyState title="No document queue" />
      </PageLoadState>
    );
  }

  const doc = inspectionQ.data?.document;
  const noteReady = note.trim().length >= 3;

  return (
    <PortalPage>
      <PageHeader
        compact
        title="Documents"
        subtitle="Review, verify, and validate submitted student compliance documents."
        actions={
          <Button size="sm" variant="navy" onClick={() => setChecklistOpen(true)}>
            Checklist templates
          </Button>
        }
      />

      <StatGrid className="lg:grid-cols-5">
        {DOCUMENT_QUEUE_TABS.map((item) => (
          <StatCard
            key={item.key}
            label={item.label}
            value={data.counts[item.key]}
            tone={tab === item.key ? "royal" : "neutral"}
            selected={tab === item.key}
            onClick={() => setTab(item.key)}
          />
        ))}
      </StatGrid>

      <FilterToolbar className="mb-4">
        <Input
          placeholder="Search student, document, or category..."
          aria-label="Search documents"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-md"
        />
      </FilterToolbar>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.85fr)]">
        {!data.rows.length ? (
          <EmptyState
            title="Nothing in this queue"
            body="Try another status, or request a missing checklist document."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Student</th>
                <th>Document</th>
                <th>Wait time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => {
                const selected = row.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    className={cn(selected && "bg-accent/50")}
                    aria-selected={selected}
                  >
                    <td>
                      <button
                        type="button"
                        className="text-left font-medium text-navy hover:text-royal hover:underline"
                        onClick={() => setSelectedId(row.id)}
                      >
                        {row.studentName}
                      </button>
                      <p className="text-xs text-muted-foreground">{row.studentCaseId}</p>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="text-left"
                        onClick={() => setSelectedId(row.id)}
                      >
                        <p className="font-medium text-navy">{row.category}</p>
                        <p className="text-xs text-muted-foreground">{row.name}</p>
                      </button>
                    </td>
                    <td>{row.waitLabel}</td>
                    <td>
                      <StatusBadge status={row.displayStatus} />
                      {(() => {
                        const expiry = presentDocumentExpiry(row.expiresOn);
                        if (!expiry.date || expiry.label === "Valid") return null;
                        return (
                          <p
                            className={
                              expiry.label === "Expired"
                                ? "mt-1 text-xs font-semibold text-danger"
                                : "mt-1 text-xs font-semibold text-warning"
                            }
                          >
                            {expiry.label}
                          </p>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}

        <Panel title={doc ? `${doc.studentName} · ${doc.category}` : "Inspection"}>
          {!selectedId ? (
            <p className="text-sm text-muted-foreground">Select a document to review it.</p>
          ) : inspectionQ.isLoading ? (
            <LoadingRows rows={4} />
          ) : inspectionQ.isError ? (
            <ErrorState
              body={portalErrorMessage(inspectionQ.error, "Could not load this document.")}
              onRetry={() => void inspectionQ.refetch()}
            />
          ) : doc ? (
            <div className="space-y-4">
              <DocumentSecurePreview
                documentId={doc.id}
                fileName={doc.name}
                hasPrivateFile={doc.hasPrivateFile}
              />
              <p className="text-xs text-muted-foreground">
                Files stay in private storage. Preview uses a short-lived authorized grant.
              </p>

              <dl className="space-y-2 text-sm">
                <Meta label="Uploaded" value={doc.uploaded ? fmtDate(doc.uploaded) : "—"} />
                <Meta label="Uploaded by" value={doc.uploadedBy} />
                <Meta
                  label="Expiry"
                  value={(() => {
                    const expiry = presentDocumentExpiry(doc.expiresOn);
                    return expiry.date ? `${fmtDate(expiry.date)} · ${expiry.label}` : "—";
                  })()}
                  warn={
                    presentDocumentExpiry(doc.expiresOn).label === "Expired" ||
                    presentDocumentExpiry(doc.expiresOn).label === "Expiring soon"
                  }
                />
                <Meta label="Version" value={doc.versionLabel} />
                <Meta
                  label="File size"
                  value={
                    doc.fileSizeBytes != null
                      ? `${Math.max(1, Math.round(doc.fileSizeBytes / 1024))} KB`
                      : "—"
                  }
                />
                <Meta label="MIME type" value={doc.mimeType ?? "—"} />
                <Meta label="Linked application" value={doc.linkedApplicationLabel ?? "—"} />
                {doc.comment ? <Meta label="Latest note" value={doc.comment} /> : null}
              </dl>

              <Link
                to={studentProfileTo}
                params={{ studentId: doc.studentId }}
                search={{ tab: "documents" }}
                className="inline-block text-sm font-semibold text-royal hover:underline"
              >
                Open student profile
              </Link>

              {actionError ? <ErrorState body={actionError} /> : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="navy"
                  disabled={
                    reviewM.isPending ||
                    doc.awaitingUpload ||
                    !doc.hasPrivateFile ||
                    doc.status === "Approved"
                  }
                  onClick={() => reviewM.mutate({ id: doc.id, action: "approve" })}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewM.isPending}
                  onClick={() => {
                    setNoteMode("reject");
                    setNote("");
                    setActionError(null);
                  }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewM.isPending || doc.awaitingUpload}
                  onClick={() => {
                    setNoteMode("request_reupload");
                    setNote("");
                    setActionError(null);
                  }}
                >
                  Request re-upload
                </Button>
              </div>

              <div className="space-y-2 rounded-md border border-border p-3">
                <p className="text-sm font-medium text-navy">Upload on behalf of student</p>
                <p className="text-xs text-muted-foreground">
                  Allowed: PDF, JPEG, PNG, WebP, DOC, DOCX. Max{" "}
                  {Math.floor(DOCUMENT_UPLOAD_MAX_BYTES / (1024 * 1024))} MB. Uses the authorized
                  student and category. Files stay in private storage.
                </p>
                <Input
                  type="date"
                  value={uploadExpiresOn}
                  onChange={(e) => setUploadExpiresOn(e.target.value)}
                  aria-label="Optional expiry date"
                />
                <input
                  ref={uploadInputRef}
                  type="file"
                  className="hidden"
                  accept={DOCUMENT_ALLOWED_MIME.join(",")}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) uploadM.mutate(file);
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={uploadM.isPending}
                  onClick={() => {
                    uploadTargetRef.current = {
                      studentId: doc.studentId,
                      documentId: doc.id,
                      category: doc.category,
                    };
                    setUploadMessage(null);
                    uploadInputRef.current?.click();
                  }}
                >
                  {uploadM.isPending ? "Uploading..." : "Upload file"}
                </Button>
                {uploadM.isPending || uploadProgress > 0 ? (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Uploading to private storage
                    </p>
                    <Progress value={uploadProgress} />
                  </div>
                ) : null}
                {uploadMessage ? <p className="text-sm text-navy">{uploadMessage}</p> : null}
              </div>

              {noteMode ? (
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!noteReady) {
                      setActionError(
                        noteMode === "reject"
                          ? "A rejection reason is required."
                          : "A note is required when requesting a re-upload.",
                      );
                      return;
                    }
                    reviewM.mutate({ id: doc.id, action: noteMode, reason: note.trim() });
                  }}
                >
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {noteMode === "reject" ? "Rejection reason" : "Re-upload note"}
                  </label>
                  <Textarea
                    aria-label={noteMode === "reject" ? "Rejection reason" : "Re-upload note"}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      noteMode === "reject"
                        ? "Why is this document being rejected?"
                        : "What should the student upload instead?"
                    }
                    className="min-h-24"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="navy"
                      type="submit"
                      disabled={reviewM.isPending || !noteReady}
                    >
                      {noteMode === "reject" ? "Confirm rejection" : "Send request"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      type="button"
                      onClick={() => {
                        setNoteMode(null);
                        setNote("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : null}

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Review history
                </p>
                {!inspectionQ.data?.history.length ? (
                  <p className="text-sm text-muted-foreground">No review recorded yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {inspectionQ.data.history.map((entry) => (
                      <li
                        key={entry.id}
                        className="border-t border-border/70 pt-2 first:border-0 first:pt-0"
                      >
                        <p className="text-sm font-medium text-navy">
                          {entry.fromStatus} → {entry.toStatus}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.actorName} · {fmtDate(entry.at.slice(0, 10))}{" "}
                          {new Date(entry.at).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {entry.note ? ` · ${entry.note}` : ""}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ) : null}
        </Panel>
      </div>

      <Dialog open={checklistOpen} onOpenChange={setChecklistOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Checklist templates</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Required documents follow the student&apos;s destination. Request anything still
            missing.
          </p>
          <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Student
            <select
              aria-label="Student"
              className={cn(selectClass, "mt-1")}
              value={checklistStudentId}
              onChange={(e) => {
                setChecklistStudentId(e.target.value);
                setRequestMessage(null);
              }}
            >
              <option value="">Select a student</option>
              {data.students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} · {student.destination}
                </option>
              ))}
            </select>
          </label>

          {requestMessage ? <p className="mt-3 text-sm text-navy">{requestMessage}</p> : null}

          <div className="mt-4">
            {!checklistStudentId ? (
              <p className="text-sm text-muted-foreground">
                Choose a student to load their checklist.
              </p>
            ) : checklistQ.isLoading ? (
              <LoadingRows rows={4} />
            ) : checklistQ.isError ? (
              <ErrorState
                body={portalErrorMessage(checklistQ.error)}
                onRetry={() => void checklistQ.refetch()}
              />
            ) : !checklistQ.data?.items.length ? (
              <p className="text-sm text-muted-foreground">
                {checklistQ.data?.checklistNote ||
                  `No checklist is available for ${checklistQ.data?.destination ?? "this destination"}.`}
              </p>
            ) : (
              <>
                {checklistQ.data?.checklistNote ? (
                  <p className="mb-3 text-xs text-muted-foreground">
                    {checklistQ.data.checklistNote}
                  </p>
                ) : null}
                <ul className="space-y-2">
                  {checklistQ.data?.items.map((item) => (
                    <li
                      key={item.category}
                      className="flex items-center justify-between gap-3 border-t border-border/70 pt-2 first:border-0 first:pt-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-navy">{item.category}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.onFile
                            ? (item.status ?? "On file")
                            : item.awaitingUpload
                              ? "Requested — waiting for upload"
                              : "Missing — not requested yet"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={
                            item.onFile
                              ? (item.status ?? "Pending Review")
                              : item.awaitingUpload
                                ? "Requested"
                                : "Missing"
                          }
                        />
                        {!item.onFile && !item.awaitingUpload ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={requestM.isPending}
                            onClick={() =>
                              requestM.mutate({
                                studentId: checklistStudentId,
                                category: item.category,
                              })
                            }
                          >
                            Request
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setChecklistOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PortalPage>
  );
}

function Meta({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right font-medium text-navy", warn && "text-danger")}>{value}</dd>
    </div>
  );
}
