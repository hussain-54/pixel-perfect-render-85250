# Phase 5 UI verification

Mode A `http://127.0.0.1:3000`, demo admin session. This is not production Nitro smoke.

| Surface | Result |
| --- | --- |
| `/admin/dashboard` | Loaded. Quick links stay on `/admin/students`, `/admin/applications`, `/admin/documents`, `/admin/finance`. No `/staff/*` hrefs. Empty live-plane counts shown as 0 / no students in scope. |
| Dashboard Applications link | Clicked. Landed on `/admin/applications` inside the admin shell. |
| `/admin/reports` | Loaded. No `Staff Reports` link and no `/staff/*` href. Aggregates correctly say live data plane required rather than fake zeros. |
| `/admin/finance` signup tab | Error state: live data plane required. Retry present. Not an empty-success ledger. |
| `/admin/finance` university tab | Create obligation and claim panels visible for admin. Empty queue copy present. |
| `/admin/hr` | Directory, attendance, correction, leave submit/history empty states present. No fabricated employees. |
| `/admin/banking` | Desk copy present. Live data plane required message shown. |

Not verified in this browser pass:

- Front Desk university create/claim hiding — **NOT TESTED** (no Front Desk specialty credentials)
- HR self-approve button hiding on an own pending row — **NOT TESTED** (no live leave rows)
- Mobile/tablet layouts of the changed screens — **NOT TESTED** in this pass
- Live fee verify / leave decide mutations — **NOT TESTED**
