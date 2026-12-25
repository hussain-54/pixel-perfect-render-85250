# Phase 5 Business Workflow Audit

**Date:** 2026-12-24  
**Method:** Source review of routes, server functions, permission matrix, and existing Finance/HR reports.  
**Live click-through and staging E2E:** **NOT TESTED** in this audit step.  
**Feature removal:** None. Impact notes only.

This audit separates existing workflows, confirmed bugs, and functionality that is intentionally out of current schema.

---

## How to read each workflow

For every actor:

1. Who uses it
2. Business task
3. Required information
4. Who can create / view / update / approve
5. What happens next
6. Already implemented?
7. Actual need for additional functionality?

Default matrix levels: `0` none, `1` View, `2` Edit, `3` Full. Runtime Admin edits can differ from compile-time defaults.

---

## 1. Front Desk (`front_desk_student_affairs`)

1. Front Desk staff on `/staff`.
2. Register students, manage intake, coordinate signup-fee proof, provision portal accounts.
3. Student identity, contact, program interest, registrar fields, optional counsellor, fee voucher / claim notes.
4. Create/update intake and registration. View fees. Forward/return counsellor fee-verification requests. **Must not** verify signup or university fees.
5. Student record exists; counsellor can be assigned; fee claim waits for Accounts.
6. **Implemented.** Screens: `/staff/front-desk`, `/staff/register`, `/staff/intake`. Copy states Finance verifies or waives on the fee ledger.
7. No new Front Desk module is required. Confirmed permission inconsistency: default `fees_payments = 2` currently allows university **create/claim** even though verify is denied.

**Bug vs gap:** create/claim deny is a permission defect if Front Desk should only coordinate, not record university obligations. Live student-visibility may already 403 Front Desk on those mutations; that was **NOT TESTED**.

---

## 2. Counsellors (`counsellor_consultant`)

1. Counsellors on `/staff`.
2. Own assigned students: assessment, notes, appointments, documents, applications, handover to admission.
3. Student profile, assessment fields, document requests, application choices, appointment outcomes.
4. Students Edit, counselling Full, documents Edit. Admissions default is View, so stage changes require Admission/Manager/Admin. Fee verify is not a counsellor action.
5. Handover to Admission; fee-verification request to Front Desk/Accounts; document review outcomes.
6. **Implemented.** Directory, profile workspace, appointments, documents, applications, tasks, reports, activity.
7. No new counsellor module required. Leads stay hidden unless marketing View is granted.

---

## 3. Admission Team (`admission_team`)

1. Admission officers on `/staff`.
2. Accept/return handovers, run applications, review documents, manage offers and visa steps.
3. Application, university/program, offer, deposit, CAS/I-20, visa status.
4. Admissions Full and documents Full on default matrix. Students View. University fee Edit is available; signup verify remains Accounts.
5. Application stages, offer/visa journey, document decisions.
6. **Implemented.** Pipeline and offers-visa live on staff routes. `/admin/applications` is a read-only list plus catalog subnav.
7. No new admission product is required. Admin list thinness is an oversight surface, not a missing pipeline.

---

## 4. Finance / Accounts — Fees & Payments (`accounts_banking_finance`)

1. Accounts staff and Admin/Manager.
2. Review signup and university fee queues; verify, reject, or waive; export queues.
3. Student, amount, voucher/claim reference, proof or receipt notes, decision notes for reject/waive.
4. Accounts Full on fees. Verify requires Accounts/Manager/Admin and Front Desk deny. Students and counsellors cannot verify.
5. Verified/waived signup can activate the student portal. University verify/waive can advance journey stage. Claimed is never treated as verified.
6. **Implemented** as shared `FinanceModulePage` at `/admin/finance` and `/staff/finance`.
7. Do **not** add refunds, gateways, or post-verify reversal unless the owner later defines that as essential.

**Confirmed defects for later steps:** university verify fail-open if RPC looks missing; claim lacks expected-status lock; raw signup `notes` can leak into the review UI.

---

## 5. Banking & Finance

1. Accounts, Office Ops View, Manager, Admin.
2. Office ledger drafts, posting, reversal, balances, audit.
3. Entry kind, amount, date, detail, reversal reason.
4. View `banking_finance >= 1`, mutate `>= 2`. Front Desk denied. This desk does **not** verify student fees.
5. Draft → posted → reversed, with a reversing posted row and audit event.
6. **Implemented** when finance-desk tables exist. If schema is missing, the UI tells the owner to apply `20261108160000`. FBR tab is a not-connected status panel.
7. Do **not** add GL, tax engines, or FBR filing.

**Confirmed defect:** reverse can mark the original `reversed` even if the reversing insert or audit insert fails.

---

## 6. HR (`hr_system`)

1. HR staff, Manager, Admin. Employees may submit/cancel own leave.
2. Maintain employee records, attendance, corrections, leave decisions.
3. Employee identity, optional staff profile link, attendance date/status, leave type/dates/reason, decision notes.
4. View `hr_attendance >= 1`, mutate `>= 2`, decide leave `>= 3`. Terminated employees cannot submit leave.
5. Approve sets employee `on_leave` when currently `active`. Cancel stays an employee action on pending leave.
6. **Implemented** as shared HR page. Schema statuses are `active | on_leave | terminated` only. There is no `inactive`.
7. Do **not** add payroll, recruitment, onboarding, or performance modules.

**Confirmed defects:** owner with decide rights can approve own leave in app code; attendance correction skips terminated check.

---

## 7. Office Operations (`office_ops`)

1. Office Ops staff, Admin, Manager.
2. Suppliers, inventory, purchase orders, receipts, sales orders, expenses.
3. Supplier/item identity, quantities, PO lines, expense amounts.
4. Ops Full. Default matrix also Views fees/banking/HR. Server `requireOpsView` hard-denies Accounts from Ops even if matrix View exists.
5. PO approve/receive, expense record, inventory movement.
6. **Implemented.**
7. No extra ops module required for Phase 5.

---

## 8. Management / Manager (`manager`)

1. Manager is `appRole: consultant` + `businessRole: manager`. Cannot open `/admin`.
2. Oversight across CRM and specialty desks: assign, verify fees, decide leave, view reports.
3. Same operational records as the desks being overseen.
4. Near-Full matrix. Users/Settings remain View. Matrix edits and settings writes stay admin appRole.
5. Same next states as the underlying desk action.
6. **Implemented as a permission overlay** on existing staff screens. No `/manager` route tree.
7. A dedicated management product is not required. Cited mismatch: leaderboard server allows manager, but the UI is `/admin/leaderboard`. Fixing that would be a portal-boundary change and needs owner approval. **Not removed.**

---

## 9. Students (`student` / `student_portal`)

1. Activated student portal users.
2. Track journey, upload documents, request appointments, view fees/applications, update own contact fields.
3. Linked student record after claim, documents, appointment request fields.
4. Self-only reads/writes. Cannot create applications or verify fees.
5. Staff review documents/appointments; fee verification remains staff/Accounts.
6. **Implemented.** Live reads require `portal_activated_at` after verified/waived signup fee.
7. No student payment gateway in this phase.

Public `/sign-up` creates an Auth account only. Linking happens through claim of a Front Desk registration.

---

## 10. Admin (`admin` / `super_admin`)

1. Admin portal users.
2. Oversight, accounts/roles/matrix, CMS/blog/catalog, shared specialty desks, thinner CRM lists.
3. Operational records plus org settings and website content.
4. Admin appRole bypasses module matrix. Staff portal remains closed to admin appRole.
5. Account provisioning, content publish, specialty desk mutations, report review.
6. **Implemented**, with thinner CRM lists by construction.
7. Do not clone staff workspaces into admin unless a confirmed defect requires a working admin destination.

**Confirmed navigation defects:**

- Admin dashboard links to `/staff/applications` and `/staff/students/$studentId`.
- Admin reports links to `/staff/reports`.
- Those staff routes reject admin appRole, so the links fail closed by redirecting home.

Admin students roster currently does not link names to a profile. Repairing the dashboard student-name links should send admins to an admin surface, not `/staff`.

---

## Duplicated functionality

| Area | Finding |
| --- | --- |
| Fees / Banking / HR / Ops / Marketing | Shared page components mounted at both `/admin/*` and `/staff/*`. Logic is not duplicated. |
| Reports | Admin module reports and staff officer funnel are different UIs for different jobs. |
| Activity | Admin audit log and staff activity log are parallel read surfaces. |
| Registration | Front Desk register, staff Quick register, leftover unused `portalRegisterStudent` export, student sign-up, Users & Roles student account. Not removed. |

---

## Unnecessary screens

None recommended for removal. FBR tab is already labelled as not connected. Settings notification flags are already documented as preferences.

---

## Confusing actions

- Admin dashboard “Handover / apps desk” points at consultant-only `/staff/applications`.
- HR Approve/Reject appears on the reviewer’s own pending leave when they have decide rights.
- University claim API can re-claim an already claimed row even if the UI picker only lists `due` / `rejected`.
- Digital Manager nav can add `/staff/leads` while `specialtyOnlyPathAllowed` denies non-specialty paths. Live click-path **NOT TESTED**.

---

## Incomplete workflows vs out-of-scope features

**Incomplete existing workflows (Phase 5 candidates):** university verify fallback, leave self-approve, admin-to-staff links, university claim race, desk reverse unchecked inserts, Front Desk university create/claim, attendance correction terminated check, signup note display.

**Not required additional functionality:** payroll, recruitment, refunds, payment gateways, GL, FBR filing, new management portal.

---

## Permission inconsistencies

- Front Desk fees Edit vs Front Desk verify deny.
- University export allowed at fees View; signup export requires verifier plus Front Desk deny.
- Desk viewers can load signup/university balances without a separate `fees_payments` check.
- HR RLS helpers remain role-hardcoded and can diverge from Admin matrix edits until owner SQL review.
- Finance desk live SQL remains hardcoded until `20261224130000`.

---

## Features not removed

No existing route, nav item, or desk was removed. Dual registration paths and thin admin lists are recorded only.
