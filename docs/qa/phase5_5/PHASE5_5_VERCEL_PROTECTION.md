# Phase 5.5 Vercel Deployment Protection

**Date:** 2026-12-26  
**Preview under test:** Phase 5.4 `https://pixel-perfect-render-85250-b9ls6brcz-hussain-54s-projects.vercel.app`, then Phase 5.5 `https://pixel-perfect-render-85250-mssvmkqk6-hussain-54s-projects.vercel.app` and later `https://pixel-perfect-render-85250-6zcp2eopo-hussain-54s-projects.vercel.app`  
**Protection was not disabled.** Bypass tokens were not printed or copied into reports.

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## 1. Unauthenticated access

| Check | Result |
| --- | --- |
| `curl -sI` Preview `/` | HTTP 302 to `https://vercel.com/sso-api?...` |
| Response headers | `X-Robots-Tag: noindex`, `X-Frame-Options: DENY` |
| In-app browser | Landed on **Login – Vercel** |

Unauthenticated public and portal URLs are not anonymously reachable.

---

## 2. Authorized CLI access

`vercel curl` as the linked Vercel identity can bypass Deployment Protection for this project. The CLI warns that the response does not show whether the URL is public.

That bypass is enough for SSR HTML and redirect headers. It is not a substitute for interactive browser login through Vercel SSO.

---

## 3. Authenticated Preview smoke on the Phase 5.4 deployment

| Route | Result |
| --- | --- |
| `/` | HTTP 200 |
| `/about` | HTTP 200 |
| `/sign-in` | HTTP 200, title `Sign In — Global Roots Consultants` |
| `/contact` | HTTP 200 |
| `/programs` | HTTP 200 |
| `/universities` | HTTP 200 |
| `/scholarships` | HTTP 200 |
| `/resources` | HTTP 200 |
| `/blog` | 307 to `/blog?category=&q=&page=1` |
| `/blog?category=&q=&page=1` | HTTP 200, title `Blog — Global Roots Consultants`; SSR still shows loading skeletons |
| `/admin/dashboard` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/admin/hr` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/admin/finance` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/staff/dashboard` | 307 `/sign-in?redirect=%2Fstaff%2Fdashboard` |
| `/student/dashboard` | 307 `/sign-in?redirect=%2Fstudent%2Fdashboard` |

Interactive Preview browsing remains **BLOCKED** by Vercel SSO in this session.

---

## 4. Authenticated Preview smoke on the Phase 5.5 deployment

Ready Preview `dpl_G3TBihdCkAqeNXrqiE76XocjkNEW` for `a780976`. Unauthenticated `/` and the `git-phase-5-5` alias still 302 to `https://vercel.com/sso-api?...` with `X-Robots-Tag: noindex` and `X-Frame-Options: DENY`. The in-app browser landed on **Login – Vercel** for this Preview URL.

| Route | Result |
| --- | --- |
| `/` | HTTP 200; approved stats present |
| `/about` | HTTP 200 |
| `/sign-in` | HTTP 200, title `Sign In — Global Roots Consultants` |
| `/contact` | HTTP 200 |
| `/programs` | HTTP 200 |
| `/universities` | HTTP 200 |
| `/scholarships` | HTTP 200 |
| `/resources` | HTTP 200 |
| `/blog` | 307 to `/blog?category=&q=&page=1` |
| `/blog?category=&q=&page=1` | HTTP 200, title `Blog — Global Roots Consultants` |
| `/admin/dashboard` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/admin/hr` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/admin/finance` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/staff/dashboard` | 307 `/sign-in?redirect=%2Fstaff%2Fdashboard` |
| `/student/dashboard` | 307 `/sign-in?redirect=%2Fstudent%2Fdashboard` |

Interactive Preview browsing remains **BLOCKED** by Vercel SSO. Protection was not disabled.

---

## 5. Later Ready Preview for the delivery hash-update

Later Preview `dpl_2gWuoGnecbTmNgKsJqikSs8WqH8r` for `ab6942f`. Unauthenticated `/` and the `git-phase-5-5` alias still 302 to Vercel SSO with `X-Robots-Tag: noindex` and `X-Frame-Options: DENY`. The in-app browser landed on **Login – Vercel**.

| Route | Result |
| --- | --- |
| `/` | HTTP 200; approved stats present |
| `/sign-in` | HTTP 200 |
| `/admin/hr` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/admin/finance` | 307 `/sign-in?redirect=%2Fadmin%2Fdashboard` |
| `/student/dashboard` | 307 `/sign-in?redirect=%2Fstudent%2Fdashboard` |

Interactive Preview browsing remains **BLOCKED**. Protection was not disabled.

---

## 6. What was not done

- Deployment Protection was not turned off.
- No protection-bypass secret was added to the repository.
- Interactive authenticated Preview portal testing was **NOT TESTED**.
- Preview runtime logs were not used as evidence of live auth.

Owner action: keep protection enabled; complete Vercel SSO as an authorized team member; then retest Preview after isolated env vars are set and the deployment is rebuilt.
