// WhiteLight clip cleanup: deletes lifters' videos 30 days after the coach's call, unless the coach starred the set.
// Run by a coach's app at most once a day. Only touches sets of lifters the caller coaches.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Reads the assurance level from the (already verified) access token's payload.
const jwtAal = (t: string) => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal; } catch { return null; } };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization") || "";
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
    const admin = createClient(URL_, SERVICE);
    const token = auth.replace(/^Bearer\s+/i, "");
    const { data: { user: me } } = await user.auth.getUser(token);
    if (!me) return json({ error: "Not signed in" }, 401);
    // Coaches must have passed two-factor (aal2). Deleting lifters' clips is a coach action.
    if (jwtAal(token) !== "aal2") return json({ error: "Two-factor required" }, 403);
    const { data: heads } = await admin.from("teams").select("id").eq("coach_id", me.id);
    const { data: asst } = await admin.from("team_coaches").select("team_id").eq("approved", true).eq("coach_id", me.id);
    const tids = [...(heads || []).map((t: any) => t.id), ...(asst || []).map((t: any) => t.team_id)];
    if (!tids.length) return json({ ok: true, deleted: 0 });
    const { data: mem } = await admin.from("team_members").select("athlete_id").in("team_id", tids);
    const ath = [...new Set((mem || []).map((m: any) => m.athlete_id))];
    if (!ath.length) return json({ ok: true, deleted: 0 });
    const cutoff = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data: old } = await admin.from("sets").select("id, video_path, clips").in("athlete_id", ath)
      .not("video_path", "is", null).eq("starred", false).not("reviewed_at", "is", null).lt("reviewed_at", cutoff).limit(200);
    if (!old?.length) return json({ ok: true, deleted: 0 });
    // every video of the entry (v1.99.3), up to 5 each
    const paths = [...new Set(old.flatMap((s: any) => [s.video_path, ...(Array.isArray(s.clips) ? s.clips.map((c: any) => c?.path) : [])]).filter((p: any) => typeof p === "string"))] as string[];
    const { error: se } = await admin.storage.from("clips").remove(paths);
    if (se) { console.error(se); return json({ error: "Storage error" }, 500); }
    await admin.from("sets").update({ video_path: null, clips: [], video_deleted: true }).in("id", old.map((s: any) => s.id));
    return json({ ok: true, deleted: old.length });
  } catch (e) { console.error(e); return json({ error: "Server error" }, 500); }
});
