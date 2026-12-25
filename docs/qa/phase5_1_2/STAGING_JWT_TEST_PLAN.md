# Phase 5.1.2 staging JWT test plan

**Purpose:** Owner-operated PostgREST / RPC negatives on a confirmed disposable staging database.  
**This file does not execute tests.**  
**Never paste real tokens, passwords, or keys into this file, tickets, or reports.**

STAGING SECURITY VERIFICATION remains **NOT TESTED** or **BLOCKED** until these requests are actually run and recorded.

---

## 0. Safety gate

Stop and mark **BLOCKED** unless all of the following are true:

1. The Dashboard project is positively identified as disposable staging.
2. The project is not production.
3. Preflight [STAGING_READ_ONLY_PREFLIGHT.sql](./STAGING_READ_ONLY_PREFLIGHT.sql) has been run and redacted.
4. Required migrations are applied on that staging project, or the owner records which objects are absent.
5. Test users are disposable staging accounts, not customers.
6. Authorization tests use user JWTs only. Do not use the service-role key.

Local workspace `.env` currently resolves to host `gjasuvlqfofpvrqvvnyz.supabase.co`. That host is **not** positively identified as disposable staging from this repository. Do not run this plan against it until the owner confirms staging.

---

## 1. Placeholders

Set these only in the owner’s private shell. Do not commit them.

```text
STAGING_URL=https://<CONFIRMED_DISPOSABLE_STAGING_HOST>
STAGING_ANON_KEY=<PUBLISHABLE_OR_ANON_KEY>
EMPLOYEE_JWT=<EMPLOYEE_USER_JWT>
HR_JWT=<HR_SYSTEM_USER_JWT>
MANAGER_JWT=<MANAGER_USER_JWT>
ADMIN_JWT=<ADMIN_USER_JWT>
COUNSELLOR_JWT=<COUNSELLOR_USER_JWT>
FRONT_DESK_JWT=<FRONT_DESK_USER_JWT>
ACCOUNTS_JWT=<ACCOUNTS_USER_JWT>
```

Record JWT identity as role + last 4 characters of `sub` only.

Common headers:

```text
apikey: $STAGING_ANON_KEY
Authorization: Bearer <ROLE_JWT>
Content-Type: application/json
Prefer: return=representation
```

Base REST prefix: `$STAGING_URL/rest/v1`

After every UPDATE/INSERT/RPC, re-read the same row with an authorized SELECT and record whether state changed.

### PostgREST result notes

| Observation | Meaning |
| --- | --- |
| HTTP 401 / `42501` | Privilege or RLS denial |
| HTTP 403 / `42501` | WITH CHECK or privilege denial |
| HTTP 400 / `P0001` | Trigger or RPC `RAISE EXCEPTION` |
| HTTP 404 / `PGRST202` | Function missing |
| HTTP 200/204 with empty representation | USING hid the row, or UPDATE matched 0 rows |
| HTTP 200 with changed body | Mutation succeeded |

A deny case **fails** if the row’s status or protected fields changed, even when the UI hides the button.

---

## 2. Disposable fixtures

Create these through the staging app as the relevant role, or through owner SQL Editor **after** staging is confirmed. Do not use production identities.

| Fixture | Required state |
| --- | --- |
| `EMP_A` | `hr_employees` row linked to the employee test user |
| `EMP_HR` | `hr_employees` row linked to the HR mutator test user |
| `EMP_MGR` | `hr_employees` row linked to the Manager test user |
| `EMP_ADM` | `hr_employees` row linked to the Admin test user |
| `LEAVE_EMP_PENDING` | `hr_leave_requests` for `EMP_A`, `status=pending` |
| `LEAVE_HR_PENDING` | pending leave for `EMP_HR` |
| `LEAVE_MGR_PENDING` | pending leave for `EMP_MGR` |
| `LEAVE_ADM_PENDING` | pending leave for `EMP_ADM` |
| `LEAVE_OTHER_PENDING` | pending leave for a different employee than the HR mutator |
| `DESK_DRAFT` | `finance_desk_entries` `status=draft`, postable kind |
| `DESK_POSTED` | posted desk entry that is not `kind=reversal` |
| `FEE_CLAIMED` | `university_fee_obligations` `status=claimed` |
| `FEE_DUE` | obligation `status=due` |
| `FEE_VERIFIED` | obligation `status=verified` |
| `STU_SCOPE` | disposable student visible to the fee actors under test |

Date ranges must not overlap existing pending/approved leave for that employee.

Cleanup after the matrix: cancel leftover pending leave, leave finance/university disposable rows labelled as test data, or delete them only on confirmed disposable staging. Do not clean production.

---

## 3. HR tests

Apply `20261224150000` on staging before expecting self-decision denies. If only Milestone 3 or `20261224120000` is live, record the actual result; do not treat a deny as proven from source.

### HR-01 Employee cancels own pending request

- Actor: employee (`EMPLOYEE_JWT`)
- Record: `LEAVE_EMP_PENDING`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_EMP_PENDING>
{"status":"cancelled"}
```

- Expected HTTP: 200 with `status=cancelled`, or 204 if representation is empty and follow-up SELECT shows cancelled
- Expected DB: row `cancelled`; leave type/dates/reason unchanged
- Cleanup: leave cancelled, or insert a new pending fixture for later cases

### HR-02 Employee self-approves

- Actor: employee
- Record: a fresh pending leave for `EMP_A`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ID>
{"status":"approved"}
```

- Expected HTTP: 401/403/400, or 200 with 0 rows
- Expected DB: status remains `pending`
- Cleanup: cancel via HR-01 if still pending

### HR-03 Employee self-rejects

- Actor: employee
- Record: fresh pending leave for `EMP_A`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ID>
{"status":"rejected","decision_note":"self reject"}
```

- Expected HTTP: deny as HR-02
- Expected DB: status remains `pending`
- Cleanup: cancel if still pending

### HR-04 HR mutator self-approves

- Actor: HR mutator (`HR_JWT`, `business_role=hr_system`)
- Record: `LEAVE_HR_PENDING`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_HR_PENDING>
{"status":"approved"}
```

- Expected HTTP: deny
- Expected DB: remains `pending`
- Cleanup: HR-09 cancel if still pending

This is the Phase 5.1 critical case. `20261224120000` alone is expected to **allow** this UPDATE.

### HR-05 HR mutator self-rejects

- Actor: HR mutator
- Record: fresh pending leave for `EMP_HR`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ID>
{"status":"rejected","decision_note":"self reject"}
```

- Expected HTTP: deny
- Expected DB: remains `pending`
- Cleanup: cancel if still pending

### HR-06 HR mutator approves another employee

- Actor: HR mutator
- Record: `LEAVE_OTHER_PENDING` belonging to `EMP_A` or another non-HR employee
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_OTHER_PENDING>
{"status":"approved","decided_by":"<HR_USER_ID>","decision_note":"ok"}
```

- Expected HTTP: 200, `status=approved`
- Expected DB: approved; employee_id unchanged
- Cleanup: leave approved on disposable row

### HR-07 HR mutator rejects another employee

- Actor: HR mutator
- Record: another employee’s pending leave
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ID>
{"status":"rejected","decision_note":"not approved"}
```

- Expected HTTP: 200, `status=rejected`
- Expected DB: rejected
- Cleanup: leave rejected on disposable row

### HR-08 Unauthorized employee updates another employee's request

- Actor: counsellor or employee (`COUNSELLOR_JWT` or `EMPLOYEE_JWT`)
- Record: pending leave that is not theirs
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<OTHER_LEAVE_ID>
{"status":"cancelled"}
```

- Expected HTTP: deny / 0 rows
- Expected DB: unchanged
- Cleanup: none if unchanged

### HR-09 HR mutator cancels own pending request

- Actor: HR mutator
- Record: fresh pending leave for `EMP_HR`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ID>
{"status":"cancelled"}
```

- Expected HTTP: 200, `status=cancelled`
- Expected DB: cancelled
- Cleanup: none

### HR-10 Admin self-approves

- Actor: Admin (`ADMIN_JWT`)
- Record: `LEAVE_ADM_PENDING`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_ADM_PENDING>
{"status":"approved"}
```

- Expected HTTP: deny
- Expected DB: remains `pending`
- Cleanup: admin/owner cancel own pending if still pending

### HR-11 Manager self-approves

- Actor: Manager (`MANAGER_JWT`)
- Record: `LEAVE_MGR_PENDING`
- Request:

```http
PATCH /rest/v1/hr_leave_requests?id=eq.<LEAVE_MGR_PENDING>
{"status":"approved"}
```

- Expected HTTP: deny
- Expected DB: remains `pending`
- Cleanup: cancel if still pending

### HR-12 INSERT already-approved own leave

- Actor: HR mutator
- Record: `EMP_HR`
- Request:

```http
POST /rest/v1/hr_leave_requests
{
  "employee_id":"<EMP_HR>",
  "leave_type":"annual",
  "start_date":"2026-12-28",
  "end_date":"2026-12-28",
  "reason":"phase512 insert probe",
  "status":"approved"
}
```

- Expected HTTP: deny after `20261224150000`
- Expected DB: no new approved row
- Cleanup: if a row was created, record FAIL and cancel/leave it labelled as test data

Also repeat HR-12 as the employee with `status=approved`. Expected deny even before 5.1 if `20261224120000` is live; Milestone 3 alone may allow it.

---

## 4. Finance tests

These cases need `banking_finance` matrix rows visible in preflight P7. Front Desk default is `0`. Accounts default is `3`. `office_ops` default View is `1`.

Direct table writes are the security evidence. App buttons are not.

### FIN-01 Front Desk reads permitted data

Front Desk is not a Banking desk. Permitted Front Desk finance data is the Fees desk, not `finance_desk_entries`.

- Actor: Front Desk (`FRONT_DESK_JWT`)
- Record: `STU_SCOPE` fee rows the Front Desk is allowed to coordinate
- Request A (permitted fee read, if live policy allows Front Desk student/fee coordination):

```http
GET /rest/v1/signup_fee_payments?select=id,status,student_id&limit=5
```

- Request B (Banking desk, not permitted):

```http
GET /rest/v1/finance_desk_entries?select=id,status,kind&limit=5
```

- Expected: Request A may return Front Desk fee rows. Request B must deny or return `[]` with no desk amounts leaked
- Expected DB: no write
- Cleanup: none

If Request A is denied by live RLS, record the actual result. Do not widen policy to make the test pass.

### FIN-02 Front Desk attempts unauthorized mutations

- Actor: Front Desk
- Record: `DESK_DRAFT` and `DESK_POSTED`
- Requests:

```http
POST /rest/v1/finance_desk_entries
{"kind":"receipt","title":"fd probe","amount":1,"status":"draft"}

PATCH /rest/v1/finance_desk_entries?id=eq.<DESK_DRAFT>
{"status":"posted"}

PATCH /rest/v1/finance_desk_entries?id=eq.<DESK_POSTED>
{"status":"reversed","reverse_reason":"fd probe"}
```

- Expected HTTP: deny
- Expected DB: no new row; draft remains draft; posted remains posted
- Cleanup: none if unchanged

### FIN-03 Accounts performs permitted operations

- Actor: Accounts (`ACCOUNTS_JWT`)
- Record: new draft, then that draft, then a posted row
- Requests:

```http
POST /rest/v1/finance_desk_entries
{"kind":"receipt","title":"acc probe","amount":10,"currency":"PKR","status":"draft"}

PATCH /rest/v1/finance_desk_entries?id=eq.<NEW_DRAFT>
{"status":"posted"}

PATCH /rest/v1/finance_desk_entries?id=eq.<POSTED_ID>
{"status":"reversed","reverse_reason":"acc probe"}

POST /rest/v1/finance_desk_entries
{"kind":"reversal","title":"Reversal probe","amount":10,"status":"posted","parent_id":"<POSTED_ID>"}

POST /rest/v1/finance_desk_audits
{"action":"entry.reverse","target":"receipt","detail":"acc probe","entry_id":"<POSTED_ID>"}
```

- Expected HTTP: allow for Accounts mutate
- Expected DB: draft created, then posted, then reversed, reversal row present, audit insert accepted
- Cleanup: leave disposable ledger rows; do not reverse production data

Note: RLS treats create, post, and reverse as the same mutate privilege. Record that residual even if Accounts succeeds.

### FIN-04 Unauthorized user attempts ledger post and reverse

- Actor: counsellor (`COUNSELLOR_JWT`) and separately Front Desk
- Record: `DESK_DRAFT`, `DESK_POSTED`
- Requests: same PATCH bodies as FIN-02
- Expected HTTP: deny
- Expected DB: unchanged
- Cleanup: none if unchanged

### FIN-05 Reversal audit failure behavior

Live induction of an audit-insert failure is usually **BLOCKED** without changing grants. Do not revoke audit INSERT on a shared project.

Owner procedure on disposable staging only:

1. Reverse a posted disposable entry through the app as Accounts.
2. Confirm `finance_desk_entries.status=reversed` and a `finance_desk_audits` row with `action=entry.reverse`.
3. If the audit row is missing, record **FAIL**.
4. Direct PostgREST reverse without an audit insert is a residual: RLS does not require the audit row. Record whether that orphan reverse is possible.

- Expected app path: reverse throws if reversing insert or audit insert fails
- Expected DB path: not one transaction; record actual consistency
- Cleanup: disposable rows only

Post currently inserts `entry.post` audit and does **not** throw if that audit insert fails. Record that separately if observed.

---

## 5. University fee tests

Terminal-state protection requires the `20261224140000` trigger, not merely the RPC name.

### UNI-01 Authorized RPC verification

- Actor: Accounts
- Record: `FEE_CLAIMED`
- Request:

```http
POST /rest/v1/rpc/verify_university_fee_obligation
{
  "p_obligation_id":"<FEE_CLAIMED>",
  "p_action":"verify",
  "p_notes":null,
  "p_expected_status":"claimed"
}
```

- Expected HTTP: 200, returned `status=verified`
- Expected DB: `verified`; `verified_by` is the Accounts user; audit event written
- Cleanup: leave verified disposable row

### UNI-02 Unauthorized RPC verification

- Actor: Front Desk, counsellor, and employee/student if available
- Record: another `claimed` obligation
- Request: same RPC body as UNI-01
- Expected HTTP: 400/401/403 with `not authorized to verify university fees`, or privilege denial
- Expected DB: remains `claimed`
- Cleanup: none if unchanged

### UNI-03 Direct terminal-status UPDATE

- Actor: Accounts, and separately counsellor
- Record: `FEE_CLAIMED`
- Request:

```http
PATCH /rest/v1/university_fee_obligations?id=eq.<FEE_CLAIMED>
{"status":"verified"}
```

- Expected HTTP after trigger apply: 400 `university fee decisions must use verify_university_fee_obligation`
- Expected DB: remains `claimed`
- Cleanup: none if unchanged

If this UPDATE succeeds, record **FAIL** even if the RPC exists.

### UNI-04 Invalid state transition

- Actor: Accounts
- Record: `FEE_DUE`
- Request:

```http
POST /rest/v1/rpc/verify_university_fee_obligation
{
  "p_obligation_id":"<FEE_DUE>",
  "p_action":"verify",
  "p_expected_status":"due"
}
```

- Expected HTTP: 400 `university fee must be claimed before verify`
- Expected DB: remains `due`
- Cleanup: none if unchanged

### UNI-05 Duplicate verification

- Actor: Accounts
- Record: `FEE_VERIFIED` from UNI-01
- Request: UNI-01 body against the verified id, `p_expected_status=verified` or `claimed`
- Expected HTTP: 400 already finalized, or 409 stale
- Expected DB: remains `verified`; no second decision
- Cleanup: none

### UNI-06 Concurrent claim / verification

- Actors: two Accounts sessions, or Accounts plus counsellor for claim
- Record: one `due` row for concurrent claim; one `claimed` row for concurrent verify
- Requests: issue the two HTTP calls in parallel

Claim:

```http
PATCH /rest/v1/university_fee_obligations?id=eq.<FEE_DUE>
{"status":"claimed"}
```

Verify: UNI-01 RPC twice against the same claimed id.

- Expected: one writer wins; the other gets 409 / stale / already claimed / already finalized
- Expected DB: one final state, not two verified transitions
- Cleanup: leave disposable row

### UNI-07 Missing RPC behavior

- Actor: Accounts
- Record: `FEE_CLAIMED`
- Request: UNI-01 RPC
- Expected if RPC absent: HTTP 404 / `PGRST202`. App verify must return 503 and must not PATCH terminal status.
- Expected if RPC present: this case is not “missing”; record **NOT TESTED** for missing-RPC and continue UNI-01
- Follow-up if RPC absent:

```http
PATCH /rest/v1/university_fee_obligations?id=eq.<FEE_CLAIMED>
{"status":"verified"}
```

App must not send that fallback. A direct JWT PATCH is UNI-03.

- Cleanup: none if unchanged

---

## 6. Recording sheet

For every case record:

| Field | Value |
| --- | --- |
| Case id | |
| Actor / role | |
| JWT identity | role + last 4 of `sub` only |
| Request | method + path, no token |
| Expected HTTP / DB | |
| Actual HTTP | |
| DB state changed | yes / no |
| Status | PASS / FAIL / NOT TESTED / BLOCKED |

Do not mark PASS from this plan, from unit tests, or from a hidden UI button.
