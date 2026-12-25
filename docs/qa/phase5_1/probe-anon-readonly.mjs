/** Read-only anon PostgREST probes. Never prints keys or tokens. */
import { existsSync, readFileSync } from "node:fs";

function loadEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

const env = { ...loadEnv(".env"), ...process.env };
const url = (env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || "").trim();
if (!url || !key) {
  console.log("PROBE_BLOCKED missing_url_or_anon_key");
  process.exit(0);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };

async function get(path) {
  const r = await fetch(url + path, { headers });
  const text = await r.text();
  console.log(`${path} HTTP=${r.status} snip=${text.replace(/\s+/g, " ").slice(0, 160)}`);
}

async function rpc(name, body) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  console.log(`RPC ${name} HTTP=${r.status} snip=${text.replace(/\s+/g, " ").slice(0, 180)}`);
}

console.log(`HOST=${new URL(url).host}`);
await get("/rest/v1/");
await get("/rest/v1/hr_leave_requests?select=id&limit=0");
await get("/rest/v1/hr_employees?select=id&limit=0");
await get("/rest/v1/finance_desk_entries?select=id&limit=0");
await get("/rest/v1/finance_desk_audits?select=id&limit=0");
await get("/rest/v1/university_fee_obligations?select=id&limit=0");
await get("/rest/v1/business_module_permissions?select=module&limit=0");
await rpc("can_mutate_hr", {});
await rpc("is_own_hr_employee", { p_employee_id: "00000000-0000-0000-0000-000000000000" });
await rpc("can_access_hr", {});
await rpc("can_view_finance_desk", {});
await rpc("can_mutate_finance_desk", {});
await rpc("verify_university_fee_obligation", {
  p_obligation_id: "00000000-0000-0000-0000-000000000000",
  p_action: "verify",
});
await rpc("phase51_definitely_missing_rpc", {});
