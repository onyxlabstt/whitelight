// WhiteLight plans: checks a coach's Gumroad licence key and sets how many lifters their team can have.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Reads the assurance level from the (already verified) access token's payload.
const jwtAal = (t: string) => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal; } catch { return null; } };
const FREE = 3;
const tierLimit = (v: string) => { const s = String(v || ""); for (const n of [100, 50, 25, 10]) if (s.includes(String(n))) return n; return null; };

// Gumroad didn't give a real answer (outage, rate limit, timeout). That is not a cancelled key, so no plan may change because of it.
class GumroadUnavailable extends Error {}

async function verify(productId: string, key: string) {
  const body = new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: "false" });
  let r: Response, j: any;
  try {
    r = await fetch("https://api.gumroad.com/v2/licenses/verify", { method: "POST", body, signal: AbortSignal.timeout(10000) });
    j = await r.json();
  } catch (e) { throw new GumroadUnavailable(String(e)); }
  if (r.status >= 500 || r.status === 429 || typeof j?.success !== "boolean") throw new GumroadUnavailable("status " + r.status);
  if (!j.success) return { ok: false, reason: "That licence key wasn't found. Check it matches your Gumroad receipt." };
  const p = j.purchase || {}, limit = tierLimit(p.variants);
  if (p.refunded || p.chargebacked) return { ok: false, reason: "This purchase was refunded." };
  if (p.subscription_ended_at) return { ok: false, reason: "This membership has ended. Renew it on Gumroad to unlock your team again.", ended: true };
  if (p.subscription_failed_at && Date.now() - Date.parse(p.subscription_failed_at) > 7 * 864e5) return { ok: false, reason: "The last payment failed. Update your card on Gumroad.", ended: true };
  if (!limit) return { ok: false, reason: "Couldn't tell which plan this key is for." };
  return { ok: true, limit, tier: String(p.variants || "").replace(/[()]/g, "").trim(), status: p.subscription_cancelled_at ? "cancelling" : p.subscription_failed_at ? "payment_failed" : "active" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization") || "";
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
    const admin = createClient(URL_, SERVICE);
    const token = auth.replace(/^Bearer\s+/i, "");
    const { data: { user: me } } = await user.auth.getUser(token);
    if (!me) return json({ error: "Not signed in" }, 401);
    const { action, key } = await req.json().catch(() => ({}));
    let { data: team } = await admin.from("teams").select("*").eq("coach_id", me.id).maybeSingle(), member = false;
    // A lifter's app may ask for the daily re-check too, so a plan can't be kept alive by a coach whose app never asks.
    // They only learn that it ran: no plan details, and at most once an hour per team.
    if (!team && action === "check") {
      const { data: mem } = await admin.from("team_members").select("teams(*)").eq("athlete_id", me.id).limit(1).maybeSingle();
      team = (mem as any)?.teams || null; member = !!team;
      if (member && (team.comp || !team.license_key || Date.now() - Date.parse(team.license_checked_at || 0) < 36e5)) return json({ ok: true });
    }
    if (!team) return json({ error: "Only the head coach can manage the plan." }, 403);
    // Managing the plan is a coach action, so it needs a two-factor (aal2) session.
    if (!member && jwtAal(token) !== "aal2") return json({ error: "Two-factor required" }, 403);
    const { data: sec } = await admin.from("app_secrets").select("name, value").in("name", ["gumroad_product_id", "gumroad_url"]);
    const S = Object.fromEntries((sec || []).map((x: any) => [x.name, x.value]));
    const out = (t: any, extra = {}) => member ? json({ ok: true }) : json({ ok: true, comp: t.comp, extra_license_key: t.extra_license_key || null, plan_limit: t.plan_limit, license_tier: t.license_tier, license_status: t.license_status, buy_url: S.gumroad_url, ...extra });
    if (team.comp) return out(team);
    // Each call asks Gumroad, so cap them per person: 10 key tries or 30 re-checks an hour.
    const trying = action === "activate", { data: under, error: re } = await admin.rpc("take_try", { p_user: me.id, p_kind: trying ? "licence_key" : "plan_check", p_max: trying ? 10 : 30, p_secs: 3600 });
    if (re) throw re;
    if (!under) return trying ? json({ ok: false, error: "Too many tries. Wait an hour and try again." }) : out(team);

    try {
      if (trying) {
        const k = String(key || "").trim();
        if (!/^[A-Za-z0-9-]{10,80}$/.test(k)) return json({ ok: false, error: "That doesn't look like a licence key." });
        const { data: other } = await admin.from("teams").select("id").or(`license_key.eq.${k},extra_license_key.eq.${k}`).neq("id", team.id).limit(1).maybeSingle();
        if (other) return json({ ok: false, error: "This licence key is already used by another team." });
        const v = await verify(S.gumroad_product_id, k);
        if (!v.ok) return json({ ok: false, error: v.reason });
        let extra = null; if (team.license_key && team.license_key !== k) { const o: any = await verify(S.gumroad_product_id, team.license_key); if (o.ok && o.status === "active" && v.status === "active") extra = team.license_key; }
        const { data: t, error: ue } = await admin.from("teams").update({ license_key: k, extra_license_key: extra, plan_limit: v.limit, license_tier: v.tier, license_status: v.status, license_checked_at: new Date().toISOString() }).eq("id", team.id).select().single();
        if (ue || !t) return json({ ok: false, error: "This licence key is already used by another team." });
        return out(t, { message: `Unlocked: ${v.tier}` });
      }

      // "check": re-verify the saved key (the app does this once a day)
      if (!team.license_key) return out(team);
      let v: any = await verify(S.gumroad_product_id, team.license_key);
      let upd: any = v.ok ? { plan_limit: v.limit, license_tier: v.tier, license_status: v.status } : { plan_limit: FREE, license_status: v.ended ? "ended" : "invalid" };
      if (team.extra_license_key) { // a second subscription: keep whichever is still paying, highest plan first
        const x: any = await verify(S.gumroad_product_id, team.extra_license_key);
        if (x.ok && (!v.ok || x.limit > v.limit)) { upd = { license_key: team.extra_license_key, extra_license_key: v.ok && v.status === "active" && x.status === "active" ? team.license_key : null, plan_limit: x.limit, license_tier: x.tier, license_status: x.status }; v = x; }
        else if (!x.ok || x.status !== "active" || (v.ok && v.status !== "active")) upd.extra_license_key = null;
      }
      const { data: t } = await admin.from("teams").update({ ...upd, license_checked_at: new Date().toISOString() }).eq("id", team.id).select().single();
      return out(t || team, v.ok ? {} : { message: v.reason });
    } catch (e) {
      if (!(e instanceof GumroadUnavailable)) throw e;
      console.error("gumroad unavailable, plan left as it was:", e.message);
      if (action === "activate") return json({ ok: false, error: "Couldn't reach Gumroad to check your key. Try again in a few minutes." });
      return out(team);
    }
  } catch (e) { console.error(e); return json({ error: "Server error" }, 500); }
});
