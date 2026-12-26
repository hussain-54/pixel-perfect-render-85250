import { createFileRoute } from "@tanstack/react-router";
import {
  PageHeader,
  TableWrap,
  LoadingRows,
  EmptyState,
  ErrorState,
  PortalPage,
} from "@/components/common";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { AdminModuleSubnav } from "@/components/portal/AdminModuleSubnav";
import { useData } from "@/lib/useData";
import { getConsultants } from "@/services";
import { formatConsultantMetric } from "@/lib/consultant-mappers";

export const Route = createFileRoute("/admin/consultants")({
  component: AdminConsultants,
});

function AdminConsultants() {
  const consQ = useData(["consultants"], getConsultants);

  return (
    <PortalPage>
      <PageHeader
        title="Consultants"
        subtitle="Live consultant desks with authorized operational counts. Unavailable aggregates show as — rather than invented totals."
      />
      <AdminModuleSubnav
        items={[
          { to: "/admin/students", label: "Roster" },
          { to: "/admin/leads", label: "Leads" },
          { to: "/admin/consultants", label: "Consultants" },
        ]}
      />
      {consQ.isLoading ? (
        <LoadingRows />
      ) : consQ.isError ? (
        <ErrorState body={portalErrorMessage(consQ.error)} onRetry={() => void consQ.refetch()} />
      ) : !consQ.data?.length ? (
        <EmptyState title="No consultants" body="No consultant desks are linked yet." />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Department</th>
              <th>Email</th>
              <th>Students</th>
              <th>Appointments</th>
              <th>Applications</th>
              <th>Offers</th>
              <th>Visa</th>
              <th>Completed</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {consQ.data.map((c) => (
              <tr key={c.id}>
                <td className="font-medium text-navy">{c.name}</td>
                <td>{c.role}</td>
                <td>{c.department}</td>
                <td>{c.email || "—"}</td>
                <td>{c.metrics.students}</td>
                <td>{formatConsultantMetric(c.metrics.appointmentsCompleted)}</td>
                <td>{formatConsultantMetric(c.metrics.applicationsSubmitted)}</td>
                <td>{formatConsultantMetric(c.metrics.offers)}</td>
                <td>{formatConsultantMetric(c.metrics.visaCases)}</td>
                <td>{formatConsultantMetric(c.metrics.completedCases)}</td>
                <td>
                  <StatusBadge status={c.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </PortalPage>
  );
}
