# Phase 5.5 HR and Finance Verification

**Date:** 2026-12-26  
**Local plane:** demo admin session on Mode A.  
**Live JWT / RPC / RLS:** **NOT TESTED**

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

Signup fees and university fees remain separate ledgers. Banking desk is not a substitute for Fees & Payments.

---

## 1. HR

| Check | Result |
| --- | --- |
| Demo admin `/admin/hr` loads | **PASS** |
| Employee / attendance / leave KPIs | Honest empty `0` |
| Directory copy | `No HR employees` and `Figures are not fabricated.` |
| Fabricated employees | None observed |
| Live HR CRUD | **NOT TESTED** |
| Interactive Preview `/admin/hr` | **BLOCKED** — `phase-5-5` Preview also 307s unauthenticated-session `/admin/hr` to sign-in; live HR still unconfigured |
| Specialty HR E2E | **BLOCKED** |

Demo HR empty lists are the existing demo-plane behaviour, not a live roster.

---

## 2. Signup fees

| Check | Result |
| --- | --- |
| Demo admin `/admin/finance` signup queue | **PASS** — `Signup fee queue requires the live data plane.` |
| KPI cards | `—`, not fabricated zeros |
| Empty-ledger claim | UI states the load failed and is not an empty ledger |
| Export CSV / Excel after the fail-closed queue error | Hidden after the Phase 5.5 fix |
| Demo export previously returned `ok: true` with an empty `signup-fees.csv` | Fixed: now throws `Signup fee export requires the live data plane.` |
| Live claim / verify / waive | **NOT TESTED** |

---

## 3. University fees

| Check | Result |
| --- | --- |
| Demo admin university tab | **PASS** — `University fee queue requires the live data plane.` |
| Outstanding KPI | `—` |
| Create / claim / export controls | Hidden while the queue is in error |
| Demo queue previously returned `[]` | Already changed to fail closed before this continuation; re-verified |
| Live university fee mutations | **NOT TESTED** |
| University reverse | Out of scope; no reverse API |

---

## 4. Banking desk

| Check | Result |
| --- | --- |
| `/admin/banking?tab=statements` | Live-plane required panel; statements KPIs `—` |
| Tax payments | Tax KPIs `—`; unavailable copy |
| Fixed assets | Asset KPIs `—`; unavailable copy |
| Zero-balance ledger presentation | Not observed after the honesty fix |
| Live desk draft / post / reverse | **NOT TESTED** |

The Fees & Payments `LIVE` badge is the local Realtime connection indicator. Local Supabase client config is present, so the badge can read Live while demo sessions still refuse the live data plane. That badge is not evidence of a live fee ledger.

---

## 5. Student fee gate

Demo student dashboard showed signup fee **Not recorded** and kept portal features locked until Accounts verification or waiver. Live fee status was **NOT TESTED**.
