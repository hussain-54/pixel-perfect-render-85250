import { createFileRoute } from "@tanstack/react-router";
import {
  PageHeader,
  TableWrap,
  LoadingRows,
  EmptyState,
  ErrorState,
  PortalPage,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { isActionRequired } from "@/lib/action-required-docs";
import { useData } from "@/lib/useData";
import { getDocuments } from "@/services";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/documents")({
  component: AdminDocuments,
});

function AdminDocuments() {
  const docsQ = useData(["documents"], () => getDocuments());

  return (
    <PortalPage>
      <PageHeader title="Documents" subtitle="Global document registry." />
      {docsQ.isLoading ? (
        <LoadingRows />
      ) : docsQ.isError ? (
        <ErrorState body={portalErrorMessage(docsQ.error)} onRetry={() => void docsQ.refetch()} />
      ) : !docsQ.data?.length ? (
        <EmptyState title="No documents" body="No student documents in scope yet." />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th>Student</th>
              <th>File</th>
              <th>Category</th>
              <th>Uploaded</th>
              <th>Status</th>
              <th>Reviewer</th>
            </tr>
          </thead>
          <tbody>
            {docsQ.data.map((d) => (
              <tr key={d.id} className={cn(isActionRequired(d) && "bg-warning-soft/50")}>
                <td className="font-medium text-navy">{d.studentName ?? "—"}</td>
                <td>{d.name}</td>
                <td>{d.category}</td>
                <td>{fmtDate(d.uploaded)}</td>
                <td>
                  <StatusBadge status={d.status} />
                </td>
                <td>{d.reviewer ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </PortalPage>
  );
}
