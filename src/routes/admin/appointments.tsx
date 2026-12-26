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
import { useData } from "@/lib/useData";
import { getAppointments } from "@/services";

export const Route = createFileRoute("/admin/appointments")({
  component: AdminAppointments,
});

function AdminAppointments() {
  const apptsQ = useData(["appointments"], () => getAppointments());
  const rows = [...(apptsQ.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <PortalPage>
      <PageHeader
        title="Counselling"
        subtitle="Firm-wide counselling appointments and schedule. Dates and times are shown in UTC."
      />
      {apptsQ.isLoading ? (
        <LoadingRows />
      ) : apptsQ.isError ? (
        <ErrorState body={portalErrorMessage(apptsQ.error)} onRetry={() => void apptsQ.refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No appointments" body="No counselling appointments scheduled yet." />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>Consultant</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>
                  {fmtDate(a.date)} · {a.time}
                </td>
                <td className="font-medium text-navy">{a.studentName ?? "—"}</td>
                <td>{a.consultantName ?? "—"}</td>
                <td>{a.type}</td>
                <td>
                  <StatusBadge status={a.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </PortalPage>
  );
}
