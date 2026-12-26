import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  FilterToolbar,
  LoadingRows,
  PageHeader,
  Panel,
  PortalPage,
  PermissionDenied,
  StatCard,
  StatGrid,
  TableWrap,
} from "@/components/common";
import { fmtDate } from "@/lib/fmt-date";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { StatusBadge } from "@/components/StatusBadge";
import { formatStatusLabel } from "@/lib/status-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  correctHrAttendance,
  decideHrLeave,
  getHrDashboard,
  listHrAttendance,
  listHrAttendanceCorrections,
  listHrLeave,
  recordHrAttendance,
  submitHrLeave,
  upsertHrEmployee,
} from "@/services";
import {
  buildDailyAttendanceOverview,
  employeeMatchesDirectorySearch,
  type HrAttendanceStatus,
  type HrEmploymentStatus,
} from "@/lib/hr-rules";

export const Route = createFileRoute("/admin/hr")({
  component: HrModulePage,
});

/** Shared HR workspace — also mounted at `/staff/hr` for specialty desks. */
export function HrModulePage() {
  const queryClient = useQueryClient();
  const dashQ = useQuery({
    queryKey: ["admin", "hr-dashboard"],
    queryFn: getHrDashboard,
    staleTime: 15_000,
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [leaveHistoryStatus, setLeaveHistoryStatus] = useState("");
  const [leaveFrom, setLeaveFrom] = useState("");
  const [leaveTo, setLeaveTo] = useState("");
  const [rejectNote, setRejectNote] = useState("");
  const [attFrom, setAttFrom] = useState("");
  const [attTo, setAttTo] = useState("");
  const [empForm, setEmpForm] = useState({
    id: "",
    employeeCode: "",
    fullName: "",
    department: "",
    jobTitle: "",
    status: "active" as HrEmploymentStatus,
    hiredOn: "",
    profileId: "",
    reportingManagerId: "",
  });
  const [attForm, setAttForm] = useState({
    employeeId: "",
    workDate: "",
    status: "present" as HrAttendanceStatus,
    notes: "",
  });
  const [corrForm, setCorrForm] = useState({
    attendanceId: "",
    status: "present" as HrAttendanceStatus,
    reason: "",
  });
  const [leaveForm, setLeaveForm] = useState({
    employeeId: "",
    leaveType: "annual" as "annual" | "sick" | "unpaid" | "other",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const leaveHistoryQ = useQuery({
    queryKey: ["admin", "hr-leave", leaveHistoryStatus, leaveFrom, leaveTo],
    queryFn: () =>
      listHrLeave({
        ...(leaveHistoryStatus ? { status: leaveHistoryStatus } : {}),
        ...(leaveFrom ? { from: leaveFrom } : {}),
        ...(leaveTo ? { to: leaveTo } : {}),
      }),
    staleTime: 15_000,
  });
  const attendanceQ = useQuery({
    queryKey: ["admin", "hr-attendance", attFrom, attTo],
    queryFn: () =>
      listHrAttendance({
        ...(attFrom ? { from: attFrom } : {}),
        ...(attTo ? { to: attTo } : {}),
      }),
    staleTime: 15_000,
  });
  const correctionsQ = useQuery({
    queryKey: ["admin", "hr-corrections"],
    queryFn: () => listHrAttendanceCorrections(),
    staleTime: 15_000,
  });
  const employeeAttendanceQ = useQuery({
    queryKey: ["admin", "hr-attendance", "employee", selectedEmployeeId],
    queryFn: () => listHrAttendance({ employeeId: selectedEmployeeId ?? "" }),
    enabled: Boolean(selectedEmployeeId),
    staleTime: 15_000,
  });
  const employeeLeaveQ = useQuery({
    queryKey: ["admin", "hr-leave", "employee", selectedEmployeeId],
    queryFn: () => listHrLeave({ employeeId: selectedEmployeeId ?? "" }),
    enabled: Boolean(selectedEmployeeId),
    staleTime: 15_000,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "hr-dashboard"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "hr-leave"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "hr-attendance"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "hr-corrections"] });
  };

  const empM = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof upsertHrEmployee>[0] = {
        employeeCode: empForm.employeeCode,
        fullName: empForm.fullName,
        department: empForm.department,
        jobTitle: empForm.jobTitle,
        status: empForm.status,
      };
      if (empForm.id.trim()) payload.id = empForm.id.trim();
      if (empForm.hiredOn.trim()) payload.hiredOn = empForm.hiredOn.trim();
      if (empForm.profileId.trim()) payload.profileId = empForm.profileId.trim();
      if (empForm.reportingManagerId.trim()) {
        payload.reportingManagerId = empForm.reportingManagerId.trim();
      }
      return upsertHrEmployee(payload);
    },
    onSuccess: async () => {
      setMsg("Employee saved.");
      setEmpForm({
        id: "",
        employeeCode: "",
        fullName: "",
        department: "",
        jobTitle: "",
        status: "active",
        hiredOn: "",
        profileId: "",
        reportingManagerId: "",
      });
      await invalidate();
    },
    onError: (e) => setMsg(portalErrorMessage(e, "Could not save employee.")),
  });

  const attM = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof recordHrAttendance>[0] = {
        employeeId: attForm.employeeId,
        workDate: attForm.workDate,
        status: attForm.status,
      };
      if (attForm.notes.trim()) payload.notes = attForm.notes.trim();
      return recordHrAttendance(payload);
    },
    onSuccess: async () => {
      setMsg("Attendance recorded.");
      await invalidate();
    },
    onError: (e) => setMsg(portalErrorMessage(e, "Attendance record failed.")),
  });

  const corrM = useMutation({
    mutationFn: () =>
      correctHrAttendance({
        attendanceId: corrForm.attendanceId,
        status: corrForm.status,
        reason: corrForm.reason,
      }),
    onSuccess: async () => {
      setMsg("Attendance corrected (audited).");
      await invalidate();
    },
    onError: (e) => setMsg(portalErrorMessage(e, "Correction failed.")),
  });

  const leaveM = useMutation({
    mutationFn: () => {
      const employeeId = dashQ.data?.canMutate
        ? leaveForm.employeeId
        : (dashQ.data?.selfEmployeeId ?? "");
      return submitHrLeave({
        employeeId,
        leaveType: leaveForm.leaveType,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason,
      });
    },
    onSuccess: async () => {
      setMsg("Leave request submitted.");
      await invalidate();
    },
    onError: (e) => setMsg(portalErrorMessage(e, "Leave submit failed.")),
  });

  const decideM = useMutation({
    mutationFn: (input: {
      leaveId: string;
      action: "approve" | "reject" | "cancel";
      note?: string;
    }) => decideHrLeave(input),
    onSuccess: async (_d, vars) => {
      setMsg(`Leave ${vars.action}d.`);
      await invalidate();
    },
    onError: (e) => setMsg(portalErrorMessage(e, "Leave decision denied.")),
  });

  const employees = useMemo(() => dashQ.data?.employees ?? [], [dashQ.data?.employees]);
  const attendance = attendanceQ.data?.records ?? dashQ.data?.attendance ?? [];
  const departments = useMemo(
    () => [...new Set(employees.map((e) => e.department).filter(Boolean))].sort(),
    [employees],
  );
  const departmentCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of employees) {
      const key = e.department.trim() || "Unassigned";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()];
  }, [employees]);
  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId) ?? null;
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (departmentFilter && e.department !== departmentFilter) return false;
      if (statusFilter && e.status !== statusFilter) return false;
      return employeeMatchesDirectorySearch(e, employeeFilter);
    });
  }, [employees, employeeFilter, departmentFilter, statusFilter]);

  if (dashQ.isLoading) return <LoadingRows rows={8} />;
  if (dashQ.isError) {
    const text = portalErrorMessage(dashQ.error);
    if (text.includes("403") || text.toLowerCase().includes("permission")) {
      return <PermissionDenied body={text} />;
    }
    return <ErrorState body={text} onRetry={() => void dashQ.refetch()} />;
  }

  const data = dashQ.data;
  if (!data) {
    return <ErrorState body="HR dashboard unavailable." onRetry={() => void dashQ.refetch()} />;
  }

  const s = data.summaries;
  const today = data.todaySummaries;
  const canSubmitLeave = data.canMutate || Boolean(data.selfEmployeeId);
  const selectedAttendance = attendance.find((r) => r.id === corrForm.attendanceId) ?? null;
  const leaveHistory = leaveHistoryQ.data?.leaves ?? [];
  const corrections = correctionsQ.data?.corrections ?? [];
  const todayOverview = buildDailyAttendanceOverview(employees, data.todayAttendance);
  const unmarkedToday = todayOverview.filter((row) => !row.attendanceStatus).length;
  const employeeAttendance = employeeAttendanceQ.data?.records ?? [];
  const employeeLeave = employeeLeaveQ.data?.leaves ?? [];

  return (
    <PortalPage>
      <PageHeader
        title="HR & Attendance"
        subtitle="Employee directory, attendance and leave — separate from student CRM and finance."
      />
      {msg ? <p className="mb-3 text-sm text-navy">{msg}</p> : null}

      <StatGrid className="lg:grid-cols-4 xl:grid-cols-4">
        <StatCard label="Employees" value={employees.length} />
        <StatCard label="Present today" value={today.present} />
        <StatCard label="Absent today" value={today.absent} />
        <StatCard label="Unmarked today" value={unmarkedToday} />
        <StatCard label="Pending leave" value={data.leavePending.length} />
        <StatCard label="Approved leave" value={data.leaveApprovedCount} />
        <StatCard label="Rejected leave" value={data.leaveRejectedCount} />
        <StatCard label="Present (recent)" value={s.present} />
      </StatGrid>

      <Panel title="Today attendance" className="mb-6">
        {!todayOverview.length ? (
          <EmptyState
            title="No employees to mark"
            body="Create employee rows to build today's attendance board. Unmarked is not treated as absent."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Code</th>
                <th>Employee</th>
                <th>Employment</th>
                <th>Today</th>
              </tr>
            </thead>
            <tbody>
              {todayOverview.map((row) => (
                <tr key={row.employeeId}>
                  <td>{row.employeeCode}</td>
                  <td className="font-medium text-navy">
                    <button
                      type="button"
                      className="text-left font-medium text-navy underline-offset-2 hover:underline"
                      onClick={() => setSelectedEmployeeId(row.employeeId)}
                    >
                      {row.fullName}
                    </button>
                  </td>
                  <td>
                    <StatusBadge status={row.employmentStatus} />
                  </td>
                  <td>
                    {row.attendanceStatus ? (
                      <StatusBadge status={row.attendanceStatus} />
                    ) : (
                      <span className="text-xs text-muted-foreground">Unmarked</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
      {departmentCounts.length ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Department distribution:{" "}
          {departmentCounts.map(([name, count]) => `${name} ${count}`).join(" · ")}
        </p>
      ) : null}

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel title={data.canMutate ? "Create / update employee" : "Employee form (view only)"}>
          <div className="grid gap-2 text-sm">
            <Input
              placeholder="Employee code *"
              value={empForm.employeeCode}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, employeeCode: e.target.value }))}
            />
            <Input
              placeholder="Full name *"
              value={empForm.fullName}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, fullName: e.target.value }))}
            />
            <Input
              placeholder="Department"
              value={empForm.department}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, department: e.target.value }))}
            />
            <Input
              placeholder="Designation / job title"
              value={empForm.jobTitle}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, jobTitle: e.target.value }))}
            />
            <select
              className="field-control"
              value={empForm.status}
              disabled={!data.canMutate}
              onChange={(e) =>
                setEmpForm((f) => ({ ...f, status: e.target.value as HrEmploymentStatus }))
              }
            >
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="terminated">Terminated</option>
            </select>
            <Input
              type="date"
              value={empForm.hiredOn}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, hiredOn: e.target.value }))}
            />
            <Input
              placeholder="Profile ID (optional UUID)"
              value={empForm.profileId}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, profileId: e.target.value }))}
            />
            <select
              className="field-control"
              value={empForm.reportingManagerId}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, reportingManagerId: e.target.value }))}
            >
              <option value="">No reporting manager</option>
              {employees
                .filter((e) => e.id !== empForm.id)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName} ({e.employeeCode})
                  </option>
                ))}
            </select>
            <Input
              placeholder="Existing employee ID to update (optional)"
              value={empForm.id}
              disabled={!data.canMutate}
              onChange={(e) => setEmpForm((f) => ({ ...f, id: e.target.value }))}
            />
            {data.canMutate ? (
              <Button
                size="sm"
                variant="navy"
                disabled={
                  empM.isPending || !empForm.employeeCode.trim() || !empForm.fullName.trim()
                }
                onClick={() => {
                  setMsg(null);
                  empM.mutate();
                }}
              >
                Save employee
              </Button>
            ) : null}
            {data.isSuperAdmin ? (
              <p className="text-xs text-muted-foreground">
                Super Admin: may rehire terminated employees.
              </p>
            ) : null}
          </div>
        </Panel>

        <Panel title="Record attendance">
          <div className="grid gap-2 text-sm">
            <select
              className="field-control"
              value={attForm.employeeId}
              disabled={!data.canMutate}
              onChange={(e) => setAttForm((f) => ({ ...f, employeeId: e.target.value }))}
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.employeeCode})
                </option>
              ))}
            </select>
            <Input
              type="date"
              value={attForm.workDate}
              disabled={!data.canMutate}
              onChange={(e) => setAttForm((f) => ({ ...f, workDate: e.target.value }))}
            />
            <select
              className="field-control"
              value={attForm.status}
              disabled={!data.canMutate}
              onChange={(e) =>
                setAttForm((f) => ({ ...f, status: e.target.value as HrAttendanceStatus }))
              }
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="leave">Leave</option>
              <option value="holiday">Holiday</option>
            </select>
            <Input
              placeholder="Notes (optional)"
              value={attForm.notes}
              disabled={!data.canMutate}
              onChange={(e) => setAttForm((f) => ({ ...f, notes: e.target.value }))}
            />
            {data.canMutate ? (
              <Button
                size="sm"
                variant="navy"
                disabled={!attForm.employeeId || !attForm.workDate || attM.isPending}
                onClick={() => {
                  setMsg(null);
                  attM.mutate();
                }}
              >
                Record attendance
              </Button>
            ) : null}
          </div>
        </Panel>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Correct attendance">
          <div className="grid gap-2 text-sm">
            {selectedAttendance ? (
              <p className="text-xs text-muted-foreground">
                Selected {fmtDate(selectedAttendance.workDate)} ·{" "}
                {employees.find((e) => e.id === selectedAttendance.employeeId)?.fullName ??
                  "Employee"}{" "}
                · current {formatStatusLabel(selectedAttendance.status)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Choose Correct on an attendance history row. Pasted IDs are not used.
              </p>
            )}
            <select
              className="field-control"
              value={corrForm.status}
              disabled={!data.canMutate}
              onChange={(e) =>
                setCorrForm((f) => ({ ...f, status: e.target.value as HrAttendanceStatus }))
              }
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="leave">Leave</option>
              <option value="holiday">Holiday</option>
            </select>
            <Input
              placeholder="Reason (required)"
              value={corrForm.reason}
              disabled={!data.canMutate}
              onChange={(e) => setCorrForm((f) => ({ ...f, reason: e.target.value }))}
            />
            {data.canMutate ? (
              <Button
                size="sm"
                variant="outline"
                disabled={
                  !corrForm.attendanceId.trim() ||
                  corrForm.reason.trim().length < 3 ||
                  corrM.isPending
                }
                onClick={() => {
                  setMsg(null);
                  corrM.mutate();
                }}
              >
                Apply correction
              </Button>
            ) : null}
          </div>
        </Panel>

        <Panel title="Submit leave request">
          <div className="grid gap-2 text-sm">
            <select
              className="field-control"
              value={data.canMutate ? leaveForm.employeeId : (data.selfEmployeeId ?? "")}
              disabled={!canSubmitLeave || !data.canMutate}
              onChange={(e) => setLeaveForm((f) => ({ ...f, employeeId: e.target.value }))}
            >
              <option value="">Select employee</option>
              {employees
                .filter((e) => data.canMutate || e.id === data.selfEmployeeId)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName}
                  </option>
                ))}
            </select>
            <select
              className="field-control"
              value={leaveForm.leaveType}
              disabled={!canSubmitLeave}
              onChange={(e) =>
                setLeaveForm((f) => ({
                  ...f,
                  leaveType: e.target.value as typeof leaveForm.leaveType,
                }))
              }
            >
              <option value="annual">Annual</option>
              <option value="sick">Sick</option>
              <option value="unpaid">Unpaid</option>
              <option value="other">Other</option>
            </select>
            <Input
              type="date"
              value={leaveForm.startDate}
              disabled={!canSubmitLeave}
              onChange={(e) => setLeaveForm((f) => ({ ...f, startDate: e.target.value }))}
            />
            <Input
              type="date"
              value={leaveForm.endDate}
              disabled={!canSubmitLeave}
              onChange={(e) => setLeaveForm((f) => ({ ...f, endDate: e.target.value }))}
            />
            <Input
              placeholder="Reason"
              value={leaveForm.reason}
              disabled={!canSubmitLeave}
              onChange={(e) => setLeaveForm((f) => ({ ...f, reason: e.target.value }))}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={
                !canSubmitLeave ||
                !(data.canMutate ? leaveForm.employeeId : data.selfEmployeeId) ||
                !leaveForm.startDate ||
                !leaveForm.endDate ||
                !leaveForm.reason.trim() ||
                leaveM.isPending
              }
              onClick={() => {
                setMsg(null);
                leaveM.mutate();
              }}
            >
              Submit leave
            </Button>
          </div>
        </Panel>
      </div>

      <Panel title="Pending leave requests" className="mb-6">
        {data.canDecideLeave ? (
          <Input
            className="mb-3"
            placeholder="Rejection reason (required to reject, min 3 characters)"
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
        ) : null}
        {!data.leavePending.length ? (
          <EmptyState title="No pending leave" />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Dates</th>
                <th className="hidden md:table-cell">Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.leavePending.map((l) => {
                const emp = employees.find((e) => e.id === l.employeeId);
                const isOwnLeave = Boolean(
                  data.selfEmployeeId && l.employeeId === data.selfEmployeeId,
                );
                return (
                  <tr key={l.id}>
                    <td className="font-medium text-navy">
                      {emp?.fullName ?? l.employeeId.slice(0, 8)}
                      <div className="text-xs text-muted-foreground md:hidden">{l.reason}</div>
                    </td>
                    <td>{formatStatusLabel(l.leaveType)}</td>
                    <td>
                      {fmtDate(l.startDate)} → {fmtDate(l.endDate)}
                    </td>
                    <td className="hidden max-w-xs truncate text-xs md:table-cell">{l.reason}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {data.canDecideLeave && !isOwnLeave ? (
                          <>
                            <Button
                              size="sm"
                              variant="navy"
                              disabled={decideM.isPending}
                              onClick={() => {
                                setMsg(null);
                                decideM.mutate({ leaveId: l.id, action: "approve" });
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={decideM.isPending || rejectNote.trim().length < 3}
                              onClick={() => {
                                setMsg(null);
                                decideM.mutate({
                                  leaveId: l.id,
                                  action: "reject",
                                  note: rejectNote.trim(),
                                });
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                        {data.canDecideLeave || isOwnLeave ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={decideM.isPending}
                            onClick={() => {
                              setMsg(null);
                              decideM.mutate({ leaveId: l.id, action: "cancel" });
                            }}
                          >
                            Cancel
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Pending HR decision</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Panel>

      <Panel title="Leave history" className="mb-6">
        <FilterToolbar className="mb-3">
          <select
            className="field-control"
            value={leaveHistoryStatus}
            onChange={(e) => setLeaveHistoryStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} />
          <Input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} />
        </FilterToolbar>
        {leaveHistoryQ.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading leave history…</p>
        ) : leaveHistoryQ.isError ? (
          <ErrorState
            body={portalErrorMessage(leaveHistoryQ.error)}
            onRetry={() => void leaveHistoryQ.refetch()}
          />
        ) : !leaveHistory.length ? (
          <EmptyState
            title="No leave history"
            body="Submitted requests appear here after they are stored."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Dates</th>
                <th>Status</th>
                <th className="hidden md:table-cell">Decision</th>
              </tr>
            </thead>
            <tbody>
              {leaveHistory.map((l) => {
                const emp = employees.find((e) => e.id === l.employeeId);
                return (
                  <tr key={l.id}>
                    <td className="font-medium text-navy">
                      {emp?.fullName ?? l.employeeId.slice(0, 8)}
                    </td>
                    <td>{formatStatusLabel(l.leaveType)}</td>
                    <td>
                      {fmtDate(l.startDate)} → {fmtDate(l.endDate)}
                    </td>
                    <td>
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="hidden text-xs text-muted-foreground md:table-cell">
                      {l.decisionNote ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Panel>

      <Panel title="Employee directory" className="mb-6">
        <FilterToolbar className="mb-3">
          <Input
            placeholder="Search name, code, department, designation…"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
          />
          <select
            className="field-control"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            className="field-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="on_leave">On leave</option>
            <option value="terminated">Terminated</option>
          </select>
        </FilterToolbar>
        {!filteredEmployees.length ? (
          <EmptyState
            title="No HR employees"
            body="Apply M3 HR migrations and create employee rows. Figures are not fabricated."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Department</th>
                <th className="hidden md:table-cell">Designation</th>
                <th className="hidden md:table-cell">Manager</th>
                <th>Status</th>
                <th className="hidden md:table-cell">Hired</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((e) => (
                <tr key={e.id}>
                  <td>{e.employeeCode}</td>
                  <td className="font-medium text-navy">
                    <button
                      type="button"
                      className="text-left font-medium text-navy underline-offset-2 hover:underline"
                      onClick={() => setSelectedEmployeeId(e.id)}
                    >
                      {e.fullName}
                    </button>
                    <div className="text-xs text-muted-foreground md:hidden">
                      {e.jobTitle || "—"} · {e.reportingManagerName ?? "No manager"}
                    </div>
                  </td>
                  <td>{e.department || "—"}</td>
                  <td className="hidden md:table-cell">{e.jobTitle || "—"}</td>
                  <td className="hidden text-xs md:table-cell">{e.reportingManagerName ?? "—"}</td>
                  <td>
                    <StatusBadge status={e.status} />
                  </td>
                  <td className="hidden md:table-cell">{e.hiredOn ? fmtDate(e.hiredOn) : "—"}</td>
                  <td>
                    {data.canMutate ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEmpForm({
                            id: e.id,
                            employeeCode: e.employeeCode,
                            fullName: e.fullName,
                            department: e.department,
                            jobTitle: e.jobTitle,
                            status: e.status as HrEmploymentStatus,
                            hiredOn: e.hiredOn ?? "",
                            profileId: e.profileId ?? "",
                            reportingManagerId: e.reportingManagerId ?? "",
                          })
                        }
                      >
                        Edit
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
        {selectedEmployee ? (
          <div className="mt-4 rounded-md border border-border p-4 text-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-semibold text-navy">{selectedEmployee.fullName}</p>
              <Button size="sm" variant="ghost" onClick={() => setSelectedEmployeeId(null)}>
                Close
              </Button>
            </div>
            <dl className="grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Code</dt>
                <dd>{selectedEmployee.employeeCode}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Department</dt>
                <dd>{selectedEmployee.department || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Designation</dt>
                <dd>{selectedEmployee.jobTitle || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={selectedEmployee.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Manager</dt>
                <dd>{selectedEmployee.reportingManagerName ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Hired</dt>
                <dd>{selectedEmployee.hiredOn ? fmtDate(selectedEmployee.hiredOn) : "—"}</dd>
              </div>
              {data.canMutate ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Linked profile</dt>
                  <dd>{selectedEmployee.profileId ?? "Unlinked"}</dd>
                </div>
              ) : null}
            </dl>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 font-semibold text-navy">Attendance history</p>
                {employeeAttendanceQ.isLoading ? (
                  <p className="text-sm text-muted-foreground">Loading attendance…</p>
                ) : employeeAttendanceQ.isError ? (
                  <ErrorState
                    body={portalErrorMessage(employeeAttendanceQ.error)}
                    onRetry={() => void employeeAttendanceQ.refetch()}
                  />
                ) : !employeeAttendance.length ? (
                  <EmptyState
                    title="No attendance for this employee"
                    body="Recorded rows for this employee appear here."
                  />
                ) : (
                  <TableWrap>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeAttendance.map((row) => (
                        <tr key={row.id}>
                          <td>{fmtDate(row.workDate)}</td>
                          <td>
                            <StatusBadge status={row.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </TableWrap>
                )}
              </div>
              <div>
                <p className="mb-2 font-semibold text-navy">Leave history</p>
                {employeeLeaveQ.isLoading ? (
                  <p className="text-sm text-muted-foreground">Loading leave…</p>
                ) : employeeLeaveQ.isError ? (
                  <ErrorState
                    body={portalErrorMessage(employeeLeaveQ.error)}
                    onRetry={() => void employeeLeaveQ.refetch()}
                  />
                ) : !employeeLeave.length ? (
                  <EmptyState
                    title="No leave for this employee"
                    body="Submitted requests for this employee appear here."
                  />
                ) : (
                  <TableWrap>
                    <thead>
                      <tr>
                        <th>Dates</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeLeave.map((row) => (
                        <tr key={row.id}>
                          <td>
                            {fmtDate(row.startDate)} → {fmtDate(row.endDate)}
                          </td>
                          <td>
                            <StatusBadge status={row.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </TableWrap>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Panel>

      <Panel title="Attendance history" className="mb-6">
        <FilterToolbar className="mb-3">
          <Input type="date" value={attFrom} onChange={(e) => setAttFrom(e.target.value)} />
          <Input type="date" value={attTo} onChange={(e) => setAttTo(e.target.value)} />
        </FilterToolbar>
        {attendanceQ.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading attendance…</p>
        ) : attendanceQ.isError ? (
          <ErrorState
            body={portalErrorMessage(attendanceQ.error)}
            onRetry={() => void attendanceQ.refetch()}
          />
        ) : !attendance.length ? (
          <EmptyState
            title="No attendance rows"
            body="Record attendance for an employee and date."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Status</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((r) => {
                const emp = employees.find((e) => e.id === r.employeeId);
                return (
                  <tr key={r.id}>
                    <td>{fmtDate(r.workDate)}</td>
                    <td>{emp?.fullName ?? r.employeeId.slice(0, 8)}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="text-xs text-muted-foreground">{r.notes ?? "—"}</td>
                    <td>
                      {data.canMutate ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setCorrForm({
                              attendanceId: r.id,
                              status: r.status as HrAttendanceStatus,
                              reason: "",
                            })
                          }
                        >
                          Correct…
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Panel>

      <Panel title="Attendance correction history">
        {correctionsQ.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading corrections…</p>
        ) : correctionsQ.isError ? (
          <ErrorState
            body={portalErrorMessage(correctionsQ.error)}
            onRetry={() => void correctionsQ.refetch()}
          />
        ) : !corrections.length ? (
          <EmptyState
            title="No corrections"
            body="Corrections are written when an attendance row is changed with a reason."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th>When</th>
                <th>Previous</th>
                <th>New</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {corrections.map((c) => (
                <tr key={c.id}>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td>
                    <StatusBadge status={c.previousStatus} />
                  </td>
                  <td>
                    <StatusBadge status={c.newStatus} />
                  </td>
                  <td className="text-xs">{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </PortalPage>
  );
}
