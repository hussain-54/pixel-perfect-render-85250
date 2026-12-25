# GlobalRoots — Phase 4.5 Residual Audit

**Date:** 2026-12-22  
**Baseline:** Phase 4 professionalization (CONDITIONAL GO local / NO-GO deploy)  
**Scope of this pass:** Residual evolution only. Do not redo polished shells.

## Locked decisions

1. Framer Motion (`motion`) on **public marketing surfaces only**.
2. Portals stay on CSS `gr-motion*` / `tw-animate-css` (150–250ms).
3. No schema, RLS, auth, permissions, route URLs, invented claims, commit, push, or deploy.

## Residual gaps (in scope)

| ID | Gap | Evidence | Plan action |
| --- | --- | --- | --- |
| R1 | Single elevation token | `--shadow-soft` only in `src/styles.css`; overlays use untinted Tailwind shadows | soft / raised / overlay tokens |
| R2 | No duration CSS variables | Hard-coded 150/200/250ms in utilities | `--duration-fast/base/slow` |
| R3 | `gr-enter-delay-*` unused | Defined in CSS, never applied | Use on public stagger helpers / light StatGrid where safe |
| R4 | StatCard violet/indigo accents | `STAT_CARD_TONE` in `common.tsx` | Map to navy/royal/bright + status softs |
| R5 | No scroll-triggered marketing motion | Mount-only `gr-enter` | Public `Reveal` / `Stagger` via `motion` |
| R6 | `FilterToolbar` unused | Export in `common.tsx`, zero importers | Adopt on priority desks |
| R7 | Uneven KPI chrome | `WorkspaceKpi`, report `text-3xl` tiles vs `StatCard` | Align where semantics allow |
| R8 | Finance `h-8` row actions | `FinanceDesk.tsx` Post/Reverse | Use `sm` (40px) minimum |
| R9 | Ultra-compact intake/leads selects | `h-8` / `py-1 text-xs` | Lift toward `field-control` / `sm` |
| R10 | Admin roster mobile | Seven always-visible columns, `min-w-[640px]` scroll | Progressive hide like staff students |

## Out of scope this pass

- PortalShell desktop collapse / icon rail
- Google reviews mount
- Nitro `.output/server/index.mjs` fix (report only)
- Specialty authenticated E2E without credentials
- Header search below `xl` (drawer search remains)

## Before screenshots

`docs/qa/frontend-visual/phase45/before/` — `/`, `/services`, `/student/dashboard`, `/admin/students` at 1440 and 390.
