import { createFileRoute } from "@tanstack/react-router";
import { DocumentsQueue } from "@/components/portal/DocumentsQueue";
import { DOCUMENT_QUEUE_TABS, type DocumentQueueTab } from "@/types/documents-queue";

export type AdminDocumentsSearch = {
  tab?: DocumentQueueTab;
  q?: string;
  studentId?: string;
};

const TAB_KEYS = new Set<string>(DOCUMENT_QUEUE_TABS.map((t) => t.key));

export const Route = createFileRoute("/admin/documents")({
  validateSearch: (raw: Record<string, unknown>): AdminDocumentsSearch => {
    const out: AdminDocumentsSearch = {};
    const tab = raw["tab"];
    if (typeof tab === "string" && TAB_KEYS.has(tab)) {
      out.tab = tab as DocumentQueueTab;
    }
    const q = raw["q"];
    if (typeof q === "string" && q.trim()) out.q = q.trim();
    const studentId = raw["studentId"];
    if (typeof studentId === "string" && studentId.trim()) {
      out.studentId = studentId.trim();
    }
    return out;
  },
  component: AdminDocuments,
});

function AdminDocuments() {
  const search = Route.useSearch();
  return (
    <DocumentsQueue
      studentProfileTo="/admin/students/$studentId"
      {...(search.tab ? { initialTab: search.tab } : {})}
      {...(search.q ? { initialQ: search.q } : {})}
      {...(search.studentId ? { initialStudentId: search.studentId } : {})}
    />
  );
}
