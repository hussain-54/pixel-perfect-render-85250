import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EmptyState, ErrorState, Panel, TableWrap } from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentSecurePreview } from "@/components/portal/DocumentSecurePreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DOCUMENT_ALLOWED_MIME,
  DOCUMENT_UPLOAD_MAX_BYTES,
  validateDocumentUpload,
} from "@/lib/document-storage";
import { uploadStudentDocument } from "@/services";
import { presentDocumentExpiry } from "@/lib/document-expiry-rules";
import type { StudentDocument } from "@/types";
import { Progress } from "@/components/ui/progress";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.includes(",") ? (result.split(",")[1] ?? "") : result);
    };
    reader.readAsDataURL(file);
  });
}

export function StaffStudentDocumentsPanel({
  studentId,
  documents,
  documentsQueueTo,
  canUpload,
}: {
  studentId: string;
  documents: StudentDocument[];
  documentsQueueTo: "/staff/documents" | "/admin/documents";
  canUpload: boolean;
}) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<StudentDocument | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [expiresOn, setExpiresOn] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const uploadM = useMutation({
    mutationFn: async (file: File) => {
      const doc = pendingRef.current;
      if (!doc) throw new Error("No document selected.");
      const validated = validateDocumentUpload({
        mimeType: file.type || "application/octet-stream",
        byteLength: file.size,
        fileName: file.name,
      });
      if (!validated.ok) throw new Error(validated.error);
      setProgress(15);
      const contentBase64 = await fileToBase64(file);
      setProgress(70);
      const result = await uploadStudentDocument({
        studentId,
        documentId: doc.id,
        category: doc.category,
        fileName: validated.fileName,
        mimeType: file.type || "application/octet-stream",
        contentBase64,
        idempotencyKey: `staff-upload-${doc.id}-${file.name}-${file.size}-${file.lastModified}`,
        ...(expiresOn.trim() ? { expiresOn: expiresOn.trim() } : {}),
      });
      setProgress(100);
      return result;
    },
    onSuccess: async () => {
      setUploadError(null);
      setExpiresOn("");
      setTimeout(() => setProgress(0), 600);
      await queryClient.invalidateQueries({ queryKey: ["officer", "student-profile", studentId] });
      await queryClient.invalidateQueries({ queryKey: ["officer", "documents-queue"] });
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => {
      setProgress(0);
      setUploadError(portalErrorMessage(err, "Upload failed. You can retry the same file."));
    },
  });

  return (
    <Panel
      title="Documents"
      action={
        <Button asChild size="sm" variant="outline">
          <Link to={documentsQueueTo}>Open documents queue</Link>
        </Button>
      }
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={DOCUMENT_ALLOWED_MIME.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) uploadM.mutate(file);
        }}
      />
      {canUpload ? (
        <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,12rem)_1fr]">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Expiry (optional)
            <Input
              type="date"
              className="mt-1"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
            />
          </label>
          <p className="self-end text-xs text-muted-foreground">
            Allowed: PDF, JPEG, PNG, WebP, DOC, DOCX. Max{" "}
            {Math.floor(DOCUMENT_UPLOAD_MAX_BYTES / (1024 * 1024))} MB. Staff uploads stay private.
            Review still happens in the documents queue.
          </p>
        </div>
      ) : null}
      {uploadM.isPending || progress > 0 ? (
        <div className="mb-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Uploading to private storage
          </p>
          <Progress value={progress} />
        </div>
      ) : null}
      {uploadError ? <ErrorState body={uploadError} /> : null}
      {!documents.length ? (
        <EmptyState
          title="No documents uploaded yet"
          body="Request a file from the documents queue, then upload on behalf of the student if needed."
        />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th>Document</th>
              <th>Category</th>
              <th>Uploaded</th>
              <th>Expiry</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => {
              const hasFile = (d.version ?? 0) > 0 || Boolean(d.currentVersionId);
              const expiry = presentDocumentExpiry(d.expiresOn);
              return (
                <tr key={d.id}>
                  <td className="font-medium text-navy">{d.name}</td>
                  <td>{d.category}</td>
                  <td>{fmtDate(d.uploaded)}</td>
                  <td>
                    {expiry.date ? (
                      <div className="space-y-1">
                        <p>{fmtDate(expiry.date)}</p>
                        <StatusBadge status={expiry.label} />
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <StatusBadge status={d.awaitingUpload ? "Requested" : d.status} />
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {hasFile ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewId(previewId === d.id ? null : d.id)}
                        >
                          {previewId === d.id ? "Hide preview" : "Preview"}
                        </Button>
                      ) : null}
                      {canUpload ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={uploadM.isPending}
                          onClick={() => {
                            pendingRef.current = d;
                            setUploadError(null);
                            inputRef.current?.click();
                          }}
                        >
                          {uploadM.isPending && pendingRef.current?.id === d.id
                            ? "Uploading..."
                            : hasFile
                              ? "Replace file"
                              : "Upload file"}
                        </Button>
                      ) : null}
                    </div>
                    {previewId === d.id ? (
                      <div className="mt-2">
                        <DocumentSecurePreview
                          documentId={d.id}
                          fileName={d.name}
                          hasPrivateFile={hasFile}
                        />
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </Panel>
  );
}
