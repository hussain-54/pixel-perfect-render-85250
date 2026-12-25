import type { StudentDocument } from "@/types";

const ACTION_STATUSES = new Set(["Needs Correction", "Rejected"]);

export function isActionRequired(doc: StudentDocument) {
  return ACTION_STATUSES.has(doc.status);
}

export function filterActionRequired(docs: StudentDocument[]) {
  return docs.filter(isActionRequired);
}
