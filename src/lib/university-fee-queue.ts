import type { UniversityFeeKindDb, UniversityFeeStatusDb } from "@/types/database";

export type UniversityFeeQueueFilters = {
  status?: UniversityFeeStatusDb;
  studentId?: string;
  kind?: UniversityFeeKindDb;
  search?: string;
  from?: string;
  to?: string;
  reference?: string;
};

export type UniversityFeeQueueRow = {
  studentId: string;
  studentName: string | null;
  studentCaseId: string | null;
  kind: string;
  label: string;
  amount: number;
  currency: string;
  dueDate: string | null;
  status: string;
  paymentMethod: string | null;
  referenceReceipt: string | null;
};

export function matchesUniversityFeeSearch(
  row: UniversityFeeQueueRow,
  search: string | undefined,
): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    row.studentName,
    row.studentCaseId,
    row.studentId,
    row.label,
    row.kind,
    row.referenceReceipt,
    row.paymentMethod,
    row.status,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

export function universityFeeExportRows(
  rows: UniversityFeeQueueRow[],
): (string | number | null)[][] {
  return [
    [
      "Student",
      "Case ID",
      "Kind",
      "Label",
      "Amount",
      "Currency",
      "Status",
      "Due",
      "Method",
      "Reference",
    ],
    ...rows.map((row) => [
      row.studentName ?? "",
      row.studentCaseId ?? "",
      row.kind,
      row.label,
      row.amount,
      row.currency,
      row.status,
      row.dueDate,
      row.paymentMethod,
      row.referenceReceipt,
    ]),
  ];
}

export function signupFeeExportRows(
  rows: Array<{
    studentName?: string | null;
    caseId?: string | null;
    amount?: number | null;
    currency?: string | null;
    status?: string | null;
    paymentMethod?: string | null;
    referenceReceipt?: string | null;
    voucherNumber?: string | null;
  }>,
): (string | number | null)[][] {
  return [
    ["Student", "Case ID", "Amount", "Currency", "Status", "Method", "Reference", "Voucher"],
    ...rows.map((row) => [
      row.studentName ?? "",
      row.caseId ?? "",
      row.amount ?? "",
      row.currency ?? "",
      row.status ?? "",
      row.paymentMethod ?? "",
      row.referenceReceipt ?? "",
      row.voucherNumber ?? "",
    ]),
  ];
}
