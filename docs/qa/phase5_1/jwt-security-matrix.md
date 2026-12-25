# Phase 5.1 real JWT security matrix

**Date:** 2026-12-24  
**Target:** `gjasuvlqfofpvrqvvnyz.supabase.co`  
**Method required:** real authenticated staging JWTs against PostgREST / RPC.  
**Method used:** none. Staging JWTs, role emails/passwords, and `.env.e2e` are missing. Service-role was not used.

A UI-hidden button is not evidence. Mocked unit tests are not evidence.

Every case below is **BLOCKED** because required staging credentials or owner-applied verification access are unavailable.

JWT identity is recorded as `none` because no user session was obtained.

---

## HR leave

| Actor / role | JWT identity | Request / action | Expected | Actual HTTP / result | DB state changed | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Employee | none | UPDATE own pending leave fields without cancel | Deny. Owner UPDATE may only cancel pending leave and may not rewrite leave fields. | Not executed | Unknown | BLOCKED |
| Employee | none | UPDATE own pending leave to `approved` | Deny | Not executed | Unknown | BLOCKED |
| Employee | none | UPDATE own pending leave to `rejected` | Deny | Not executed | Unknown | BLOCKED |
| HR mutator (`hr_system`) | none | UPDATE own pending leave to `approved` | Deny | Not executed | Unknown | BLOCKED |
| HR mutator (`hr_system`) | none | UPDATE own pending leave to `rejected` | Deny | Not executed | Unknown | BLOCKED |
| HR mutator (`hr_system`) | none | UPDATE another employee's pending leave to `approved` | Allow, subject to role permissions | Not executed | Unknown | BLOCKED |
| HR mutator (`hr_system`) | none | UPDATE another employee's pending leave to `rejected` | Allow, subject to role permissions | Not executed | Unknown | BLOCKED |
| Unauthorized employee / counsellor | none | UPDATE another employee's leave | Deny | Not executed | Unknown | BLOCKED |
| Owner (employee or HR mutator) | none | UPDATE own pending leave to `cancelled` | Allow if existing business rules permit | Not executed | Unknown | BLOCKED |
| Admin / Manager | none | UPDATE own pending leave to `approved` | Deny | Not executed | Unknown | BLOCKED |
| HR mutator | none | INSERT own leave as `approved` | Deny | Not executed | Unknown | BLOCKED |

---

## Finance desk

| Actor / role | JWT identity | Request / action | Expected | Actual HTTP / result | DB state changed | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Front Desk | none | SELECT `finance_desk_entries` | Deny. Default `banking_finance = 0`. Front Desk fee queues are a different desk. | Not executed | Unknown | BLOCKED |
| Front Desk | none | INSERT / UPDATE / post / reverse finance desk rows | Deny | Not executed | Unknown | BLOCKED |
| Accounts (`accounts_banking_finance`) | none | Authorized SELECT / draft / post | Allow after matrix RLS apply | Not executed | Unknown | BLOCKED |
| Counsellor / student / HR | none | POST or reverse ledger entries | Deny | Not executed | Unknown | BLOCKED |
| Accounts | none | Reverse with audit insert failure | App throws; DB is not one transaction | Not executed | Unknown | BLOCKED |
| `office_ops` | none | SELECT desk rows | Allow View after `20261224130000`; mutate deny | Not executed | Unknown | BLOCKED |

---

## University fees

| Actor / role | JWT identity | Request / action | Expected | Actual HTTP / result | DB state changed | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Accounts / Manager / Admin | none | RPC `verify_university_fee_obligation` on a claimed row | Allow | Not executed | Unknown | BLOCKED |
| Front Desk / counsellor | none | RPC verify / reject / waive | Deny | Not executed | Unknown | BLOCKED |
| Staff JWT | none | Direct PostgREST UPDATE to `verified` / `waived` / `rejected` | Deny after trigger apply | Not executed | Unknown | BLOCKED |
| Accounts | none | Verify a `due` row, or re-verify a finalized row | Deny invalid / duplicate transition | Not executed | Unknown | BLOCKED |
| Two Accounts sessions | none | Concurrent claim or verify | One wins; stale/conflict error | Not executed | Unknown | BLOCKED |
| Accounts | none | App verify when RPC missing | Fail closed 503; no JWT UPDATE fallback | Live not executed. Source mapping only. | Unknown | BLOCKED |

Anon RPC probe found `verify_university_fee_obligation` present (HTTP 42501, not PGRST202). That is not an authorized verification test.

---

## Blocker

Real JWT negatives cannot run on this host until the owner provides disposable staging role credentials and confirms which leave / finance / university migrations are live.
