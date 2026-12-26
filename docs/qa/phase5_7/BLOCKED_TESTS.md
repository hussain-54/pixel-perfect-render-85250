# Phase 5.7 Blocked Tests

**Date:** 2026-12-26

Live integration tests are **BLOCKED** because this session had no isolated Preview credentials, no authorized live test accounts, and no interactive Preview session.

Local tests do not prove live RLS correctness.

---

## Blocked live / Preview checks

| Test | Reason |
| --- | --- |
| Authorized live student document checklist | No live student JWT / Preview session |
| Unauthorized live student checklist | No live accounts |
| Counsellor assigned-student checklist | No live counsellor JWT |
| Admission staff checklist | Admission Team is live-only; no live staff account in this session |
| Missing live student checklist | No live database session |
| Unsupported live destination checklist | No live student records |
| Live document request | No live JWT |
| Live task automation sweep | No live Supabase session; unique reminder-ref index not applied |
| Live document rejection follow-up task | No live document review |
| Vercel scheduled live automation | Owner has not configured `TASK_AUTOMATION_CRON_SECRET` / admin env in this sprint; no public cron was added |
| Digital Manager live lead list/status | No live Digital Manager account |
| Front Desk live registration with proof | No live Front Desk account; demo registration fail-closes |
| Registration failure without proof on live plane | Same |
| Live appointment reschedule persistence | Demo mutation correctly requires the live data plane |
| Live appointment conflict 409 | No live appointment rows |
| Live signed document preview | Demo files have no private Storage object |
| Live admin student detail authorization | Demo admin profile worked; live RLS not executed |
| Live CMS draft/publish | Demo CMS schema not ready |
| Live consultant aggregates | Demo fixtures only |
| Live `expires_on` persist and Expiring Soon queue | No live document upload |
| Live staff upload on behalf of a student | No live Storage session |
| Live university fee evidence notes | Demo finance fail-closes |
| Live name enrichment | No live UUID records in the demo session |
| Password-reset email lifecycle | `test.skip`: needs Supabase redirect allow-list and inbox access |
| Specialty env-gated Playwright smokes | `.env.e2e` / live desk accounts unavailable |
| Interactive Vercel Preview | Previous phases recorded Deployment Protection / SSO; this sprint did not obtain an interactive Preview session |
| Production deploy / Production migration | Intentionally not run |

---

## Not counted as failures

- Demo finance live-plane errors
- Demo CMS schema-not-ready
- Demo appointment status live-plane error
- Demo counsellor preview with no private file
- Local public universities empty live catalog
- Agent-hosted false build exit 0

Those are honest fail-closed or environment results, not live-plane passes.
