// Gumroad Ping receiver: when a coach buys, cancels or renews WhiteLight Coach, Gumroad posts here
// and the coach's team plan updates by itself. Nothing in a ping is trusted on its own: every licence
// key is checked again with Gumroad's own API before a team changes.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const FREE = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tierLimit = (v: string) => { const s = String(v || ""); for (const n of [100, 50, 25, 10]) if (s.includes(String(n))) return n; return null; };
const ok = (msg = "ok") => new Response(msg, { status: 200 });

async function verify(productId: string, key: string) {
  const r = await fetch("https://api.gumroad.com/v2/licenses/verify", { method: "POST", body: new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: "false" }) });
  // v1.98.2: a Gumroad outage is not a cancelled key. Stop and change nothing; Gumroad sends the ping again.
  if (r.status >= 500 || r.status === 429) throw new Error("gumroad unavailable " + r.status);
  const j = await r.json().catch(() => { throw new Error("gumroad reply unreadable"); });
  if (!j.success) return null;
  const p = j.purchase || {};
  const active = !p.refunded && !p.chargebacked && !p.subscription_ended_at && !(p.subscription_failed_at && Date.now() - Date.parse(p.subscription_failed_at) > 7 * 864e5);
  return { p, active, limit: tierLimit(p.variants), tier: String(p.variants || "").replace(/[()]/g, "").trim(),
    status: !active ? (p.refunded || p.chargebacked ? "refunded" : "ended") : p.subscription_cancelled_at ? "cancelling" : p.subscription_failed_at ? "payment_failed" : "active" };
}
async function log(resource: string, team_id: string | null, result: string) { await admin.from("gumroad_pings").insert({ resource, team_id, result }); }

Deno.serve(async (req) => {
  if (req.method !== "POST") return ok();
  try {
    // v1.98.2: when a ping token is set, the ping URL must carry it (?token=...). Also cap pings at 120 per 10 minutes.
    const { data: tok } = await admin.from("app_secrets").select("value").eq("name", "gumroad_ping_token").maybeSingle();
    if (tok?.value && new URL(req.url).searchParams.get("token") !== tok.value) return new Response("forbidden", { status: 403 });
    const { count: recent } = await admin.from("gumroad_pings").select("id", { count: "exact", head: true }).gte("received_at", new Date(Date.now() - 6e5).toISOString());
    if ((recent || 0) > 120) return new Response("slow down", { status: 429 });
    const f = new URLSearchParams(await req.text());
    const { data: sec } = await admin.from("app_secrets").select("value").eq("name", "gumroad_product_id").single();
    const resource = f.get("resource_name") || "sale";
    if (f.get("product_id") && f.get("product_id") !== sec?.value) { await log(resource, null, "other product"); return ok(); }

    // which team: the ?team= tag on the checkout link, else an earlier sale, else the coach's sign-in email
    let team: any = null;
    const tag = f.get("url_params[team]") || "";
    const key = f.get("license_key") || "", sub = f.get("subscription_id") || "", email = (f.get("email") || f.get("purchaser_email") || "").toLowerCase();
    if (UUID.test(tag)) team = (await admin.from("teams").select("*").eq("id", tag).maybeSingle()).data;
    if (!team && sub) team = (await admin.from("teams").select("*").eq("gumroad_subscription_id", sub).maybeSingle()).data;
    if (!team && key) team = (await admin.from("teams").select("*").eq("license_key", key).maybeSingle()).data;
    if (!team && key) team = (await admin.from("teams").select("*").eq("extra_license_key", key).maybeSingle()).data;
    if (!team && email) {
      const { data: users } = await admin.auth.admin.listUsers({ perPage: 1000 });
      const u = users?.users?.find((x: any) => (x.email || "").toLowerCase() === email);
      if (u) team = (await admin.from("teams").select("*").eq("coach_id", u.id).maybeSingle()).data;
    }
    if (!team) { await log(resource, null, "no matching team"); return ok(); }
    if (team.comp) { await log(resource, team.id, "team is free for life"); return ok(); }

    const useKey = key || team.license_key;
    if (!useKey) { await log(resource, team.id, "no licence key"); return ok(); }
    if (!/^[A-Za-z0-9-]{10,80}$/.test(useKey)) { await log(resource, team.id, "licence key has a bad format"); return ok(); }
    const { data: other } = await admin.from("teams").select("id").or(`license_key.eq.${useKey},extra_license_key.eq.${useKey}`).neq("id", team.id).limit(1).maybeSingle();
    if (other) { await log(resource, team.id, "key belongs to another team"); return ok(); }
    const v = await verify(sec!.value, useKey);
    if (!v) { await log(resource, team.id, "key not valid"); return ok(); }
    // A coach can end up with two subscriptions (paid twice). Never let one ending downgrade a team the other still pays for.
    const keys = [...new Set([team.license_key, team.extra_license_key, useKey].filter(Boolean))] as string[];
    const checks: any[] = [];
    for (const k of keys) { const c = k === useKey ? v : await verify(sec!.value, k); if (c) checks.push({ k, ...c }); }
    const live = checks.filter(c => c.active).sort((x, y) => (y.limit || 0) - (x.limit || 0) || (x.status === "active" ? -1 : 1));
    const main = live[0] || checks.find(c => c.k === useKey)!;
    const dup = live.filter(c => c.k !== main.k && c.status === "active" && main.status === "active")[0] || null;
    const upd: any = { license_key: main.k, license_checked_at: new Date().toISOString(), license_status: main.status, billing_email: main.p.email || email || team.billing_email,
      gumroad_subscription_id: main.p.subscription_id || (main.k === useKey ? sub : "") || team.gumroad_subscription_id, extra_license_key: dup ? dup.k : null };
    if (main.active && main.limit) { upd.plan_limit = main.limit; upd.license_tier = main.tier; } else if (!main.active) upd.plan_limit = FREE;
    const { error: ue } = await admin.from("teams").update(upd).eq("id", team.id);
    if (ue) { await log(resource, team.id, "not saved: " + ue.message); return ok(); }
    await log(resource, team.id, `${main.status} · limit ${upd.plan_limit ?? team.plan_limit}${main.k !== useKey ? " · kept the other active subscription" : ""}${dup ? " · DUPLICATE subscription" : ""}`);
    return ok();
  } catch (e: any) { console.error(e); return String(e?.message || "").startsWith("gumroad") ? new Response("retry later", { status: 503 }) : ok("error logged"); }
});
