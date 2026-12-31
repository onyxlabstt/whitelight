// WhiteLight push notifications.
// Called by the app right after a lifter logs a set, someone comments, or a coach makes a call.
// The caller's own login is used to check they can see the item; recipients are worked out on the server.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const r1 = (n: number) => { const x = Math.round(n * 10) / 10; return x % 1 ? x.toFixed(1) : String(x); };
const setLabel = (s: any) => `${s.lift} ${r1(+s.weight_kg)} kg × ${s.reps}`;
let vapidReady = false;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
    const admin = createClient(URL_, SERVICE);
    const { data: { user: me } } = await user.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
    if (!me) return json({ error: "Not signed in" }, 401);
    const { type, id } = await req.json();
    if (!["set", "comment", "verdict", "announce"].includes(type) || typeof id !== "string") return json({ error: "Bad request" }, 400);

    if (!vapidReady) {
      const { data: sec } = await admin.from("app_secrets").select("name, value");
      const v = Object.fromEntries((sec || []).map((x: any) => [x.name, x.value]));
      webpush.setVapidDetails(v.vapid_subject, v.vapid_public, v.vapid_private);
      vapidReady = true;
    }

    const { data: meP } = await admin.from("profiles").select("full_name").eq("id", me.id).single();
    const myName = meP?.full_name || "Someone";
    const coveredIn = async (tid: string): Promise<string[]> => { const { data, error } = await admin.rpc("covered_lifters", { p_team: tid }); if (error) throw error; return data || []; };
    const coachesOf = async (athleteId: string) => {
      const { data: all } = await admin.from("team_members").select("team_id, teams(coach_id)").eq("athlete_id", athleteId);
      const data: any[] = []; for (const r of all || []) if ((await coveredIn(r.team_id)).includes(athleteId)) data.push(r); // not on the plan: no notifications
      const heads = (data || []).map((r: any) => r.teams?.coach_id).filter(Boolean);
      const tids = (data || []).map((r: any) => r.team_id);
      const { data: asst } = tids.length ? await admin.from("team_coaches").select("coach_id").eq("approved", true).in("team_id", tids) : { data: [] };
      return [...heads, ...(asst || []).map((r: any) => r.coach_id)];
    };

    // v1.98.2: each item is notified once (a verdict once per call it gets), so repeat calls can't spam a team
    const once = async (kind: string) => { const { error } = await admin.from("notify_log").insert({ kind, item_id: id }); return !error; };
    let to: string[] = [], title = "", body = "", setId = "", kind: string = type;
    if (type === "announce") {
      const { data: a } = await user.from("announcements").select("id, team_id, author_id, body").eq("id", id).single();
      if (!a || a.author_id !== me.id) return json({ error: "Not found" }, 404);
      const { data: t } = await admin.from("teams").select("name, coach_id").eq("id", a.team_id).single();
      const mem = await coveredIn(a.team_id);
      const { data: asst } = await admin.from("team_coaches").select("coach_id").eq("approved", true).eq("team_id", a.team_id);
      to = [t?.coach_id, ...mem, ...(asst || []).map((r: any) => r.coach_id)].filter((u) => u && u !== me.id);
      title = `📣 ${t?.name || "Team"}`; body = `${myName}: ${String(a.body).slice(0, 170)}`;
      if (!(await once("announce"))) return json({ ok: true, sent: 0, repeat: true });
      const subsA = await admin.from("push_subs").select("endpoint, p256dh, auth").in("user_id", [...new Set(to)]);
      const payloadA = JSON.stringify({ title, body, url: "./?ann=1", tag: "ann-" + a.id });
      let sentA = 0;
      await Promise.all((subsA.data || []).map(async (sub: any) => { try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payloadA, { TTL: 86400 }); sentA++; } catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("push_subs").delete().eq("endpoint", sub.endpoint); } }));
      return json({ ok: true, sent: sentA });
    }
    if (type === "set" || type === "verdict") {
      // Read through the caller's login so the database rules decide if they may see it.
      const { data: s } = await user.from("sets").select("id, athlete_id, lift, weight_kg, reps, verdict, is_pr").eq("id", id).single();
      if (!s) return json({ error: "Not found" }, 404);
      setId = s.id;
      if (type === "set") {
        if (s.athlete_id !== me.id) return json({ error: "Not yours" }, 403);
        to = await coachesOf(me.id); title = `${myName} logged a set`; body = `${setLabel(s)}. Tap to review.`;
      } else {
        if (!(await coachesOf(s.athlete_id)).includes(me.id) || !s.verdict) return json({ ok: true, sent: 0 });
        to = [s.athlete_id]; kind = "verdict:" + s.verdict;
        title = s.verdict === "good" ? (s.is_pr ? "⚪⚪⚪ White lights! New PR" : "⚪⚪⚪ White lights") : "🔴🔴🔴 Red lights";
        body = `${setLabel(s)} ${s.verdict === "good" ? "was a good lift" : "was called no lift"}. Tap to see feedback.`;
      }
    } else {
      const { data: c } = await user.from("comments").select("id, set_id, author_id, body, audio_path, image_path").eq("id", id).single();
      if (!c || c.author_id !== me.id) return json({ error: "Not found" }, 404);
      const { data: s } = await admin.from("sets").select("id, athlete_id, lift, weight_kg, reps").eq("id", c.set_id).single();
      if (!s) return json({ error: "Not found" }, 404);
      setId = s.id;
      to = [s.athlete_id, ...(await coachesOf(s.athlete_id))].filter((u) => u !== me.id);
      title = `${myName} · ${setLabel(s)}`; body = c.body ? String(c.body).slice(0, 180) : c.audio_path ? "🎤 Sent a voice note" : "✏️ Sent a marked-up frame";
    }

    to = [...new Set(to)];
    if (!to.length) return json({ ok: true, sent: 0 });
    if (!(await once(kind))) return json({ ok: true, sent: 0, repeat: true });
    const { data: subs } = await admin.from("push_subs").select("endpoint, p256dh, auth").in("user_id", to);
    const payload = JSON.stringify({ title, body, url: `./?set=${setId}`, tag: `set-${setId}` });
    let sent = 0;
    await Promise.all((subs || []).map(async (sub: any) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 86400, urgency: "high" });
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("push_subs").delete().eq("endpoint", sub.endpoint);
        else console.error("push failed", e?.statusCode, e?.body);
      }
    }));
    return json({ ok: true, sent });
  } catch (e) {
    console.error(e);
    return json({ error: "Server error" }, 500);
  }
});
