if (window.top !== window.self) { document.documentElement.style.display = "none"; try { window.top.location = window.self.location; } catch (e) {} }
// WhiteLight — coach & athlete app (Onyx Labs)
// Supabase project config. The publishable key is safe to ship in an app; the database rules protect the data.
const SUPABASE_URL = "https://wwehoyzeshhqvxjzuein.supabase.co";
const APP_VERSION = "1.99.2";
const TURNSTILE_SITE = ""; // Cloudflare Turnstile site key. Leave empty until CAPTCHA is turned on in Supabase.
const VAPID_PUBLIC = "BJcAm6FytdEPnAI4aHjNMFf5SpUhOJ4kS4tWI6fz85FtL3E7WJMfF-MaBSwLiHKsoEYmHYPpuGFqzTGFRq2h0AQ";
const SUPABASE_KEY = "sb_publishable_sHQ3NkCukCMy-lYh-U2rXA_LxqPm56v";

{
// never let the browser reuse a saved server answer: always ask the server fresh
// v1.98.2: a code that arrived in a link is only used after the person says yes to the team it names
async function confirmJoin(code, as) {
  try {
    const { data: nm, error } = await sb.rpc("team_by_code", { code });
    if (error) { toast(error.message); return false; }
    if (!nm) { toast("That invite link doesn't match a team"); return false; }
    return confirm(as === "coach" ? `Ask to coach ${nm} on WhiteLight? The head coach will need to approve you.` : `Join ${nm} on WhiteLight? Your coach will see your sets, videos and bodyweight.`);
  } catch (e) { return false; }
}
const TEAM_COLS = "id, coach_id, name, created_at, brand_color, logo_path, plan_limit, comp, license_tier, license_status, license_checked_at";
// v1.98.1: invite and coach codes, licence key and billing email only come from the server, and only to coaches of the team
async function withCodes(t) { if (!t) return t; try { const { data } = await sb.rpc("team_codes", { tid: t.id }); const c = Array.isArray(data) ? data[0] : data; if (c) Object.assign(t, c); } catch (e) {} return t; }
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: (u, o = {}) => fetch(u, { ...o, cache: "no-store" }) } });
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const fmtD = s => { if (!s) return ""; const d = parseD(s); return d.getDate() + " " + MON[d.getMonth()]; };
const daysTo = s => Math.round((parseD(s) - parseD(today())) / 864e5);
const LB = 2.20462;
const r1 = n => { const x = Math.round(n * 10) / 10; return x % 1 ? x.toFixed(1) : String(x); };
const kg = v => v == null || v === "" ? "–" : r1(+v) + " kg";
const lb = v => v == null || v === "" ? "" : r1(+v * LB) + " lb";
const both = v => v == null || v === "" ? "–" : kg(v) + " · " + lb(v);
const unit = () => (S.me && S.me.unit) || "kg";
const toKg = v => v == null ? null : unit() === "lb" ? Math.round(v / LB * 100) / 100 : v;
const fromKg = v => v == null || v === "" ? "" : unit() === "lb" ? r1(+v * LB) : r1(+v);
const statV = v => v == null ? "–" : `${kg(v)}<div class="small muted" style="font-weight:600;letter-spacing:0">${lb(v)}</div>`;
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; };
const LIFTS = ["Squat", "Bench", "Deadlift"];
const RPES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

let S = { session: null, me: null, team: null, members: [], view: "home", coachTab: "review", showReviewed: false, athleteId: null };

const liftBadge = l => { const k = { squat: "S", bench: "B", deadlift: "D" }[String(l).toLowerCase()]; return `<span class="lb ${k || ""}" aria-hidden="true">${k || "•"}</span>`; };
const AVC = ["#f4f4f5", "#fde68a", "#bfdbfe", "#fbcfe8", "#bbf7d0", "#ddd6fe", "#fed7aa"];
const avatar = n => { const t = String(n || "?").trim().split(/\s+/).map(x => x[0]).slice(0, 2).join("").toUpperCase(); let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<span class="av" style="background:${AVC[h % AVC.length]}" aria-hidden="true">${esc(t)}</span>`; };
const bigLights = (w = 150, st = "good") => `<svg width="${w}" height="${w / 3}" viewBox="0 0 300 100" aria-hidden="true"><defs><radialGradient id="g1"><stop offset="0" stop-color="${st === "no" ? "#ef4444" : "#fff"}" stop-opacity=".55"/><stop offset="1" stop-color="${st === "no" ? "#ef4444" : "#fff"}" stop-opacity="0"/></radialGradient></defs><rect x="2" y="2" width="296" height="96" rx="48" fill="#0b0b0c" stroke="#2c2c31" stroke-width="3"/>${[60, 150, 240].map(x => `<circle cx="${x}" cy="50" r="46" fill="url(#g1)"/><circle cx="${x}" cy="50" r="28" fill="${st === "no" ? "#ef4444" : "#fff"}"/>`).join("")}</svg>`;
function toast(t) { const e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2600); }
function open(html) { $("panel").innerHTML = html; $("sheet").hidden = false; }
function close() { try { killVoice(); } catch (e) {} S.voice = null; S.draw = null; S.queue = null; $("sheet").hidden = true; $("panel").innerHTML = ""; clearInterval(S.poll); if (S.openSet) { S.openSet = null; S.dirty && render(); S.dirty = false; } }
$("sheet").addEventListener("click", e => { if (e.target.id === "sheet") close(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("sheet").hidden) close(); });
const lights = st => `<span class="lights ${st === true || st === "good" ? "on" : st === "no" ? "red" : ""}" aria-hidden="true"><i></i><i></i><i></i></span>`;
function fail(e) { console.error(e); toast(e?.message || "Something went wrong. Check your connection."); }

// remember an invite code from ?join=CODE until the athlete is signed in
try { const q = new URLSearchParams(location.search), j = q.get("join"), c = q.get("coach"); if (j) localStorage.setItem("wl-join", j.toUpperCase()); if (c) localStorage.setItem("wl-coachjoin", c.toUpperCase()); if (j || c) history.replaceState(null, "", location.pathname); } catch (e) {}
const pendingJoin = () => { try { return localStorage.getItem("wl-join") || ""; } catch (e) { return ""; } };
const clearJoin = () => { try { localStorage.removeItem("wl-join"); } catch (e) {} };

// ---------- AUTH ----------
// Bot protection (v1.98): Cloudflare Turnstile, only when a site key is set
function mountCaptcha() {
  const go = () => { const el = $("cfBox"); if (!el || !window.turnstile) return; el.innerHTML = ""; S.cf = window.turnstile.render(el, { sitekey: TURNSTILE_SITE, theme: "dark", callback: t => { S.cfTok = t; }, "expired-callback": () => { S.cfTok = null; } }); };
  if (window.turnstile) return go();
  if (!document.getElementById("cfjs")) { const sc = document.createElement("script"); sc.id = "cfjs"; sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true; sc.onload = go; document.head.appendChild(sc); } else setTimeout(go, 500);
}
const captcha = async () => TURNSTILE_SITE ? S.cfTok || null : null;
function captchaReset() { S.cfTok = null; try { window.turnstile && S.cf != null && window.turnstile.reset(S.cf); } catch (e) {} }
function rAuth(mode = "in", msg = "") {
  $("fab").hidden = true; $("topRight").innerHTML = "";
  const code = pendingJoin();
  $("tabs").hidden = true;
  $("main").innerHTML = `
  <div class="authhero">${bigLights(200)}</div>
  <h1 style="text-align:center">${mode === "in" ? "Welcome back" : "Get the white lights"}</h1>
  <p class="muted">${mode === "in" ? "Sign in to log sets and see your coach's feedback." : "Log every set with video and RPE. Your coach reviews it all in one place."}</p>
  ${(() => { try { return localStorage.getItem("wl-coachjoin"); } catch (e) { return null; } })() ? `<div class="card small" style="margin-bottom:12px">You've been invited to coach a team. Create a <b>Coach</b> account and you'll join it automatically.</div>` : ""}
  ${code ? `<div class="card small" style="margin-bottom:12px">You've been invited to a team. Code <b>${esc(code)}</b> is saved and will be used after you sign in.</div>` : ""}
  <div class="seg"><button data-act="authmode" data-m="in" aria-pressed="${mode === "in"}">Sign in</button><button data-act="authmode" data-m="up" aria-pressed="${mode === "up"}">Create account</button></div>
  <form id="authForm" class="card" novalidate>
    ${mode === "up" ? `<label for="aName">Your name</label><input id="aName" autocomplete="name" required>
    <label>I am a…</label><div class="seg" style="margin:0"><button type="button" data-act="role" data-r="athlete" aria-pressed="${!S.signupRole || S.signupRole === "athlete"}">Lifter</button><button type="button" data-act="role" data-r="coach" aria-pressed="${S.signupRole === "coach"}">Coach</button></div>` : ""}
    <label for="aEmail">Email</label><input id="aEmail" type="email" autocomplete="email" required>
    <label for="aPass">Password</label><input id="aPass" type="password" autocomplete="${mode === "in" ? "current-password" : "new-password"}" minlength="${mode === "in" ? 6 : (S.signupRole === "coach" ? 8 : 12)}" required>${mode === "up" ? `<p class="small dim" id="pwHint" style="margin:4px 0 0">At least ${S.signupRole === "coach" ? 8 : 12} characters.</p>` : ""}
    ${TURNSTILE_SITE ? `<div id="cfBox" style="margin-top:12px;min-height:65px"></div>` : ""}
    <p class="err" id="aErr" aria-live="polite">${esc(msg)}</p>
    <button class="btn full" id="aBtn">${mode === "in" ? "Sign in" : "Create account"}</button>
    ${mode === "in" ? `<button type="button" class="link" data-act="forgot">Forgot password?</button>` : ""}
  </form>
  <p class="small dim" style="text-align:center;margin-top:16px">Are you a coach? <a href="coaches.html" style="color:var(--ink)">See what WhiteLight does for coaches</a></p>`;
  if (TURNSTILE_SITE) mountCaptcha();
  $("authForm").onsubmit = async e => {
    e.preventDefault(); const email = $("aEmail").value.trim(), password = $("aPass").value, btn = $("aBtn");
    const minLen = mode === "in" ? 6 : (S.signupRole === "coach" ? 8 : 12);
    if (!email || password.length < minLen) { $("aErr").textContent = `Enter your email and a password of at least ${minLen} characters.`; return; }
    const captchaToken = await captcha(); if (TURNSTILE_SITE && !captchaToken) { $("aErr").textContent = "Please complete the check above."; return; }
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      if (mode === "in") {
        const { error } = await sb.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : undefined }); captchaReset(); if (error) throw error;
      } else {
        const name = $("aName").value.trim(); if (!name) throw new Error("Enter your name.");
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name, role: S.signupRole || "athlete" }, emailRedirectTo: location.origin + location.pathname, ...(captchaToken ? { captchaToken } : {}) } }); captchaReset();
        if (error) throw error;
        if (!data.session) { rAuth("in", ""); $("main").insertAdjacentHTML("afterbegin", `<div class="card" style="margin-bottom:14px;border-color:#fff"><b>Check your email</b><p class="muted" style="margin:4px 0 0">We sent a link to ${esc(email)}. Tap it to confirm, then sign in here.</p></div>`); return; }
      }
    } catch (err) { captchaReset(); $("aErr").textContent = err.message || "Couldn't sign in."; btn.disabled = false; btn.textContent = mode === "in" ? "Sign in" : "Create account"; }
  };
}

// ---------- LOAD ----------
// ---------- TWO-FACTOR (coach accounts) ----------
// Coaches must pass a time-based authenticator code (TOTP). This is also enforced
// in the database (sessions need assurance level aal2), so it can't be skipped by
// calling the API directly with just a password.
function twoFAScreen(inner) {
  $("tabs").hidden = true;
  $("main").innerHTML = `<div class="authhero">${bigLights(170)}</div>
    <h1 style="text-align:center">Two-factor sign-in</h1>${inner}
    <p class="small dim" style="text-align:center;margin-top:16px">Coach accounts are protected with an extra code. <button class="link" data-act="signout" style="padding:0">Sign out</button></p>`;
}
async function render2FAChallenge(factorId) {
  twoFAScreen(`<p class="muted" style="text-align:center">Open your authenticator app and enter the current 6-digit code for WhiteLight.</p>
    <form id="mfaCh" class="card"><label for="mfaCode">6-digit code</label>
    <input id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" placeholder="123456" required autofocus>
    <p class="err" id="mfaErr" aria-live="polite"></p><button class="btn full">Verify</button></form>`);
  $("mfaCh").onsubmit = async ev => {
    ev.preventDefault();
    const code = $("mfaCode").value.replace(/\D/g, ""); if (code.length !== 6) { $("mfaErr").textContent = "Enter the 6-digit code."; return; }
    const btn = ev.target.querySelector("button"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) { $("mfaErr").textContent = /invalid|incorrect|expired/i.test(error.message) ? "That code didn't match. Enter the current one." : error.message; btn.disabled = false; btn.textContent = "Verify"; return; }
    S.has2FA = true; const { data: { session } } = await sb.auth.getSession(); boot(session);
  };
}
async function render2FAEnroll() {
  twoFAScreen(`<p class="muted" style="text-align:center">Set up an authenticator app (Google Authenticator, Authy, 1Password and similar). Scan the code, then enter the 6-digit number it shows.</p>
    <div class="card" id="mfaSetup"><p class="muted" style="text-align:center"><span class="spin"></span> Preparing…</p></div>`);
  try { const { data: f } = await sb.auth.mfa.listFactors(); for (const x of (f?.all || [])) if (x.status !== "verified") await sb.auth.mfa.unenroll({ factorId: x.id }); } catch (e) {}
  const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "WhiteLight " + Date.now() });
  if (error) { if ($("mfaSetup")) $("mfaSetup").innerHTML = `<p class="err">Couldn't start setup: ${esc(error.message)}</p><button class="btn ghost full" data-act="setup2fa">Try again</button>`; return; }
  const qr = data.totp.qr_code, secret = data.totp.secret, factorId = data.id;
  if (!$("mfaSetup")) return;
  $("mfaSetup").innerHTML = `<img src="${esc(qr)}" alt="Authenticator QR code" width="180" height="180" style="display:block;margin:0 auto;background:#fff;border-radius:12px;padding:8px">
    <p class="small muted" style="text-align:center;margin:12px 0 2px">Can't scan? Type this key into the app instead:</p>
    <p class="small" style="text-align:center;word-break:break-all;font-family:ui-monospace,SFMono-Regular,monospace">${esc(secret)}</p>
    <form id="mfaEn" style="margin-top:8px"><label for="mfaCode2">Enter the 6-digit code from the app</label>
    <input id="mfaCode2" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" placeholder="123456" required>
    <p class="err" id="mfaErr2" aria-live="polite"></p><button class="btn full">Turn on two-factor</button></form>`;
  $("mfaEn").onsubmit = async ev => {
    ev.preventDefault();
    const code = $("mfaCode2").value.replace(/\D/g, ""); if (code.length !== 6) { $("mfaErr2").textContent = "Enter the 6-digit code."; return; }
    const btn = ev.target.querySelector("button"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    const { error: ve } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    if (ve) { $("mfaErr2").textContent = /invalid|incorrect|expired/i.test(ve.message) ? "That code didn't match. Enter the current one." : ve.message; btn.disabled = false; btn.textContent = "Turn on two-factor"; return; }
    S.has2FA = true; const { data: { session } } = await sb.auth.getSession(); toast("Two-factor is on"); boot(session);
  };
}

// ---------- NOTIFICATIONS ----------
const notify = (type, id) => { sb.functions.invoke("notify", { body: { type, id } }).catch(() => {}); };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const pushOK = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && location.protocol === "https:";
const pushState = () => !pushOK() ? (isIOS() && !standalone() ? "needs-install" : "unsupported") : Notification.permission;
const b64u = s => { const p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function enablePush() {
  const st = pushState();
  if (st === "needs-install") return installHelp();
  if (st === "unsupported") return toast("This browser can't show notifications");
  if (st === "denied") return open(`<h2 style="margin-top:4px">Notifications are blocked</h2><p class="muted">Turn them on for WhiteLight in your phone's Settings (Settings → Notifications → WhiteLight), then come back and tap the button again.</p><button class="btn full" data-act="closeSheet">OK</button>`);
  const perm = await Notification.requestPermission(); if (perm !== "granted") { updateNotifBar(); return toast("Notifications not turned on"); }
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUBLIC) });
  const j = sub.toJSON(); const { error } = await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); if (error) throw error;
  try { localStorage.setItem("wl-push", "1"); } catch (e) {}
  updateNotifBar(); toast("Notifications on. You'll hear about new sets and replies");
}
async function resyncPush() { // keeps this phone linked to whoever is signed in
  if (pushState() !== "granted") return;
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (!sub) return;
    const j = sub.toJSON(); await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); } catch (e) {}
}
async function dropPush() { try { const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) await sb.from("push_subs").delete().eq("endpoint", sub.endpoint); } catch (e) {} }
function installHelp() {
  open(`<h2 style="margin-top:4px">Add WhiteLight to your Home Screen</h2><p class="muted">On iPhone, notifications only work once WhiteLight is on your Home Screen.</p>
    <ol class="steps"><li>Tap the <b>Share</b> button in Safari (the square with the arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open WhiteLight from your Home Screen and sign in.</li><li>Tap <b>Turn on notifications</b>.</li></ol>
    <button class="btn full" data-act="closeSheet">Got it</button>`);
}
function updateNotifBar() {
  const el = $("nbar"); if (!el) return; const st = S.me ? pushState() : "x";
  let hide = false; try { hide = localStorage.getItem("wl-nbar-hide") === "1"; } catch (e) {}
  const msg = S.me && S.me.role === "coach" ? "Get a ping when a lifter sends a set or replies." : "Get a ping when your coach calls your set or replies.";
  if (hide || !(st === "default" || st === "needs-install")) { el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  el.innerHTML = `<div class="nb"><div><b>Turn on notifications</b><div class="small muted">${msg}</div></div><div class="row" style="gap:6px"><button class="btn" style="min-height:40px;padding:0 14px" data-act="enablePush">${st === "needs-install" ? "How" : "Turn on"}</button><button class="link small" data-act="hideNbar" aria-label="Dismiss">✕</button></div></div>`;
}

// ---------- VIDEO ----------
const MAX_SECS = 60;
const vidMeta = file => new Promise(res => { const v = document.createElement("video"), u = URL.createObjectURL(file); v.preload = "metadata"; v.muted = true; v.playsInline = true;
  const done = r => { URL.revokeObjectURL(u); res(r); }; v.onloadedmetadata = () => done({ d: v.duration, w: v.videoWidth, h: v.videoHeight }); v.onerror = () => done(null); setTimeout(() => done(null), 8000); v.src = u; });
function pickMime() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  for (const m of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return null;
}
// Re-plays the clip into a 720p canvas and records it at a lower bitrate. Runs at the clip's real speed.
// If anything goes wrong it returns the original file, so an upload never fails because of this step.
async function shrinkVideo(file, onProg) {
  const mime = pickMime(), meta = await vidMeta(file);
  if (!mime || !meta || !meta.w || !isFinite(meta.d)) return file;
  const short = Math.min(meta.w, meta.h);
  if (file.size < 12 * 1048576 && short <= 720) return file;
  const k = Math.min(1, 720 / short), W = Math.round(meta.w * k / 2) * 2, H = Math.round(meta.h * k / 2) * 2;
  return new Promise(resolve => {
    const u = URL.createObjectURL(file), v = document.createElement("video"), c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = W; c.height = H; v.muted = true; v.playsInline = true; v.src = u;
    v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none"; document.body.appendChild(v);
    const chunks = []; let rec, stopped = false, last = Date.now(), watch;
    const finish = blob => { if (stopped) return; stopped = true; clearInterval(watch); try { rec && rec.state !== "inactive" && rec.stop(); } catch (e) {} v.pause(); v.remove(); URL.revokeObjectURL(u);
      if (!blob || blob.size < 10000 || blob.size > file.size * 0.85) return resolve(file);
      const ext = blob.type.includes("mp4") ? "mp4" : "webm"; resolve(new File([blob], "clip." + ext, { type: blob.type.split(";")[0] })); };
    try {
      rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 2500000 });
      rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      rec.onstop = () => { stopped || (stopped = true, clearInterval(watch), v.remove(), URL.revokeObjectURL(u), (() => { const blob = new Blob(chunks, { type: mime });
        if (blob.size < 10000 || blob.size > file.size * 0.85) return resolve(file); const ext = mime.includes("mp4") ? "mp4" : "webm"; resolve(new File([blob], "clip." + ext, { type: mime.split(";")[0] })); })()); };
      const draw = () => { if (stopped) return; g.drawImage(v, 0, 0, W, H); if (v.currentTime) { last = Date.now(); onProg && onProg(Math.min(1, v.currentTime / meta.d)); }
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw); else requestAnimationFrame(draw); };
      v.onended = () => { g.drawImage(v, 0, 0, W, H); setTimeout(() => { try { rec.stop(); } catch (e) { finish(null); } }, 120); };
      v.onerror = () => finish(null);
      watch = setInterval(() => { if (Date.now() - last > 8000) finish(null); }, 1000);
      v.play().then(() => { rec.start(1000); draw(); }).catch(() => finish(null));
    } catch (e) { finish(null); }
  });
}
// Uploads straight to storage so we can show real progress.
async function uploadClip(path, blob, onProg, bucket = "clips") {
  const { data: { session } } = await sb.auth.getSession();
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`);
    x.setRequestHeader("Authorization", "Bearer " + session.access_token); x.setRequestHeader("apikey", SUPABASE_KEY);
    x.setRequestHeader("Content-Type", blob.type || "video/mp4"); x.setRequestHeader("x-upsert", "false"); x.setRequestHeader("cache-control", "3600");
    x.upload.onprogress = e => e.lengthComputable && onProg(e.loaded / e.total);
    x.onload = () => { if (x.status < 300) return res(); let m = "Upload failed (" + x.status + ")"; try { m = JSON.parse(x.responseText).message || m; } catch (e) {} rej(new Error(m)); };
    x.onerror = () => rej(new Error("Upload failed. Check your connection and try again."));
    x.send(blob);
  });
}
// v1.98.3: deleting a set or an account also deletes the files that belong to it.
// Storage doesn't report files it skipped, so a folder is listed again until it is empty; if it won't empty, stop.
async function emptyFolder(bucket, folder) {
  for (let before = null; ;) {
    const { data: files, error } = await sb.storage.from(bucket).list(folder, { limit: 100 }); if (error) throw error;
    if (!files.length) return;
    const now = files.map(f => f.name).join(); if (now === before) throw new Error("Some files couldn't be deleted. Try again."); before = now;
    const { error: re } = await sb.storage.from(bucket).remove(files.map(f => folder + "/" + f.name)); if (re) throw re;
  }
}
// voice notes and drawings on a lifter's sets, including the ones their coach sent. Pass one set's id, or nothing for all of my sets.
async function deleteSetMedia(setId) {
  for (let from = 0; ; from += 100) {
    let q = sb.from("comments").select("id, audio_path, image_path, sets!inner(athlete_id)").eq("sets.athlete_id", S.me.id).or("audio_path.not.is.null,image_path.not.is.null");
    if (setId) q = q.eq("set_id", setId);
    const { data, error } = await q.order("id").range(from, from + 99); if (error) throw error;
    const paths = data.flatMap(c => [c.audio_path, c.image_path]).filter(Boolean);
    if (paths.length) { const { error: re } = await sb.storage.from("media").remove(paths); if (re) throw re; }
    if (data.length < 100) return;
  }
}
const mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + " MB";

async function boot(session) {
  S.session = session;
  if (!session) { S.me = null; rAuth("in"); return; }
  try {
    const uid = session.user.id;
    let { data: me, error } = await sb.from("profiles").select("*").eq("id", uid).single(); if (error) throw error;
    S.me = me;
    if (me.role === "coach") {
      // Two-factor is required for coaches, and the database enforces it (aal2).
      // Make them enrol or enter their code before any team data is requested.
      try {
        const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal && aal.currentLevel !== "aal2") {
          const { data: f } = await sb.auth.mfa.listFactors();
          const vf = (f && f.totp || [])[0];
          return vf ? render2FAChallenge(vf.id) : render2FAEnroll();
        }
        S.has2FA = true;
      } catch (e) { return render2FAEnroll(); }
      let cj = null; try { cj = localStorage.getItem("wl-coachjoin"); } catch (e) {}
      if (cj && !(await confirmJoin(cj, "coach"))) { try { localStorage.removeItem("wl-coachjoin"); } catch (e) {} }
      else if (cj) { const { data: cd, error: ce } = await sb.rpc("join_as_coach", { code: cj }); try { localStorage.removeItem("wl-coachjoin"); } catch (e) {} toast(ce ? ce.message : cd ? "Request sent. The head coach needs to approve you" : "That coach code doesn't match a team"); }
      const { data: teams, error: te } = await sb.from("teams").select(TEAM_COLS).eq("coach_id", uid).order("created_at"); if (te) throw te;
      S.team = teams[0] || null; S.pendingCoach = false;
      if (!S.team) { const { data: tc } = await sb.from("team_coaches").select(`team_id, approved, teams(${TEAM_COLS})`).eq("coach_id", uid).order("approved", { ascending: false }).limit(1);
        const row = tc?.[0]; if (row && row.approved === false) S.pendingCoach = true; else S.team = row?.teams || null; }
      await withCodes(S.team);
      S.isHead = !!S.team && S.team.coach_id === uid;
      if (S.team) { await loadMembers(); maybeCleanup(); maybeCheckPlan(); }
    } else {
      const code = pendingJoin();
      if (code && !(await confirmJoin(code, "lifter"))) clearJoin();
      else if (code) { const { data: jd, error: je } = await sb.rpc("join_team", { code }); clearJoin(); if (je) toast(je.message); else toast(jd ? "You joined the team" : "That invite code doesn't match a team"); }
      const { data: mem, error: me2 } = await sb.from("team_members").select("*, teams(name, coach_id, brand_color, logo_path)").eq("athlete_id", uid).limit(1); if (me2) throw me2;
      S.membership = mem[0] || null;
      if (S.membership) { const { data: c } = await sb.from("profiles").select("full_name").eq("id", S.membership.teams.coach_id).maybeSingle(); S.coachName = c?.full_name || "your coach"; }
    }
    render(); resyncPush();
    const qs = new URLSearchParams(location.search), dl = qs.get("set"); if (dl || qs.get("ann")) history.replaceState(null, "", location.pathname); if (dl) openSet(dl);
  } catch (e) { fail(e); $("main").innerHTML = `<div class="empty">Couldn't load your account.<br><button class="btn ghost" style="margin-top:12px" data-act="reload">Try again</button></div>`; }
}
async function loadMembers() {
  const { data, error } = await sb.from("team_members").select("*, profiles(*)").eq("team_id", S.team.id); if (error) throw error;
  S.members = data.sort((a, b) => (a.profiles?.full_name || "").localeCompare(b.profiles?.full_name || ""));
  try { const { data: notes, error: ne } = await sb.from("member_notes").select("athlete_id, notes").eq("team_id", S.team.id); if (!ne) { const map = Object.fromEntries((notes || []).map(n => [n.athlete_id, n.notes])); for (const m of S.members) m.coach_notes = map[m.athlete_id] ?? null; } } catch (e) {}
}

function render() {
  if (!S.me) return rAuth("in");
  $("topRight").innerHTML = `<button class="btn ghost" style="min-height:44px;padding:0 14px" data-act="menu" aria-label="Account menu">${esc((S.me.full_name || "Me").split(" ")[0])}</button>`;
  updateNotifBar();
  if (S.me.role === "coach") return rCoach();
  return rAthlete();
}

// ---------- SETS (shared) ----------
async function fetchSets(q) {
  let r = sb.from("sets").select("*, profiles!sets_athlete_id_fkey(full_name), comments(id, body, author_id, created_at, audio_path, image_path)").order("created_at", { ascending: false }).limit(60);
  if (q.starred) r = r.eq("starred", true);
  if (q.athlete) r = r.eq("athlete_id", q.athlete);
  if (q.unreviewed) r = r.is("reviewed_at", null);
  const [{ data, error }] = await Promise.all([r, loadReads()]); if (error) throw error; return data;
}
function nameOf(id) { if (id === S.me.id) return "You"; if (S.names?.[id]) return S.names[id]; if (S.me.role === "athlete") return S.coachName || "Coach"; const m = S.members.find(x => x.athlete_id === id); return m?.profiles?.full_name || "Coach"; }
const ago = t => { const m = Math.round((Date.now() - new Date(t)) / 6e4); if (m < 1) return "now"; if (m < 60) return m + "m"; const h = Math.round(m / 60); if (h < 24) return h + "h"; const d = new Date(t); return d.getDate() + " " + MON[d.getMonth()]; };
function verdictPill(v) { return v === "good" ? `<span class="pill ok">${lights("good")} Good lift</span>` : v === "no" ? `<span class="pill bad">${lights("no")} No lift</span>` : `<span class="pill warn">${lights(null)} Pending</span>`; }
function setCard(s, opts = {}) {
  const coach = S.me.role === "coach", done = !!s.verdict;
  const cm = (s.comments || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at)), last = cm[cm.length - 1];
  const fresh = isFresh(s), lastTxt = c => c.body || (c.audio_path ? "🎤 Voice note" : c.image_path ? "✏️ Marked-up frame" : "");
  return `<article class="card set tap" data-set="${s.id}" data-open="${s.id}" data-v="${s.verdict || "pending"}" data-lift="${esc(s.lift)}" role="button" tabindex="0" aria-label="Open ${esc(s.lift)} set">
    <div class="row sp" style="align-items:flex-start"><div>
      ${opts.showName ? `<div class="small muted" style="font-weight:600">${esc(s.profiles?.full_name || "")}</div>` : ""}
      <div class="lift">${liftBadge(s.lift)}${esc(s.lift)}</div><div class="small dim">${fmtD(s.performed_on)}${s.video_path ? " · 🎥 Video" : s.video_deleted ? " · Clip cleared" : ""}${s.starred ? " · ★" : ""}</div></div>
      <div style="text-align:right"><div class="num">${kg(s.weight_kg)} × ${s.reps}${s.set_count > 1 ? ` <span class="small muted">× ${s.set_count} sets</span>` : ""}</div><div class="small muted">${lb(s.weight_kg)}${s.rpe != null ? ` · RPE ${+s.rpe}` : ""}</div></div></div>
    ${s.is_pr ? `<div class="pill" style="margin-top:10px;color:#fff;background:#2a2a30">New PR · ${esc(s.lift)} ${kg(s.weight_kg)}</div>` : ""}
    <div class="row sp wrapr" style="margin-top:12px">${verdictPill(s.verdict)}
      ${coach && !done ? `<span class="row" style="gap:8px"><button class="btn nolift" data-act="verdict" data-v="no" data-id="${s.id}">${lights("no")} No lift</button><button class="btn" style="min-height:44px" data-act="verdict" data-v="good" data-id="${s.id}">${lights("good")} Good lift</button></span>` : ""}</div>
    <div class="peek${fresh ? " new" : ""}">${last ? `<span class="pk"><b>${esc(nameOf(last.author_id))}:</b> ${esc(lastTxt(last))}</span>` : `<span class="pk dim">${coach ? "Tap to watch and give feedback" : "No feedback yet. Tap to open"}</span>`}<span class="cnt">${fresh ? `<span class="udot" aria-label="Unread"></span>` : ""}💬 ${cm.length}${fresh ? ` <i>New</i>` : ""} ›</span></div>
  </article>`;
}
function bubbles(cm) {
  if (!cm.length) return `<p class="dim small" style="text-align:center;margin:8px 0 4px">${S.me.role === "coach" ? "No feedback yet. Tell them what you saw." : "No feedback yet. Your coach's notes will show here."}</p>`;
  return cm.map(c => { const mine = c.author_id === S.me.id; return `<div class="bub${mine ? " me" : ""}"><div class="who">${esc(nameOf(c.author_id))} · ${ago(c.created_at)}</div>${c.video_t != null ? `<button class="tchip" data-act="seek" data-t="${+c.video_t}">▶ ${fmtT(c.video_t)}</button>` : ""}${c.audio_path ? `<div class="aud" data-aud="${esc(c.audio_path)}"><span class="spin"></span> Voice note</div>` : ""}${c.image_path ? `<div class="mimg" data-img="${esc(c.image_path)}"><span class="spin"></span></div>` : ""}${c.body ? `<p>${esc(c.body)}</p>` : ""}</div>`; }).join("");
}
async function loadSet(id) {
  const { data, error } = await sb.from("sets").select("*, profiles!sets_athlete_id_fkey(full_name), comments(id, body, author_id, created_at, audio_path, image_path, video_t)").eq("id", id).single(); if (error) throw error;
  data.comments = (data.comments || []).sort((a, b) => a.created_at.localeCompare(b.created_at));
  S.names = S.names || {}; const unknown = [...new Set(data.comments.map(c => c.author_id))].filter(x => x !== S.me.id && !S.names[x]);
  if (unknown.length) { const { data: ps } = await sb.from("profiles").select("id, full_name").in("id", unknown); for (const p of ps || []) S.names[p.id] = p.full_name; }
  return data;
}
async function openSet(id) {
  open(`<div style="padding:40px 0;text-align:center"><span class="spin"></span></div>`); S.openSet = id;
  let s; try { s = await loadSet(id); } catch (e) { close(); return fail(e); }
  if (S.openSet !== id || $("sheet").hidden) return;
  const coach = S.me.role === "coach", done = !!s.verdict;
  S.pinT = null; endDraw(); killVoice(); S.voice = null; markRead(s.id);
  const q = S.queue && coach ? `<div class="qbar"><span class="small muted">Review ${S.queueTotal - S.queue.length + 1} of ${S.queueTotal}</span><span class="row" style="gap:12px">${S.queue.length > 1 ? `<button class="link small" data-act="skipQ" data-id="${s.id}">Skip ›</button>` : ""}<button class="link small" data-act="closeSheet">Exit</button></span></div>` : "";
  open(`<div class="detail" data-set="${s.id}" data-lift="${esc(s.lift)}">${q}
    <div class="row sp" style="align-items:flex-start"><div>
      ${coach ? `<div class="small muted" style="font-weight:600">${esc(s.profiles?.full_name || "")}</div>` : ""}
      <div class="lift" style="font-weight:800;font-size:20px;display:flex;align-items:center;gap:8px">${liftBadge(s.lift)}${esc(s.lift)}</div><div class="small dim">${fmtD(s.performed_on)}</div></div>
      <div style="text-align:right"><div class="num">${kg(s.weight_kg)} × ${s.reps}${s.set_count > 1 ? ` <span class="small muted">× ${s.set_count} sets</span>` : ""}</div><div class="small muted">${lb(s.weight_kg)}${s.rpe != null ? ` · RPE ${+s.rpe}` : ""}</div></div></div>
    ${s.is_pr ? `<div class="pill" style="margin-top:10px;color:#fff;background:#2a2a30">New PR · ${esc(s.lift)} ${kg(s.weight_kg)}</div>` : ""}
    ${s.notes ? `<div class="note"><b>${coach ? "Lifter's note" : "Your note"}</b><p>${esc(s.notes)}</p></div>` : ""}
    ${s.video_path ? `<div class="vid" id="v-${s.id}"><div class="vbtn" style="display:grid;place-items:center"><span><span class="spin"></span> Loading video…</span></div></div>` : ""}
    ${videoTools(s)}
    <div class="row sp wrapr" style="margin-top:12px">${verdictPill(s.verdict)}
      ${coach ? (done ? `<button class="link small" data-act="verdict" data-v="" data-id="${s.id}">Change call</button>` : `<span class="row" style="gap:8px"><button class="btn nolift" data-act="verdict" data-v="no" data-id="${s.id}">${lights("no")} No lift</button><button class="btn" style="min-height:44px" data-act="verdict" data-v="good" data-id="${s.id}">${lights("good")} Good lift</button></span>`) : (!done ? `<button class="link small" data-act="delset" data-id="${s.id}">Delete</button>` : "")}</div>
    ${s.verdict === "good" ? `<button class="btn ${s.is_pr ? "" : "ghost "}full" style="margin-top:12px" data-act="sharePR" data-id="${s.id}">${s.is_pr ? "📸 Share your PR card" : "📸 Share card"}</button>` : ""}
    ${coach && s.video_path ? `<div class="row" style="margin-top:10px"><button class="tb" data-act="star" data-id="${s.id}" data-on="${s.starred ? 1 : 0}" aria-pressed="${!!s.starred}">${s.starred ? "★ Starred" : "☆ Star"}</button><span class="small dim">Starred clips are kept. Others clear 30 days after the call.</span></div>` : ""}
    <h3 class="thhead">Feedback</h3>
    <div class="thread" id="thread">${bubbles(s.comments)}</div>
    <div class="pin" id="pinChip" hidden></div>
    <div class="vbar" id="voiceBar" hidden></div>
    <form class="cform" data-cform="${s.id}"><button type="button" class="mic" data-act="vrec" aria-label="Record a voice note">🎤</button><textarea rows="1" placeholder="${coach ? "Feedback for this set…" : "Reply to your coach…"}" aria-label="Write a message" maxlength="2000"></textarea><button class="btn" type="submit">Send</button></form>
  </div>`);
  S.threadN = s.comments.length;
  if (s.video_path) { const { data, error } = await sb.storage.from("clips").createSignedUrl(s.video_path, 3600); const v = $("v-" + s.id);
    if (v) v.innerHTML = error ? `<p class="err" style="padding:12px">Couldn't load the video.</p>` : `<video src="${esc(data.signedUrl)}" crossorigin="anonymous" controls playsinline preload="metadata" ${S.queue ? "autoplay muted" : ""}></video>`; }
  hydrateMedia($("thread"));
  clearInterval(S.poll); S.poll = setInterval(refreshThread, 8000);
}
async function refreshThread() {
  const id = S.openSet, t = $("thread"); if (!id || !t || $("sheet").hidden) { clearInterval(S.poll); return; }
  const { data } = await sb.from("comments").select("id, body, author_id, created_at, audio_path, image_path, video_t").eq("set_id", id).order("created_at");
  if (data && data.length !== S.threadN && $("thread")) { S.threadN = data.length; $("thread").innerHTML = bubbles(data); hydrateMedia($("thread")); markRead(id); }
}

// ---------- PROGRESS (v1.4) ----------
// Estimated 1RM from weight, reps and RPE using the standard RPE chart (RPE 10 row, shifted by reps in reserve).
const PCT = [100, 95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68];
const pctAt = i => i <= 12 ? PCT.at(i - 1) : 68 - (i - 12) * 2.9;
function e1rm(w, r, rpe) {
  w = +w; r = +r; if (!(w > 0) || !(r > 0)) return null;
  const e = r + (10 - (rpe == null ? 10 : +rpe)); if (e > 15) return null;
  const lo = Math.max(1, Math.floor(e)), f = e - lo, pct = f ? pctAt(lo) + (pctAt(lo + 1) - pctAt(lo)) * f : pctAt(lo);
  return w / (pct / 100);
}
const mainLift = l => { const k = String(l || "").trim().toLowerCase(); return k === "squat" ? "Squat" : k === "bench" || k === "bench press" ? "Bench" : k === "deadlift" ? "Deadlift" : null; };
const r25 = v => Math.round(v / 2.5) * 2.5;
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const weekStart = d => { const x = parseD(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); };
async function loadHistory(q) {
  let r = sb.from("sets").select("athlete_id, lift, weight_kg, reps, set_count, rpe, performed_on, verdict, plan_ref").order("performed_on").limit(3000);
  if (q.athlete) r = r.eq("athlete_id", q.athlete); if (q.since) r = r.gte("performed_on", q.since);
  const { data, error } = await r; if (error) throw error; return data || [];
}
function liftStats(sets) { // per main lift: daily best e1RM series, best in last 28 days and in the 28 before
  const out = {};
  for (const L of LIFTS) out[L] = { days: {}, now: null, prev: null, meets: {} };
  const a28 = daysAgo(28), a56 = daysAgo(56);
  for (const s of sets) {
    const L = mainLift(s.lift); if (!L || s.verdict === "no") continue;
    const e = e1rm(s.weight_kg, s.reps, s.rpe); if (!e) continue; const o = out[L], d = String(s.performed_on).slice(0, 10);
    if (!o.days[d] || e > o.days[d]) o.days[d] = e;
    if (s.meet) { o.meets = o.meets || {}; o.meets[d] = Math.max(o.meets[d] || 0, e); }
    if (d > a28) o.now = Math.max(o.now || 0, e); else if (d > a56) o.prev = Math.max(o.prev || 0, e);
  }
  return out;
}
function teamTrend(sets) { // est. total now vs the 4 weeks before
  const st = liftStats(sets), now = LIFTS.map(L => st[L].now), prev = LIFTS.map(L => st[L].prev);
  const tot = now.every(Boolean) ? now.reduce((a, b) => a + b, 0) : null, ptot = prev.every(Boolean) ? prev.reduce((a, b) => a + b, 0) : null;
  return { st, tot, diff: tot && ptot ? tot - ptot : null };
}
const setsIn = s => +s.set_count || 1; // one logged entry can cover several sets
function weekStats(sets) {
  const ws = weekStart(today()), wk = sets.filter(s => String(s.performed_on).slice(0, 10) >= ws);
  const rp = wk.filter(s => s.rpe != null), vol = wk.reduce((a, s) => a + (+s.weight_kg || 0) * (+s.reps || 0) * setsIn(s), 0);
  const weeks = new Set(sets.map(s => weekStart(String(s.performed_on).slice(0, 10)))); let streak = 0;
  const c = parseD(ws); if (!weeks.has(ymd(c))) c.setDate(c.getDate() - 7);
  while (weeks.has(ymd(c))) { streak++; c.setDate(c.getDate() - 7); }
  return { n: wk.reduce((a, s) => a + setsIn(s), 0), vol, rpe: rp.length ? rp.reduce((a, s) => a + +s.rpe * setsIn(s), 0) / rp.reduce((a, s) => a + setsIn(s), 0) : null, good: wk.filter(s => s.verdict === "good").length, streak };
}
function chartSVG(days, meets = {}) {
  const pts = Object.entries(days).sort((a, b) => a[0].localeCompare(b[0]));
  if (pts.length < 2) return "";
  const W = 340, H = 150, L = 8, R = 8, T = 14, B = 26;
  const t = d => parseD(d).getTime(), t0 = t(pts[0][0]), t1 = t(pts.at(-1)[0]);
  const vs = pts.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), pad = Math.max(2.5, (hi - lo) * 0.15), y0 = lo - pad, y1 = hi + pad;
  const X = d => L + (t1 === t0 ? (W - L - R) / 2 : (t(d) - t0) / (t1 - t0) * (W - L - R)), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const line = pts.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ");
  const area = `M${X(pts[0][0]).toFixed(1)},${H - B} L${line.replace(/ /g, " L")} L${X(pts.at(-1)[0]).toFixed(1)},${H - B} Z`;
  const best = pts.reduce((a, p) => p[1] > a[1] ? p : a);
  return `<svg class="pchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Estimated max over time">
    <defs><linearGradient id="pg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <line x1="${L}" x2="${W - R}" y1="${Y(best[1]).toFixed(1)}" y2="${Y(best[1]).toFixed(1)}" stroke="#3f3f46" stroke-dasharray="3 4"/>
    <path d="${area}" fill="url(#pg)"/><polyline points="${line}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 6px rgba(255,255,255,.5))"/>
    ${pts.map(p => meets[p[0]] ? `<path d="M${X(p[0]).toFixed(1)} ${(Y(p[1]) - 7).toFixed(1)}l7 7l-7 7l-7 -7z" fill="#fbbf24" stroke="#0b0b0c" stroke-width="1.5"/>` : `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${p === best ? 4.5 : 3}" fill="${p === best ? "#fff" : "#0b0b0c"}" stroke="#fff" stroke-width="1.6"/>`).join("")}
    <text x="${L}" y="${H - 6}" fill="#71717a" font-size="11">${fmtD(pts[0][0])}</text><text x="${W - R}" y="${H - 6}" fill="#71717a" font-size="11" text-anchor="end">${fmtD(pts.at(-1)[0])}</text>
  </svg>`;
}
function progressHTML(sets, who) {
  const st = liftStats(sets), w = weekStats(sets.filter(x => !x.meet));
  if (!S.plift || !st[S.plift]) S.plift = LIFTS.slice().sort((a, b) => Object.keys(st[b].days).length - Object.keys(st[a].days).length)[0];
  const o = st[S.plift], n = Object.keys(o.days).length, cur = o.now || Math.max(0, ...Object.values(o.days)) || null;
  const diff = o.now && o.prev ? o.now - o.prev : null, chart = chartSVG(o.days, o.meets), hasMeet = Object.keys(o.meets).length > 0;
  const tot = LIFTS.map(L => st[L].now).every(Boolean) ? LIFTS.reduce((a, L) => a + st[L].now, 0) : null;
  const chg = d => d == null ? "" : `<span class="chg ${d > 0.4 ? "up" : d < -0.4 ? "down" : "flat"}">${d > 0.4 ? "▲ " + r1(d) + " kg" : d < -0.4 ? "▼ " + r1(-d) + " kg" : "Holding steady"}</span>`;
  return `<div class="card">
    <div class="seg3">${LIFTS.map(L => `<button data-act="plift" data-l="${L}" aria-pressed="${L === S.plift}">${liftBadge(L)}${L}</button>`).join("")}</div>
    <div class="row sp" style="align-items:flex-end;margin-top:12px"><div><div class="small muted" style="font-weight:600">Estimated max</div><div class="num" style="font-family:var(--cond);font-weight:800;font-size:40px;line-height:1">${cur ? r25(cur) + " kg" : "–"}</div><div class="small muted">${cur ? r1(r25(cur) * LB) + " lb" : "No " + S.plift.toLowerCase() + " sets yet"}</div></div>
      <div style="text-align:right">${chg(diff)}<div class="small dim" style="margin-top:4px">${diff != null ? "vs the 4 weeks before" : n ? n + " session" + (n > 1 ? "s" : "") + " logged" : ""}</div></div></div>
    ${chart || `<div class="empty" style="margin-top:12px;padding:18px">${n ? "Log one more " + S.plift.toLowerCase() + " session to draw the line." : (who === "coach" ? "No " + S.plift.toLowerCase() + " sets logged yet." : "Log " + S.plift.toLowerCase() + " sets with reps and RPE to see your progress.")}</div>`}
    ${hasMeet ? `<div class="small" style="margin-top:6px;color:var(--warn)">◆ Meet result (made attempts count as singles)</div>` : ""}
    <div class="small dim" style="margin-top:6px">Worked out from weight, reps and RPE on every set except no lifts.${tot ? ` Est. total <b style="color:var(--ink)">${r25(tot)} kg</b>.` : ""}</div>
  </div>
  <div class="grid2" style="margin-top:10px">
    <div class="stat"><div class="l">This week</div><div class="v">${w.n} set${w.n === 1 ? "" : "s"}</div><div class="small muted">${w.vol ? Math.round(w.vol).toLocaleString() + " kg volume" : "Nothing logged yet"}</div></div>
    <div class="stat"><div class="l">Streak</div><div class="v">${w.streak} wk${w.streak === 1 ? "" : "s"}${w.streak >= 3 ? " 🔥" : ""}</div><div class="small muted">${w.rpe != null ? "Avg RPE " + r1(w.rpe) : "Weeks in a row logged"}${w.good ? " · " + w.good + " good" : ""}</div></div>
  </div>`;
}
async function renderProgress(athleteId, who) {
  const el = $("prog"); if (!el) return;
  try { const [h, plan] = await Promise.all([loadHistory({ athlete: athleteId }), loadPlan(athleteId)]); const sets = h.concat(meetSets(plan)); S.hist = { id: athleteId, sets, who }; if ($("prog")) $("prog").innerHTML = progressHTML(sets, who); }
  catch (e) { if ($("prog")) $("prog").innerHTML = `<div class="empty">Couldn't load progress.</div>`; }
}

// ---------- ATHLETE ----------
async function rAthlete() {
  const m = S.membership, me = S.me; $("tabs").hidden = true;
  $("fab").hidden = !m;
  const total = [me.best_squat, me.best_bench, me.best_deadlift].every(v => v != null) ? (+me.best_squat + +me.best_bench + +me.best_deadlift) : null;
  const meet = m?.meet_date ? daysTo(m.meet_date) : null;
  $("main").innerHTML = !m ? `
    <h1>Join your coach</h1><p class="muted">Ask your coach for the team code, or open the invite link they sent you.</p>
    <form class="card" id="joinForm"><label for="jCode">Team code</label><input id="jCode" autocapitalize="characters" placeholder="e.g. A1B2C3" required><p class="err" id="jErr" aria-live="polite"></p><button class="btn full">Join team</button></form>` : `
    <div class="hero" ${m.teams?.brand_color ? `style="--brand:${esc(m.teams.brand_color)}"` : ""}><div class="deco">${m.teams?.logo_path ? `<img class="tlogo" src="${esc(brandURL(m.teams.logo_path))}" alt="">` : bigLights(96, "good")}</div>
      <div class="small muted" style="font-weight:600;max-width:65%">${esc(m.teams?.name || "Your team")} · Coached by ${esc(S.coachName)}</div>
      ${meet != null && meet >= 0 ? `<div class="big" style="margin-top:8px">${meet} <span style="font-size:20px;font-weight:700">days</span></div><div class="muted">to ${esc(m.meet_name || "your meet")} · ${fmtD(m.meet_date)}</div><div class="bar" role="img" aria-label="Meet prep progress"><i style="width:${Math.max(4, Math.min(100, 100 - meet / 112 * 100))}%"></i></div>` : `<div style="font-size:22px;font-weight:800;margin-top:8px">Get the white lights.</div><div class="muted">Log your top sets so your coach can review them.</div>`}
      ${m.program_url ? `<a class="btn full" style="display:flex;align-items:center;justify-content:center;margin-top:14px;text-decoration:none" href="${/^https:\/\//.test(m.program_url) ? esc(m.program_url) : "#"}" target="_blank" rel="noopener">Open my program</a>` : ""}
    </div>
    <div class="grid3" style="margin-top:10px">
      <div class="stat"><div class="l row" style="gap:6px">${liftBadge("Squat")}Squat</div><div class="v">${statV(me.best_squat)}</div></div>
      <div class="stat"><div class="l row" style="gap:6px">${liftBadge("Bench")}Bench</div><div class="v">${statV(me.best_bench)}</div></div>
      <div class="stat"><div class="l row" style="gap:6px">${liftBadge("Deadlift")}Deadlift</div><div class="v">${statV(me.best_deadlift)}</div></div>
    </div>
    <div class="row sp" style="margin-top:8px"><span class="small muted">${total ? "Total " + both(total) : "Add your best lifts"}${me.weight_class ? " · " + esc(me.weight_class) : ""}</span><button class="link small" data-act="editprofile">Edit</button></div>
    ${lifterBillBanner(m)}
    <div id="annBox"></div>
    <div id="today"></div>
    <h2>Progress</h2><div id="prog"><p class="muted"><span class="spin"></span></p></div>
    <h2>Meet prep</h2>
    <button class="card mcard" style="width:100%" data-act="meetDay"><b>Meet day mode</b><span class="small muted" id="meetSt">Log your attempts, warm-ups and kit. Made lifts go into your progress.</span></button>
    <div id="bw" style="margin-top:10px"></div>
    <h2>Team leaderboard</h2><div id="board"><p class="muted"><span class="spin"></span></p></div>
    <h2>My sets</h2><div class="list" id="feed"><p class="muted"><span class="spin"></span></p></div>`;
  if (!m) { $("joinForm").onsubmit = async e => { e.preventDefault(); const code = $("jCode").value.trim(); if (!code) { $("jErr").textContent = "Enter the code from your coach."; return; } const { data: jd, error } = await sb.rpc("join_team", { code }); if (error) { $("jErr").textContent = error.message; return; } if (!jd) { $("jErr").textContent = "That code doesn't match a team. Check it with your coach."; return; } toast("You're on the team"); boot(S.session); }; return; }
  renderProgress(me.id, "athlete");
  athleteExtras(m).catch(e => console.error(e));
  try { const sets = await fetchSets({ athlete: me.id }); $("feed").innerHTML = sets.length ? sets.map(s => setCard(s)).join("") : `<div class="empty">No sets yet. Tap <b>+ Log a set</b> after your next top set.</div>`; } catch (e) { fail(e); }
}

function logSetForm(pre) {
  pre = pre && pre.planRef ? pre : {};
  let lift = pre.lift ? (LIFTS.includes(mainLift(pre.lift)) ? mainLift(pre.lift) : "Other") : "Squat", rpe = pre.rpe || 8, file = null;
  open(`<h2 style="margin-top:4px">${pre.planRef ? "Log planned set" : "Log a set"}</h2><form id="lf" novalidate>
    <label>Lift</label><div class="chips" id="lLift">${[...LIFTS, "Other"].map(l => `<button type="button" class="chip" data-l="${l}" aria-pressed="${l === lift}">${l}</button>`).join("")}</div>
    <input id="lOther" placeholder="Exercise name, e.g. Pause squat" ${lift === "Other" ? `value="${esc(pre.lift)}"` : "hidden"} style="margin-top:8px" aria-label="Exercise name">
    <div class="grid2"><div><label for="lW">Weight (${unit()})</label><input id="lW" inputmode="decimal" placeholder="${unit() === "lb" ? "440" : "200"}" value="${pre.w ? fromKg(pre.w) : ""}"><div class="small dim" id="lConv" style="margin-top:4px;min-height:18px"></div></div><div><label for="lR">Reps</label><input id="lR" inputmode="numeric" placeholder="3" value="${pre.reps || ""}"></div></div>
    <div id="lPlate"></div>
    <label>RPE</label><div class="chips" id="lRpe">${RPES.map(r => `<button type="button" class="chip" data-r="${r}" aria-pressed="${r === rpe}">${r}</button>`).join("")}</div>
    <label for="lVid">Video</label><input id="lVid" type="file" accept="video/*" hidden>
    <button type="button" class="vbtn" id="lVidBtn" style="margin-top:0">${pre.video ? "Add video · your coach asked for one" : "Add video of the set"}</button>
    <p class="small dim" style="margin:6px 0 0">Up to 60 seconds. Big clips are shrunk to 720p before upload.</p>
    <label for="lN">Notes (optional)</label><textarea id="lN" placeholder="How did it feel? Anything for your coach?"></textarea>
    <div class="grid2"><div><label for="lD">Date</label><input id="lD" type="date" value="${today()}"></div><div><label for="lS">Sets done</label><input id="lS" inputmode="numeric" placeholder="1" value="${pre.sets || ""}"><div class="small dim" style="margin-top:4px">How many sets at this weight.</div></div></div>
    <div class="prog" id="lProg" hidden><div class="row sp small"><span id="lPT">Preparing…</span><span id="lPP"></span></div><div class="bar"><i id="lPB" style="width:0%"></i></div><div class="small dim" id="lPH" style="margin-top:4px"></div></div>
    <p class="err" id="lErr" aria-live="polite"></p>
    <button class="btn full" id="lBtn">Save set</button></form>`);
  $("lLift").onclick = e => { const b = e.target.closest("[data-l]"); if (!b) return; lift = b.dataset.l; $("lLift").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("lOther").hidden = lift !== "Other"; };
  $("lRpe").onclick = e => { const b = e.target.closest("[data-r]"); if (!b) return; rpe = +b.dataset.r; $("lRpe").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); };
  $("lVidBtn").onclick = () => $("lVid").click();
  $("lW").oninput = () => { const v = num($("lW").value); $("lConv").textContent = v == null ? "" : unit() === "lb" ? "= " + kg(toKg(v)) : "= " + lb(v); }; S.pcOpen = false; updateLogPlates(); $("lW").oninput();
  $("lVid").onchange = async e => { file = e.target.files[0] || null; $("lErr").textContent = ""; if (!file) { $("lVidBtn").textContent = "Add video of the set"; return; }
    const m = await vidMeta(file);
    if (m && isFinite(m.d) && m.d > MAX_SECS + 0.5) { $("lErr").textContent = `That clip is ${Math.round(m.d)} seconds. Trim it to ${MAX_SECS} seconds or less in your Photos app, then add it again.`; file = null; e.target.value = ""; $("lVidBtn").textContent = "Add video of the set"; return; }
    if (file.size > 300 * 1048576) { $("lErr").textContent = "That video is over 300 MB. Trim it a bit and try again."; file = null; e.target.value = ""; return; }
    $("lVidBtn").textContent = "✓ Video added · " + (m && isFinite(m.d) ? Math.round(m.d) + "s · " : "") + mb(file.size); };
  $("lf").onsubmit = async e => {
    e.preventDefault(); const w = num($("lW").value), r = parseInt($("lR").value, 10), name = lift === "Other" ? $("lOther").value.trim() : lift;
    if (!name) { $("lErr").textContent = "Enter the exercise name."; return; }
    if (w == null || w < 0) { $("lErr").textContent = "Enter the weight in " + unit() + "."; return; }
    if (!(r > 0)) { $("lErr").textContent = "Enter how many reps."; return; }
    const scRaw = $("lS").value.trim(), setCount = scRaw === "" ? 1 : parseInt(scRaw, 10);
    if (!(setCount > 0 && setCount <= 99)) { $("lErr").textContent = "Enter how many sets (1–99), or leave it blank for one."; return; }
    const btn = $("lBtn"); btn.disabled = true;
    try {
      let video_path = null;
      if (file) {
        const P = $("lProg"), setP = (t, f, h) => { $("lPT").textContent = t; $("lPP").textContent = Math.round(f * 100) + "%"; $("lPB").style.width = (f * 100).toFixed(1) + "%"; $("lPH").textContent = h || ""; };
        P.hidden = false; P.scrollIntoView({ block: "center", behavior: "smooth" }); btn.innerHTML = '<span class="spin"></span> Working…';
        setP("Shrinking video…", 0, "Keep WhiteLight open until it's done.");
        const out = await shrinkVideo(file, f => setP("Shrinking video…", f, "Keep WhiteLight open until it's done."));
        if (out.size > 50 * 1048576) throw new Error("This video is still over 50 MB after shrinking. Trim it shorter and try again.");
        const ext = out === file ? ((file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4") : out.name.split(".").pop();
        video_path = `${S.me.id}/${crypto.randomUUID()}.${ext}`;
        const typed = out.type ? out : new Blob([out], { type: "video/mp4" });
        setP("Uploading…", 0, "0 of " + mb(typed.size));
        await uploadClip(video_path, typed, f => setP("Uploading…", f, mb(typed.size * f) + " of " + mb(typed.size) + (out !== file ? " · shrunk from " + mb(file.size) : "")));
        setP("Uploaded", 1, "");
      }
      btn.innerHTML = '<span class="spin"></span> Saving…';
      const { data: ins, error } = await sb.from("sets").insert({ athlete_id: S.me.id, lift: name, weight_kg: toKg(w), reps: r, set_count: setCount, rpe, notes: $("lN").value.trim() || null, performed_on: $("lD").value || today(), video_path, plan_ref: pre.planRef || null }).select("id").single();
      if (error) throw error;
      if (ins?.id) notify("set", ins.id);
      close(); toast("Set logged. Your coach can see it now"); render(); if (lsGet("wl-rest", 180)) startRest();
    } catch (err) { $("lErr").textContent = err.message || "Couldn't save. Check your connection."; btn.disabled = false; btn.textContent = "Save set"; $("lProg").hidden = true; }
  };
}

function profileForm() {
  const me = S.me;
  open(`<h2 style="margin-top:4px">My details</h2><form id="pf">
    <label for="pN">Name</label><input id="pN" value="${esc(me.full_name)}">
    ${me.role === "athlete" ? `<label for="pWc">Weight class</label><input id="pWc" value="${esc(me.weight_class || "")}" placeholder="e.g. 93 kg">
    <div class="grid3"><div><label for="pS">Best squat (${unit()})</label><input id="pS" inputmode="decimal" value="${fromKg(me.best_squat)}"></div><div><label for="pB">Best bench (${unit()})</label><input id="pB" inputmode="decimal" value="${fromKg(me.best_bench)}"></div><div><label for="pD">Best deadlift (${unit()})</label><input id="pD" inputmode="decimal" value="${fromKg(me.best_deadlift)}"></div></div>
    <p class="small dim" style="margin:6px 0 0">Your bests also update automatically when your coach gives a heavier single on squat, bench or deadlift white lights.</p>
    <label>Division (for DOTS scores)</label><div class="seg" style="margin:0" id="pDiv"><button type="button" data-d="M" aria-pressed="${me.division === "M"}">Men's</button><button type="button" data-d="F" aria-pressed="${me.division === "F"}">Women's</button></div>
    <label class="kchk" style="margin-top:12px"><input type="checkbox" id="pBoard" ${me.show_on_board ? "checked" : ""}> Show me on the team leaderboard</label>` : ""}
    <p class="err" id="pErr" aria-live="polite"></p><button class="btn full">Save</button></form>`);
  document.querySelectorAll("#pDiv button").forEach(b => b.onclick = () => document.querySelectorAll("#pDiv button").forEach(x => x.setAttribute("aria-pressed", x === b && x.getAttribute("aria-pressed") !== "true")));
  $("pf").onsubmit = async e => {
    e.preventDefault(); const up = { full_name: $("pN").value.trim() || me.full_name };
    if (me.role === "athlete") Object.assign(up, { division: document.querySelector('#pDiv [aria-pressed="true"]')?.dataset.d || null, show_on_board: $("pBoard").checked, weight_class: $("pWc").value.trim() || null, best_squat: toKg(num($("pS").value)), best_bench: toKg(num($("pB").value)), best_deadlift: toKg(num($("pD").value)) });
    const { error } = await sb.from("profiles").update(up).eq("id", me.id); if (error) { $("pErr").textContent = error.message; return; }
    Object.assign(S.me, up); close(); render(); toast("Saved");
  };
}

// ---------- COACH ----------
async function rCoach() {
  $("fab").hidden = true;
  if (!S.team && S.pendingCoach) {
    $("tabs").hidden = true;
    $("main").innerHTML = `<h1>Waiting for approval</h1><div class="card"><p style="margin-top:0">Your request to coach this team has been sent. The head coach needs to approve you in their Team tab before you can see any lifters.</p><button class="btn ghost full" data-act="reload">Check again</button><button class="link small" style="margin-top:10px" data-act="cancelCoachReq">Cancel request</button></div>`;
    return;
  }
  if (!S.team) {
    $("tabs").hidden = true;
    $("main").innerHTML = `<h1>Set up your team</h1><p class="muted">Create your team, then send the invite link to your lifters.</p>
    <form class="card" id="tf"><label for="tN">Team name</label><input id="tN" placeholder="e.g. Iron Temple Powerlifting" required><p class="err" id="tErr" aria-live="polite"></p><button class="btn full">Create team</button></form>
    <h2>Coaching with someone else?</h2><div class="card"><p class="small muted" style="margin-top:0">Ask the head coach for their coach code.</p><input id="jcCode" placeholder="Coach code" autocapitalize="characters" aria-label="Coach code"><p class="err" id="jcErr" aria-live="polite"></p><button class="btn ghost full" data-act="joinCoach">Join as a coach</button></div>`;
    $("tf").onsubmit = async e => { e.preventDefault(); const name = $("tN").value.trim(); if (!name) { $("tErr").textContent = "Give your team a name."; return; }
      const { data, error } = await sb.from("teams").insert({ coach_id: S.me.id, name }).select(TEAM_COLS).single(); if (data) await withCodes(data); if (error) { $("tErr").textContent = error.message; return; }
      S.team = data; S.isHead = true; S.members = []; S.coachTab = "team"; render(); };
    return;
  }
  const t = S.coachTab;
  const IC = { review: '<path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="18" cy="16" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>',
    athletes: '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c1.8.7 3 2.5 3.5 5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    plans: '<rect x="4" y="3.5" width="16" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    team: '<rect x="2.5" y="8" width="19" height="8" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="16.5" cy="12" r="1.6" fill="currentColor"/>' };
  $("tabs").hidden = false;
  $("tabsIn").innerHTML = [["review", "Review"], ["athletes", "Lifters"], ["plans", "Programs"], ["team", "Team"]].map(([k, l]) => `<button data-act="ctab" data-t="${k}" ${k === t ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24">${IC[k]}</svg>${l}${k === "review" && S.pending ? `<span class="badge">${S.pending}</span>` : ""}</button>`).join("");
  $("main").innerHTML = `<div id="cv"></div>`;
  if (t === "review") return rReview();
  if (t === "athletes") return S.athleteId ? rAthleteDetail() : rAthletes();
  if (t === "plans") return S.prog ? rProgram() : rPlans();
  return rTeam();
}
const dayLabel = d => { d = String(d).slice(0, 10); const n = daysTo(d); if (n === 0) return "Today"; if (n === -1) return "Yesterday"; const x = parseD(d); return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][x.getDay()] + " " + fmtD(d); };
// Review tab: sets grouped by lifter, then by day inside a lifter
async function rReview() {
  const L = S.revLifter ? S.members.find(m => m.athlete_id === S.revLifter) : null; if (S.revLifter && !L) S.revLifter = null;
  const title = S.starredOnly ? "Starred clips" : S.showReviewed ? "All sets" : "To review";
  $("cv").innerHTML = `${L ? `<button class="link" data-act="revBack">‹ All lifters</button>` : ""}
    <div class="row sp"><h1 style="margin:0">${L ? esc(L.profiles?.full_name || "Lifter") : title}</h1><span class="row" style="gap:12px">${S.starredOnly ? "" : `<button class="link small" data-act="toggleReviewed">${S.showReviewed ? "Only unreviewed" : "Show all"}</button>`}<button class="link small" data-act="toggleStarred">${S.starredOnly ? "Back" : "★ Starred"}</button></span></div>
    ${L ? `<div class="small muted" style="margin-top:2px">${title}</div>` : ""}
    ${!L && !S.showReviewed && !S.starredOnly ? `<div id="needs"></div>` : ""}<div id="revTop"></div><div class="list" id="feed" style="margin-top:12px"><p class="muted"><span class="spin"></span></p></div>`;
  if (!S.members.length) { $("feed").innerHTML = `<div class="empty">No lifters yet. Go to <b>Team</b> and send them your invite link.</div>`; return; }
  try {
    const sets = await fetchSets({ unreviewed: !S.showReviewed, starred: S.starredOnly, athlete: S.revLifter || undefined });
    if (!L && !S.showReviewed && !S.starredOnly && S.pending !== sets.length) { S.pending = sets.length; const bd = document.querySelector('[data-t="review"]'); if (bd) { bd.querySelector(".badge")?.remove(); if (sets.length) bd.insertAdjacentHTML("beforeend", `<span class="badge">${sets.length}</span>`); } }
    if (!L && !S.showReviewed && !S.starredOnly) { S.revSets = sets; needsYou(sets); }
    const waiting = sets.filter(s => !s.verdict).length;
    if (waiting && !S.starredOnly) $("revTop").innerHTML = `<button class="btn full" style="margin-top:12px" data-act="reviewMode" ${L ? `data-id="${L.athlete_id}"` : ""}>▶ Review mode · ${waiting} waiting</button>`;
    if (!sets.length) { $("feed").innerHTML = `<div class="empty">${lights("good")}<br>${S.starredOnly ? "No starred clips yet." : "All caught up. Nothing waiting for review."}</div>`; return; }
    if (!L) { // one card per lifter
      const by = {}; for (const s of sets) (by[s.athlete_id] = by[s.athlete_id] || []).push(s);
      const groups = Object.entries(by).sort((a, b) => b[1][0].created_at.localeCompare(a[1][0].created_at));
      $("feed").innerHTML = groups.map(([id, ss]) => { const name = ss[0].profiles?.full_name || S.members.find(m => m.athlete_id === id)?.profiles?.full_name || "Lifter";
        const days = [...new Set(ss.map(x => String(x.performed_on).slice(0, 10)))], w = ss.filter(x => !x.verdict).length, fresh = ss.some(isFresh);
        const counts = LIFTS.map(l => [l, ss.filter(x => mainLift(x.lift) === l).length]).filter(c => c[1]), other = ss.filter(x => !mainLift(x.lift)).length;
        return `<button class="card lgrp" data-act="revLifter" data-id="${id}"><span class="row" style="gap:12px;min-width:0">${avatar(name)}<span style="min-width:0"><b>${esc(name)}</b>${fresh ? `<span class="udot" style="margin-left:8px" aria-label="New replies"></span>` : ""}<br>
          <span class="small muted">${ss.length} set${ss.length > 1 ? "s" : ""} · ${days.length === 1 ? dayLabel(days[0]) : dayLabel(days[0]) + " + " + (days.length - 1) + " more day" + (days.length > 2 ? "s" : "")}</span><br>
          <span class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">${counts.map(([l, n]) => `<span class="mini">${liftBadge(l)}${n}</span>`).join("")}${other ? `<span class="mini">+${other} other</span>` : ""}</span></span></span>
          <span class="row" style="gap:8px">${w ? `<span class="pill warn">${w} to review</span>` : ""}<span class="dim">›</span></span></button>`; }).join("");
      return;
    }
    // one lifter: their sets grouped by day
    const days = {}; for (const s of sets) (days[String(s.performed_on).slice(0, 10)] = days[String(s.performed_on).slice(0, 10)] || []).push(s);
    $("feed").innerHTML = Object.keys(days).sort().reverse().map(d => { const ss = days[d], w = ss.filter(x => !x.verdict).length;
      return `<div class="dayhd"><b>${dayLabel(d)}</b><span class="small muted">${ss.length} set${ss.length > 1 ? "s" : ""}${w ? " · " + w + " to review" : ""}</span></div>${ss.map(x => setCard(x)).join("")}`; }).join("");
  } catch (e) { fail(e); }
}
function payStatus(m) { if (!m.monthly_fee && !m.paid_until) return ["", ""]; if (!m.paid_until) return ["Not paid", "bad"]; const d = daysTo(m.paid_until); return d < 0 ? ["Overdue " + (-d) + "d", "bad"] : d <= 5 ? ["Due in " + d + "d", "warn"] : ["Paid to " + fmtD(m.paid_until), "ok"]; }
function rAthletes() {
  $("cv").innerHTML = `<h1>Lifters <span class="dim" style="font-size:20px">${S.members.length}${S.team.comp ? "" : " / " + (S.team.plan_limit || 3)}</span></h1>${teamFull() ? `<div class="nb" style="margin-bottom:12px;border-color:#5b2525"><div><b>Team full</b><div class="small muted">You're at your plan's limit. Upgrade in Team → Plan to add more lifters.</div></div><button class="btn" style="min-height:40px;padding:0 14px" data-act="ctab" data-t="team">Upgrade</button></div>` : ""}${billingSummary()}<div class="list">${S.members.length ? S.members.map(m => { const p = m.profiles || {}, [ps, pc] = payStatus(m), meet = m.meet_date ? daysTo(m.meet_date) : null;
    const tot = [p.best_squat, p.best_bench, p.best_deadlift].every(v => v != null) ? +p.best_squat + +p.best_bench + +p.best_deadlift : null;
    return `<button class="item" data-act="athlete" data-id="${m.athlete_id}"><span class="row" style="gap:12px">${avatar(p.full_name)}<span><b>${esc(p.full_name || "Lifter")}</b><br><span class="small muted">${tot ? "Total " + both(tot) : "No bests yet"}${meet != null && meet >= 0 ? " · Meet in " + meet + "d" : ""}</span><span class="small trend" id="tr-${m.athlete_id}"></span></span></span>${ps ? `<span class="pill ${pc}">${ps}</span>` : ""}</button>`; }).join("") : `<div class="empty">No lifters yet. Share your invite link from the Team tab.</div>`}</div>`;
  if (S.members.length) Promise.all([loadHistory({ since: daysAgo(56) }), sb.from("meet_plans").select("athlete_id, data").in("athlete_id", S.members.map(m => m.athlete_id))]).then(([h, pr]) => { const all = h.concat((pr.data || []).flatMap(p => meetSets(p).map(x => ({ ...x, athlete_id: p.athlete_id })))).filter(x => String(x.performed_on) >= daysAgo(56)); for (const m of S.members) { const el = $("tr-" + m.athlete_id); if (!el) continue;
    const mine = all.filter(x => x.athlete_id === m.athlete_id); if (!mine.length) { el.innerHTML = `<br><span class="dim">No sets in the last 8 weeks</span>`; continue; }
    const tr = teamTrend(mine); if (!tr.tot) { el.innerHTML = `<br><span class="dim">Est. ${LIFTS.filter(L => tr.st[L].now).map(L => L[0] + " " + r25(tr.st[L].now)).join(" · ") || "—"}</span>`; continue; }
    el.innerHTML = `<br>Est. total <b>${r25(tr.tot)} kg</b> ${tr.diff == null ? "" : tr.diff > 0.4 ? `<span class="chg up">▲ ${r1(tr.diff)}</span>` : tr.diff < -0.4 ? `<span class="chg down">▼ ${r1(-tr.diff)}</span>` : `<span class="chg flat">Stalled</span>`}`; } }).catch(() => {});
}

async function rAthleteDetail() {
  const m = S.members.find(x => x.athlete_id === S.athleteId); if (!m) { S.athleteId = null; return rAthletes(); }
  const p = m.profiles || {}, [ps, pc] = payStatus(m);
  $("cv").innerHTML = `<button class="link" data-act="backAthletes">‹ All lifters</button>
    <div class="row" style="gap:12px;margin:8px 0 14px">${avatar(p.full_name)}<h1 style="margin:0">${esc(p.full_name || "Lifter")}</h1></div>
    <div class="grid3"><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Squat")}Squat</div><div class="v">${statV(p.best_squat)}</div></div><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Bench")}Bench</div><div class="v">${statV(p.best_bench)}</div></div><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Deadlift")}Deadlift</div><div class="v">${statV(p.best_deadlift)}</div></div></div>
    <form class="card" id="mf" style="margin-top:12px">
      <div class="grid2"><div><label for="mMeet">Next meet</label><input id="mMeet" value="${esc(m.meet_name || "")}" placeholder="e.g. Nationals"></div><div><label for="mDate">Meet date</label><input id="mDate" type="date" value="${m.meet_date || ""}"></div></div>
      <label for="mProg">Program link (Google Sheets)</label><input id="mProg" type="url" value="${esc(m.program_url || "")}" placeholder="https://docs.google.com/…">
      <div class="grid2"><div><label for="mFee">Monthly fee</label><input id="mFee" inputmode="decimal" value="${m.monthly_fee ?? ""}" placeholder="0"></div><div><label for="mPaid">Paid until</label><input id="mPaid" type="date" value="${m.paid_until || ""}"></div></div>
      <div class="row sp" style="margin-top:8px">${ps ? `<span class="pill ${pc}">${ps}</span>` : "<span></span>"}<button type="button" class="link small" data-act="paidMonth">Mark paid +1 month</button></div>
      <label for="mNotes">Private notes</label><textarea id="mNotes" placeholder="Injuries, cues, goals… only you see these">${esc(m.coach_notes || "")}</textarea>
      <p class="err" id="mErr" aria-live="polite"></p><button class="btn full">Save</button></form>
    <h2>Progress</h2><div id="prog"><p class="muted"><span class="spin"></span></p></div>
    <h2>Meet prep</h2><div id="cPlan"><p class="muted"><span class="spin"></span></p></div><div id="bw" style="margin-top:10px"></div>
    <h2>Sets</h2><div class="list" id="feed"><p class="muted"><span class="spin"></span></p></div>
    <button class="btn danger full" style="margin-top:20px" data-act="removeAthlete">Remove from team</button>`;
  $("mf").onsubmit = async e => { e.preventDefault(); const prog = $("mProg").value.trim();
    if (prog && !/^https:\/\//.test(prog)) { $("mErr").textContent = "The program link should start with https://"; return; }
    const up = { meet_name: $("mMeet").value.trim() || null, meet_date: $("mDate").value || null, program_url: prog || null, monthly_fee: num($("mFee").value), paid_until: $("mPaid").value || null };
    const notes = $("mNotes").value.trim() || null;
    const { error } = await sb.from("team_members").update(up).eq("team_id", S.team.id).eq("athlete_id", m.athlete_id); if (error) { $("mErr").textContent = error.message; return; }
    if (notes !== (m.coach_notes || null)) { const { error: ne } = await sb.from("member_notes").upsert({ team_id: S.team.id, athlete_id: m.athlete_id, notes, updated_at: new Date().toISOString() }); if (ne) { $("mErr").textContent = ne.message; return; } }
    Object.assign(m, up, { coach_notes: notes }); toast("Saved"); rAthleteDetail(); };
  renderProgress(m.athlete_id, "coach");
  coachMeetExtras(m).catch(e => console.error(e));
  try { const sets = await fetchSets({ athlete: m.athlete_id }); $("feed").innerHTML = sets.length ? sets.map(s => setCard(s)).join("") : `<div class="empty">No sets logged yet.</div>`; } catch (e) { fail(e); }
}
function inviteLink() { return location.origin + location.pathname + "?join=" + S.team.invite_code; }
async function rTeam() {
  const link = inviteLink(), t = S.team, pend = S.pending || 0, over = S.members.filter(m => (m.paid_until && daysTo(m.paid_until) < 0) || (m.monthly_fee && !m.paid_until)).length, fees = S.members.reduce((x, m) => x + (+m.monthly_fee || 0), 0);
  $("cv").innerHTML = `<h1>${esc(t.name)}</h1>
    <div class="grid2 dash"><div class="stat"><div class="l">Lifters</div><div class="v">${S.members.length}</div></div><div class="stat"><div class="l">To review</div><div class="v">${pend}</div></div><div class="stat"><div class="l">Overdue</div><div class="v ${over ? "bad" : ""}">${over}</div></div><div class="stat"><div class="l">Fees / month</div><div class="v">${fees ? r1(fees) : "–"}</div></div></div>
    <h2>Post to the team</h2>
    <form class="card" id="annF"><textarea id="annT" maxlength="1000" placeholder="e.g. Training cancelled Saturday. Meet entries close Friday." aria-label="Announcement"></textarea><button class="btn full" style="margin-top:10px">Post and notify everyone</button></form>
    <div id="annList" class="list" style="margin-top:10px"></div>
    <h2>Plan</h2><div id="planCard">${planCardHTML()}</div>
    <h2>Invite lifters</h2>
    <div class="card"><div class="small muted" style="font-weight:600">Team code</div><div class="code">${esc(t.invite_code)}</div>
    ${teamFull() ? `<p class="small bad" style="margin:0 0 10px;font-weight:600">Your team is full (${S.members.length} of ${S.team.plan_limit} lifters). New lifters can't join until you upgrade.</p>` : ""}
    <p class="small muted" style="margin:0 0 12px">Send this link to your lifters. They create an account and join your team automatically.</p>
    <button class="btn full" data-act="copyInvite">Copy invite link</button>
    <a class="btn ghost full" style="display:flex;align-items:center;justify-content:center;margin-top:10px;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("Join my team on WhiteLight so I can review your sets: " + link)}">Share on WhatsApp</a>
    <p class="small dim" style="margin:10px 0 0;overflow-wrap:anywhere">${esc(link)}</p></div>
    <h2>Coaches</h2><div class="card" id="coachList"><p class="muted"><span class="spin"></span></p></div>
    <h2>Leaderboard</h2><div id="board"><p class="muted"><span class="spin"></span></p></div>
    ${S.isHead ? `<h2>Team look</h2><div class="card"><div class="small muted" style="font-weight:600">Accent colour</div>
      <div class="row wrapr" style="gap:8px;margin:8px 0 14px">${BRAND.map(c => `<button class="sw" data-act="brandColor" data-c="${c}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${(t.brand_color || "#ffffff") === c}"></button>`).join("")}</div>
      <div class="row" style="gap:12px">${t.logo_path ? `<img class="tlogo sm" src="${esc(brandURL(t.logo_path))}" alt="Team logo">` : ""}<button class="btn ghost" data-act="brandLogo">${t.logo_path ? "Change logo" : "Upload team logo"}</button><input type="file" id="logoIn" accept="image/png,image/jpeg,image/webp" hidden></div>
      <p class="small dim" style="margin-bottom:0">Your lifters see the logo and colour on their home screen.</p></div>
      <button class="link small" data-act="renameTeam" style="margin-top:10px">Rename team</button>` : `<button class="link small" data-act="leaveTeam" style="margin-top:14px">Leave this team</button>`}`;
  loadAnnouncements(t.id).then(l => { if ($("annList")) $("annList").innerHTML = annHTML(l); });
  boardHTML().then(h => { if ($("board")) $("board").innerHTML = h; }).catch(() => { if ($("board")) $("board").innerHTML = `<div class="empty">Couldn't load the leaderboard.</div>`; });
  const cs = await loadCoaches(); S.names = Object.fromEntries(cs.map(c => [c.id, c.name]));
  if ($("coachList")) $("coachList").innerHTML = cs.map(c => `<div class="row sp" style="padding:6px 0"><span class="row" style="gap:10px">${avatar(c.name)}<span><b>${esc(c.name)}</b><br><span class="small ${c.pending ? "warn" : "muted"}">${c.head ? "Head coach" : c.pending ? "Waiting for your approval" : "Coach"}${c.id === S.me.id ? " · you" : ""}</span></span></span>${S.isHead && !c.head ? `<span class="row" style="gap:10px">${c.pending ? `<button class="btn" style="min-height:38px;padding:0 12px" data-act="okCoach" data-id="${c.id}">Approve</button>` : ""}<button class="link small" data-act="rmCoach" data-id="${c.id}">${c.pending ? "Decline" : "Remove"}</button></span>` : ""}</div>`).join("")
    + (S.isHead ? `<div style="border-top:1px solid var(--line);margin-top:8px;padding-top:12px"><div class="small muted" style="font-weight:600">Coach code</div><div class="code" style="font-size:28px">${esc(t.coach_code || "")}</div><p class="small muted" style="margin:0 0 10px">Assistant coaches use this link. They can review sets, reply and edit programs.</p><button class="btn ghost full" data-act="copyCoach">Copy coach invite link</button></div>` : "");
}
async function athleteExtras(m) {
  const [hist, plan, bw, anns] = await Promise.all([loadHistory({ athlete: S.me.id }), loadPlan(S.me.id), loadBW(S.me.id), loadAnnouncements(m.team_id, 1)]);
  S.athHist = hist; await todayCard(hist);
  const cm = currentMeet(plan), tot = meetTotal(cm); if ($("meetSt") && tot) $("meetSt").textContent = `Last result: ${kg(tot)} total at ${cm.name || "your meet"} (${fmtD(cm.date)})`;
  if ($("bw")) $("bw").innerHTML = bwCardHTML(bw, S.me.weight_class, true);
  const a = anns[0], seen = lsGet("wl-ann-seen", "");
  if (a && $("annBox") && a.created_at > seen && daysTo(a.created_at.slice(0, 10)) > -14) $("annBox").innerHTML = `<div class="ann big" style="margin-top:12px"><div class="row sp"><span class="small" style="font-weight:800;letter-spacing:.08em">📣 FROM ${esc((a.profiles?.full_name || "COACH").toUpperCase())}</span><button class="link small" data-act="dismissAnn" data-t="${esc(a.created_at)}" aria-label="Dismiss">✕</button></div><p>${esc(a.body)}</p><div class="small dim">${ago(a.created_at)}</div></div>`;
  boardHTML().then(h => { if ($("board")) $("board").innerHTML = h; }).catch(() => { if ($("board")) $("board").innerHTML = ""; });
}
async function coachMeetExtras(m) {
  const [p, bw] = await Promise.all([loadPlan(m.athlete_id), loadBW(m.athlete_id)]), ms = meetsOf(p).filter(x => LIFTS.some(L => (x.att[L] || []).some(w => w != null))).reverse();
  if ($("cPlan")) $("cPlan").innerHTML = ms.length ? ms.slice(0, 3).map(mt => { const tot = meetTotal(mt);
    return `<div class="card" style="margin-bottom:10px"><div class="row sp"><b>${esc(mt.name || "Meet")} · ${fmtD(mt.date)}</b>${tot ? `<span class="pill ok">Total ${kg(tot)}</span>` : ""}</div>
      ${LIFTS.map(L => `<div class="row sp small" style="margin-top:8px"><span class="row" style="gap:6px">${liftBadge(L)}${L}</span><span>${(mt.att[L] || []).map((w, i) => `<span class="${mt.res[L]?.[i] === true ? "ok" : mt.res[L]?.[i] === false ? "bad" : "dim"}">${w != null ? r1(w) : "–"}</span>`).join(" · ") || "–"}</span></div>`).join("")}</div>`; }).join("")
    : `<div class="card small muted">No meet results yet. The lifter logs them in Meet day mode.</div>`;
  if ($("bw")) $("bw").innerHTML = bw.length ? bwCardHTML(bw, m.profiles?.weight_class, false) : "";
}
// =====================================================================
// v1.90: v1.3 daily coaching · v1.5 meet prep · v1.6 business · v1.7 programming · v1.8 video tools · v1.9 teams
// =====================================================================
const fmtT = t => { t = Math.max(0, +t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ":" + pad(s); };
const rd = v => Math.round(v / 2.5) * 2.5;
const plusDays = (d, n) => { const x = parseD(d); x.setDate(x.getDate() + n); return ymd(x); };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ---------- media (voice notes, marked-up frames) ----------
const MEDIA = {};
async function mediaUrl(path) {
  if (MEDIA[path] && MEDIA[path].exp > Date.now()) return MEDIA[path].url;
  const { data, error } = await sb.storage.from("media").createSignedUrl(path, 3600); if (error) throw error;
  MEDIA[path] = { url: data.signedUrl, exp: Date.now() + 3e6 }; return data.signedUrl;
}
async function hydrateMedia(root) {
  if (!root) return;
  for (const el of root.querySelectorAll("[data-aud]:not([data-done])")) { el.dataset.done = 1; try { const u = await mediaUrl(el.dataset.aud); el.innerHTML = `<audio controls preload="metadata" src="${esc(u)}"></audio>`; } catch (e) { el.textContent = "Couldn't load the voice note"; } }
  for (const el of root.querySelectorAll("[data-img]:not([data-done])")) { el.dataset.done = 1; try { const u = await mediaUrl(el.dataset.img); el.innerHTML = `<img src="${esc(u)}" alt="Marked-up frame from the video" loading="lazy">`; } catch (e) { el.textContent = "Couldn't load the image"; } }
}
const cleanType = t => String(t || "").split(";")[0];

// ---------- unread tracking ----------
async function loadReads() {
  const { data } = await sb.from("set_reads").select("set_id, read_at").eq("user_id", S.me.id); S.reads = {}; for (const r of data || []) S.reads[r.set_id] = r.read_at;
}
function isFresh(s) {
  const cm = s.comments || []; if (!cm.length) return false;
  const last = cm.reduce((a, c) => c.created_at > a.created_at ? c : a);
  if (last.author_id === S.me.id) return false;
  const r = S.reads && S.reads[s.id]; return !r || last.created_at > r;
}
function markRead(id) { const t = new Date().toISOString(); S.reads = S.reads || {}; S.reads[id] = t; sb.from("set_reads").upsert({ user_id: S.me.id, set_id: id, read_at: t }).then(() => {}, () => {}); }

// ---------- video tools (slow-mo, frame step, pin time, draw, compare) ----------
const vidEl = () => document.querySelector("#panel .vid video");
function videoTools(s) {
  if (!s.video_path) return s.video_deleted ? `<div class="note"><b>Clip removed</b><p class="small muted">Videos are cleared 30 days after the call unless the coach stars them.</p></div>` : "";
  return `<div class="vtools" role="group" aria-label="Video controls">
    <div class="seg mini">${[0.25, 0.5, 1].map(r => `<button data-act="vrate" data-r="${r}" aria-pressed="${r === 1}">${r === 1 ? "1×" : r + "×"}</button>`).join("")}</div>
    <button class="tb" data-act="vstep" data-d="-1" aria-label="Back one frame">◀︎ Frame</button><button class="tb" data-act="vstep" data-d="1" aria-label="Forward one frame">Frame ▶︎</button>
  </div>
  <div class="vtools"><button class="tb" data-act="vpin">📍 Comment at this moment</button><button class="tb" data-act="vdraw">✏️ Draw</button><button class="tb" data-act="vcompare" data-id="${s.id}">⇆ Compare</button></div>`;
}
function pinChip() { const c = $("pinChip"); if (!c) return; c.hidden = S.pinT == null; c.innerHTML = S.pinT == null ? "" : `📍 at ${fmtT(S.pinT)} <button type="button" class="link small" data-act="unpin" aria-label="Remove time">✕</button>`; }

function startDraw() {
  const v = vidEl(); if (!v) return; v.pause();
  const box = v.parentElement; if (box.querySelector("canvas.draw")) return;
  const c = document.createElement("canvas"); c.className = "draw"; const r = v.getBoundingClientRect();
  c.width = Math.round(r.width * 2); c.height = Math.round(r.height * 2); box.appendChild(c);
  const g = c.getContext("2d"); g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 7;
  S.draw = { c, strokes: [], color: "#ff3b30" };
  const pt = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; };
  const redraw = () => { g.clearRect(0, 0, c.width, c.height); for (const st of S.draw.strokes) { g.strokeStyle = st.color; g.beginPath(); st.p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } };
  S.draw.redraw = redraw; let cur = null;
  c.onpointerdown = e => { e.preventDefault(); cur = { color: S.draw.color, p: [pt(e)] }; S.draw.strokes.push(cur); };
  c.onpointermove = e => { if (!cur) return; cur.p.push(pt(e)); redraw(); };
  c.onpointerup = c.onpointerleave = () => { cur = null; };
  box.insertAdjacentHTML("afterend", `<div class="vtools" id="drawBar"><button class="tb" data-act="dcolor" data-c="#ff3b30" aria-pressed="true">🔴</button><button class="tb" data-act="dcolor" data-c="#ffffff">⚪</button><button class="tb" data-act="dcolor" data-c="#ffd60a">🟡</button><button class="tb" data-act="dundo">Undo</button><button class="tb" data-act="dcancel">Cancel</button><button class="btn" style="min-height:40px;padding:0 14px" data-act="dsend">Send</button></div>`);
  toast("Draw on the paused frame, then tap Send");
}
function endDraw() { S.draw?.c?.remove(); $("drawBar")?.remove(); S.draw = null; }
async function sendDrawing() {
  const v = vidEl(), d = S.draw; if (!v || !d) return;
  const out = document.createElement("canvas"); out.width = d.c.width; out.height = d.c.height; const g = out.getContext("2d");
  try { g.drawImage(v, 0, 0, out.width, out.height); } catch (e) {}
  g.drawImage(d.c, 0, 0);
  let blob; try { blob = await new Promise(r => out.toBlob(r, "image/jpeg", 0.85)); } catch (e) { blob = null; }
  if (!blob) { // the frame could not be read (older phones); send the drawing on black instead
    const o2 = document.createElement("canvas"); o2.width = out.width; o2.height = out.height; const g2 = o2.getContext("2d"); g2.fillStyle = "#000"; g2.fillRect(0, 0, o2.width, o2.height); g2.drawImage(d.c, 0, 0);
    blob = await new Promise(r => o2.toBlob(r, "image/jpeg", 0.85)); }
  const path = `${S.me.id}/${crypto.randomUUID()}.jpg`;
  await uploadClip(path, blob, () => {}, "media");
  const { data: cm, error } = await sb.from("comments").insert({ set_id: S.openSet, author_id: S.me.id, body: "", image_path: path, video_t: v.currentTime || null }).select("id").single(); if (error) throw error;
  notify("comment", cm.id); endDraw(); S.dirty = true; S.threadN = -1; await refreshThread(); toast("Marked-up frame sent");
}
async function compareSheet(id) {
  const { data: s } = await sb.from("sets").select("id, athlete_id, lift, weight_kg, reps, rpe, performed_on, video_path").eq("id", id).single(); if (!s) return;
  const { data: others } = await sb.from("sets").select("id, lift, weight_kg, reps, rpe, performed_on, video_path").eq("athlete_id", s.athlete_id).ilike("lift", s.lift).not("video_path", "is", null).neq("id", id).order("performed_on", { ascending: false }).limit(20);
  S.compareBase = s;
  open(`<button class="link" data-act="reopenSet" data-id="${id}">‹ Back to set</button><h2 style="margin-top:4px">Compare with…</h2><p class="muted small">Pick another ${esc(s.lift.toLowerCase())} with video.</p>
    <div class="list">${(others || []).length ? others.map(o => `<button class="item" data-act="compareWith" data-id="${o.id}"><span><b>${kg(o.weight_kg)} × ${o.reps}</b>${o.rpe != null ? " @ RPE " + +o.rpe : ""}<br><span class="small muted">${fmtD(o.performed_on)}</span></span><span>›</span></button>`).join("") : `<div class="empty">No other ${esc(s.lift.toLowerCase())} videos yet.</div>`}</div>`);
}
async function compareWith(otherId) {
  const a = S.compareBase; const { data: b } = await sb.from("sets").select("id, lift, weight_kg, reps, rpe, performed_on, video_path").eq("id", otherId).single(); if (!a || !b) return;
  const [ua, ub] = await Promise.all([a, b].map(x => sb.storage.from("clips").createSignedUrl(x.video_path, 3600)));
  const lab = x => `${fmtD(x.performed_on)} · ${kg(x.weight_kg)} × ${x.reps}${x.rpe != null ? " @ " + +x.rpe : ""}`;
  open(`<button class="link" data-act="reopenSet" data-id="${a.id}">‹ Back to set</button><h2 style="margin-top:4px">Side by side</h2>
    <div class="cmp"><figure><video id="cmpA" src="${esc(ua.data?.signedUrl || "")}" playsinline muted preload="auto"></video><figcaption>${lab(a)}</figcaption></figure>
    <figure><video id="cmpB" src="${esc(ub.data?.signedUrl || "")}" playsinline muted preload="auto"></video><figcaption>${lab(b)}</figcaption></figure></div>
    <div class="vtools"><button class="btn" style="min-height:44px;padding:0 18px" data-act="cmpPlay">▶︎ Play both</button><button class="tb" data-act="cmpRestart">⟲ Restart</button>
      <div class="seg mini">${[0.25, 0.5, 1].map(r => `<button data-act="cmpRate" data-r="${r}" aria-pressed="${r === 1}">${r === 1 ? "1×" : r + "×"}</button>`).join("")}</div></div>
    <p class="small dim">Tip: start both clips at the same moment (for example the unrack) with the step buttons, then press Play both.</p>
    <div class="vtools"><span class="small muted">Left</span><button class="tb" data-act="cmpStep" data-v="A" data-d="-1">◀︎</button><button class="tb" data-act="cmpStep" data-v="A" data-d="1">▶︎</button><span class="small muted" style="margin-left:10px">Right</span><button class="tb" data-act="cmpStep" data-v="B" data-d="-1">◀︎</button><button class="tb" data-act="cmpStep" data-v="B" data-d="1">▶︎</button></div>`);
}

// ---------- voice notes ----------
function audioMime() { if (!window.MediaRecorder) return null; for (const m of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"]) if (MediaRecorder.isTypeSupported(m)) return m; return ""; }
async function startVoice() {
  const mime = audioMime(); if (mime === null || !navigator.mediaDevices?.getUserMedia) return toast("Voice notes aren't supported on this browser");
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast("Allow the microphone to record a voice note"); }
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), chunks = [], t0 = Date.now();
  rec.ondataavailable = e => e.data?.size && chunks.push(e.data);
  S.voice = { rec, stream, chunks, t0 };
  const bar = $("voiceBar"); bar.hidden = false;
  bar.innerHTML = `<span class="recdot"></span><span id="vTime">0:00</span><span class="small muted" style="flex:1">Recording… (max 60s)</span><button type="button" class="tb" data-act="vcancel">Cancel</button><button type="button" class="btn" style="min-height:40px;padding:0 14px" data-act="vstop">Stop</button>`;
  S.voice.tick = setInterval(() => { const s = (Date.now() - t0) / 1000; if ($("vTime")) $("vTime").textContent = fmtT(s); if (s >= 60) stopVoice(); }, 250);
  rec.start(500);
}
function killVoice() { if (!S.voice) return; clearInterval(S.voice.tick); try { S.voice.rec.state !== "inactive" && S.voice.rec.stop(); } catch (e) {} S.voice.stream.getTracks().forEach(t => t.stop()); }
async function stopVoice() {
  const v = S.voice; if (!v || v.done) return; v.done = true; clearInterval(v.tick);
  await new Promise(r => { v.rec.onstop = r; try { v.rec.stop(); } catch (e) { r(); } }); v.stream.getTracks().forEach(t => t.stop());
  const blob = new Blob(v.chunks, { type: cleanType(v.rec.mimeType) || "audio/mp4" }); v.blob = blob; v.secs = (Date.now() - v.t0) / 1000;
  const bar = $("voiceBar"); if (!bar) return;
  bar.innerHTML = `<audio controls src="${URL.createObjectURL(blob)}" style="flex:1;min-width:0;height:40px"></audio><button type="button" class="tb" data-act="vcancel">Discard</button><button type="button" class="btn" style="min-height:40px;padding:0 14px" data-act="vsend">Send</button>`;
}
async function sendVoice(btn) {
  const v = S.voice; if (!v?.blob) return; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  const type = cleanType(v.blob.type) || "audio/mp4", ext = type.includes("webm") ? "webm" : type.includes("ogg") ? "ogg" : "m4a";
  const path = `${S.me.id}/${crypto.randomUUID()}.${ext}`;
  await uploadClip(path, new Blob([v.blob], { type: type === "audio/x-m4a" ? "audio/mp4" : type }), () => {}, "media");
  const { data: cm, error } = await sb.from("comments").insert({ set_id: S.openSet, author_id: S.me.id, body: "", audio_path: path, video_t: S.pinT ?? null }).select("id").single(); if (error) throw error;
  notify("comment", cm.id); S.voice = null; $("voiceBar").hidden = true; S.pinT = null; pinChip(); S.dirty = true; S.threadN = -1; await refreshThread(); toast("Voice note sent");
}

// ---------- review mode (coach) ----------
async function startReviewMode(athleteId) {
  const sets = await fetchSets({ unreviewed: true, athlete: athleteId || undefined }); if (!sets.length) return toast("Nothing waiting for review");
  S.queue = sets.map(s => s.id).reverse(); S.queueTotal = S.queue.length; openSet(S.queue[0]);
}
function nextInQueue(id) {
  if (!S.queue) return false; S.queue = S.queue.filter(x => x !== id);
  if (!S.queue.length) { S.queue = null; close(); toast("All caught up. Nice work"); render(); return true; }
  S.dirty = true; openSet(S.queue[0]); return true;
}

// ---------- meet prep (v1.5) ----------
const classLimit = wc => { const m = String(wc || "").match(/(\d+(?:\.\d+)?)/); return m ? +m[1] : null; };
async function loadPlan(athleteId) { const { data } = await sb.from("meet_plans").select("*").eq("athlete_id", athleteId).maybeSingle(); return data || { athlete_id: athleteId, data: {}, approved: false, _new: true }; }
async function savePlan(p) {
  const row = { athlete_id: p.athlete_id, data: p.data }; if (S.me.role === "coach") row.approved = !!p.approved;
  const q = p._new ? sb.from("meet_plans").insert(row) : sb.from("meet_plans").update(row).eq("athlete_id", p.athlete_id);
  const { data, error } = await q.select().single(); if (error) throw error; return data;
}
const wuText = o => { const w = warmups(o); return w.length ? `<b>Warm-ups:</b> ${w.map(x => x + " kg").join(" → ")} → opener ${r1(o)} kg` : ""; };
function warmups(opener) { if (!opener) return []; const out = [20]; for (const f of [0.4, 0.55, 0.7, 0.8, 0.88, 0.94]) { const w = rd(opener * f); if (w > out.at(-1)) out.push(w); } return out; }
// Meets are stored per date in meet_plans.data.meets: { "2027-01-30": { name, att: { Squat: [kg, kg, kg] }, res: { Squat: [true, false, null] } } }
function meetsOf(p) {
  const d = p?.data || {}, ms = { ...(d.meets || {}) };
  if (d.plan && Object.keys(d.plan).length && !Object.keys(ms).length) ms[d.date || today()] = { name: d.name || "", att: d.plan, res: d.results || {} }; // older saved attempts
  return Object.entries(ms).map(([date, x]) => ({ date, name: x.name || "", att: x.att || {}, res: x.res || {} })).sort((a, b) => a.date.localeCompare(b.date));
}
const madeBest = (mt, L) => { let b = null; (mt.att[L] || []).forEach((w, i) => { if (mt.res[L]?.[i] === true && w != null) b = Math.max(b || 0, +w); }); return b; };
const meetTotal = mt => mt && LIFTS.every(L => madeBest(mt, L) != null) ? LIFTS.reduce((s, L) => s + madeBest(mt, L), 0) : null;
const currentMeet = p => { const ms = meetsOf(p).filter(m => LIFTS.some(L => madeBest(m, L) != null)); return ms.at(-1) || null; };
// made attempts become singles at RPE 10, so the progress charts count them
const meetSets = p => meetsOf(p).flatMap(m => LIFTS.flatMap(L => (m.att[L] || []).map((w, i) => m.res[L]?.[i] === true && w != null ? { lift: L, weight_kg: +w, reps: 1, rpe: 10, performed_on: m.date, verdict: "good", meet: true } : null).filter(Boolean)));
async function meetDay() {
  const p = await loadPlan(S.me.id), m = S.membership; S.plan = p;
  const date = S.meetDate || (m?.meet_date && daysTo(m.meet_date) >= -3 ? m.meet_date : today()); S.meetDate = date;
  const all = meetsOf(p), mt = all.find(x => x.date === date) || { date, name: m?.meet_date === date ? m.meet_name || "" : "", att: {}, res: {} };
  const kit = lsGet("wl-kit", {}), tot = meetTotal(mt);
  const KIT = ["Singlet", "Belt", "Knee sleeves", "Wrist wraps", "Squat shoes", "Deadlift shoes", "Long socks", "T-shirt", "Chalk", "ID / passport", "Federation card", "Food & water"];
  const past = all.filter(x => x.date !== date && meetTotal(x) != null).reverse();
  open(`<div class="meetday">
    <div class="small muted" style="font-weight:700;letter-spacing:.1em">MEET DAY</div>
    <div class="grid2" style="margin-top:6px"><div><label for="mdName" style="margin-top:0">Meet</label><input id="mdName" value="${esc(mt.name)}" placeholder="e.g. Nationals"></div><div><label for="mdDate" style="margin-top:0">Date</label><input id="mdDate" type="date" value="${esc(date)}"></div></div>
    <div class="muted small" style="margin-top:6px">${daysTo(date) > 0 ? daysTo(date) + " days to go" : daysTo(date) === 0 ? "Today" : "Results"}. Enter each attempt in ${unit()}, then tap ⚪ made or 🔴 missed.</div>
    ${tot ? `<div class="card" style="margin-top:12px;text-align:center"><div class="small muted">Total</div><div class="num" style="font-family:var(--cond);font-size:44px;font-weight:800">${kg(tot)}</div><div class="small muted">${lb(tot)}</div></div>` : ""}
    ${LIFTS.map(L => { const a = mt.att[L] || [], r = mt.res[L] || [], w = warmups(a[0]);
      return `<div class="card" style="margin-top:10px"><div class="row" style="gap:8px">${liftBadge(L)}<b>${L}</b>${madeBest(mt, L) ? `<span class="pill ok" style="margin-left:auto">Best ${kg(madeBest(mt, L))}</span>` : ""}</div>
      <div class="attrow">${[0, 1, 2].map(i => `<div class="atc ${r[i] === true ? "made" : r[i] === false ? "miss" : ""}"><div class="small dim">${["1st", "2nd", "3rd"][i]}</div>
        <input class="atw" inputmode="decimal" data-att="${L}" data-i="${i}" value="${a[i] != null ? fromKg(a[i]) : ""}" aria-label="${L} attempt ${i + 1} in ${unit()}">
        <div class="row" style="gap:4px;justify-content:center"><button class="mk" data-act="attRes" data-l="${L}" data-i="${i}" data-v="1" aria-label="Made" aria-pressed="${r[i] === true}">⚪</button><button class="mk" data-act="attRes" data-l="${L}" data-i="${i}" data-v="0" aria-label="Missed" aria-pressed="${r[i] === false}">🔴</button></div></div>`).join("")}</div>
      <div class="small muted" id="wu-${L}" style="margin-top:8px">${wuText(a[0])}</div></div>`; }).join("")}
    <p class="small dim" style="margin-top:10px">Made lifts count as singles in your progress charts and estimated max.</p>
    ${past.length ? `<h3 class="thhead">Past meets</h3>${past.map(x => `<div class="row sp small" style="padding:6px 0;border-top:1px solid var(--line)"><span><b>${esc(x.name || "Meet")}</b> · ${fmtD(x.date)}</span><span>${kg(meetTotal(x))}</span></div>`).join("")}` : ""}
    <h3 class="thhead">Kit checklist</h3>
    <div class="kit">${KIT.map(k => `<label class="kchk"><input type="checkbox" data-kit="${esc(k)}" ${kit[k] ? "checked" : ""}> ${esc(k)}</label>`).join("")}</div>
    <button class="btn ghost full" style="margin-top:14px" data-act="closeMeet">Done</button></div>`);
}
// saves run one after another so quick edits on meet day never overwrite each other
function saveMeet(change) { const run = (S.meetQ || Promise.resolve()).catch(() => {}).then(() => saveMeetNow(change)); S.meetQ = run; return run; }
async function saveMeetNow(change) {
  const p = S.plan, ms = { ...(p.data.meets || {}) }; for (const x of meetsOf(p)) if (!ms[x.date]) ms[x.date] = { name: x.name, att: x.att, res: x.res };
  const date = S.meetDate, mt = ms[date] ? JSON.parse(JSON.stringify(ms[date])) : { name: "", att: {}, res: {} }; mt.att = mt.att || {}; mt.res = mt.res || {};
  change(mt); ms[date] = mt; const data = { ...p.data, meets: ms }; delete data.plan; delete data.results;
  p.data = data; S.plan = await savePlan(p); S.dirty = true;
}
async function setAttemptResult(L, i, v) {
  await S.meetQ; await saveMeet(mt => { const arr = (mt.res[L] || [null, null, null]).slice(); arr[i] = arr[i] === v ? null : v; mt.res[L] = arr; }); await meetDay();
}
async function loadBW(athleteId) { const { data } = await sb.from("bodyweights").select("on_date, kg").eq("athlete_id", athleteId).order("on_date").limit(120); return data || []; }
function bwChart(rows, limit) {
  if (rows.length < 2) return "";
  const W = 340, H = 120, L = 6, R = 6, T = 10, B = 20, t = d => parseD(d).getTime(), t0 = t(rows[0].on_date), t1 = t(rows.at(-1).on_date);
  const vs = rows.map(r => +r.kg).concat(limit ? [limit] : []), lo = Math.min(...vs) - 0.8, hi = Math.max(...vs) + 0.8;
  const X = d => L + (t1 === t0 ? 0 : (t(d) - t0) / (t1 - t0)) * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  return `<svg class="pchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bodyweight over time">${limit ? `<line x1="${L}" x2="${W - R}" y1="${Y(limit).toFixed(1)}" y2="${Y(limit).toFixed(1)}" stroke="#fbbf24" stroke-dasharray="5 4"/><text x="${W - R}" y="${(Y(limit) - 4).toFixed(1)}" fill="#fbbf24" font-size="11" text-anchor="end">${limit} kg limit</text>` : ""}
    <polyline points="${rows.map(r => X(r.on_date).toFixed(1) + "," + Y(+r.kg).toFixed(1)).join(" ")}" fill="none" stroke="#fff" stroke-width="2"/>${rows.map(r => `<circle cx="${X(r.on_date).toFixed(1)}" cy="${Y(+r.kg).toFixed(1)}" r="2.6" fill="#fff"/>`).join("")}
    <text x="${L}" y="${H - 5}" fill="#71717a" font-size="11">${fmtD(rows[0].on_date)}</text><text x="${W - R}" y="${H - 5}" fill="#71717a" font-size="11" text-anchor="end">${fmtD(rows.at(-1).on_date)}</text></svg>`;
}
function bwCardHTML(rows, wc, mine) {
  const lim = classLimit(wc), last = rows.at(-1), diff = last && lim ? +last.kg - lim : null;
  return `<div class="card"><div class="row sp"><div><div class="small muted" style="font-weight:600">Bodyweight</div><div class="num" style="font-family:var(--cond);font-size:32px;font-weight:800;line-height:1.1">${last ? r1(+last.kg) + " kg" : "–"}</div>
    <div class="small ${diff == null ? "dim" : diff > 0 ? "warn" : "ok"}">${diff == null ? (lim ? "Log your weight to track the cut" : "Add your weight class in My details") : diff > 0 ? r1(diff) + " kg over the " + lim + " kg class" : "Under the " + lim + " kg class by " + r1(-diff) + " kg"}</div></div>
    ${mine ? `<form id="bwf" class="row" style="gap:6px"><input id="bwIn" inputmode="decimal" placeholder="kg" style="width:84px" aria-label="Today's bodyweight in kg"><button class="btn" style="min-height:50px;padding:0 14px">Log</button></form>` : ""}</div>
    ${bwChart(rows.slice(-30), lim)}</div>`;
}

// ---------- billing (v1.6) ----------
function billingSummary() {
  const ms = S.members; if (!ms.length) return "";
  const fees = ms.reduce((a, m) => a + (+m.monthly_fee || 0), 0), over = ms.filter(m => m.paid_until && daysTo(m.paid_until) < 0 || (m.monthly_fee && !m.paid_until)), soon = ms.filter(m => m.paid_until && daysTo(m.paid_until) >= 0 && daysTo(m.paid_until) <= 5);
  if (!fees && !over.length) return "";
  const remind = m => `https://wa.me/?text=${encodeURIComponent(`Hi ${(m.profiles?.full_name || "").split(" ")[0]}, quick reminder that your coaching fee${m.monthly_fee ? " of " + m.monthly_fee : ""} is ${m.paid_until && daysTo(m.paid_until) >= 0 ? "due " + fmtD(m.paid_until) : "overdue"}. Thanks!`)}`;
  return `<div class="card" style="margin-bottom:12px"><div class="row sp"><b>Billing</b><span class="small muted">${fees ? "Fees per month: " + r1(fees) : ""}</span></div>
    ${over.length ? `<div class="small bad" style="margin-top:8px;font-weight:700">${over.length} overdue</div>${over.map(m => `<div class="row sp small" style="margin-top:6px"><span>${esc(m.profiles?.full_name || "Lifter")} · ${m.paid_until ? "since " + fmtD(m.paid_until) : "never paid"}</span><a class="link small" target="_blank" rel="noopener" href="${remind(m)}">Remind on WhatsApp</a></div>`).join("")}` : `<div class="small ok" style="margin-top:6px">Nobody is overdue</div>`}
    ${soon.length ? `<div class="small warn" style="margin-top:8px;font-weight:700">Due in the next 5 days</div>${soon.map(m => `<div class="row sp small" style="margin-top:6px"><span>${esc(m.profiles?.full_name || "Lifter")} · ${fmtD(m.paid_until)}</span><a class="link small" target="_blank" rel="noopener" href="${remind(m)}">Remind</a></div>`).join("")}` : ""}</div>`;
}
function lifterBillBanner(m) {
  if (!m || !m.paid_until) return ""; const d = daysTo(m.paid_until); if (d > 3) return "";
  return `<div class="nb" style="margin-top:10px;border-color:${d < 0 ? "#5b2525" : "#5c4a14"}"><div><b>${d < 0 ? "Coaching fee overdue" : "Coaching fee due " + (d === 0 ? "today" : "in " + d + " day" + (d > 1 ? "s" : ""))}</b><div class="small muted">${m.monthly_fee ? "Amount: " + m.monthly_fee + " · " : ""}Paid until ${fmtD(m.paid_until)}. Your coach marks it paid.</div></div></div>`;
}
async function maybeCleanup() { const k = "wl-clean-" + S.me.id; if (lsGet(k, "") === today()) return; lsSet(k, today()); sb.functions.invoke("cleanup", { body: {} }).catch(() => {}); }
const brandURL = p => p ? `${SUPABASE_URL}/storage/v1/object/public/brand/${p}` : "";
const BRAND = ["#ffffff", "#fbbf24", "#f87171", "#60a5fa", "#4ade80", "#c084fc", "#fb923c"];

// ---------- programming (v1.7) ----------
const progData = p => { const d = p?.data && typeof p.data === "object" ? p.data : {}; d.weeks = Array.isArray(d.weeks) ? d.weeks : []; return d; };
const itemRx = it => esc(`${+it.sets || 0} × ${+it.reps || 0}${it.rpe ? " @ RPE " + (+it.rpe) : it.pct ? " @ " + (+it.pct) + "%" : ""}`);
// v1.98.2: program items are typed by coaches; force the numbers to numbers before anything renders them
const numOr = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
function cleanProgram(p) {
  if (!p || !p.data || typeof p.data !== "object") return p;
  const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== "object") return;
    if (Array.isArray(o.items)) o.items = o.items.filter(it => it && typeof it === "object").map(it => ({ ...it, sets: Math.max(0, Math.min(20, Math.round(numOr(it.sets, 1)))), reps: Math.max(0, Math.min(100, Math.round(numOr(it.reps, 1)))), rpe: it.rpe == null || it.rpe === "" ? null : numOr(it.rpe, null), pct: it.pct == null || it.pct === "" ? null : numOr(it.pct, null), lift: String(it.lift ?? ""), note: it.note == null ? it.note : String(it.note), video: !!it.video }));
    for (const k of Object.keys(o)) if (k !== "items" && o[k] && typeof o[k] === "object") walk(o[k]); };
  walk(p.data); return p;
}
async function loadPrograms() { const { data, error } = await sb.from("programs").select("*").eq("team_id", S.team.id).order("created_at", { ascending: false }); if (error) throw error; S.programs = (data || []).map(cleanProgram); return S.programs; }
async function saveProgram(p) { const { error } = await sb.from("programs").update({ name: p.name, data: p.data, updated_at: new Date().toISOString() }).eq("id", p.id); if (error) throw error; }
async function rPlans() {
  $("cv").innerHTML = `<div class="row sp"><h1 style="margin:0">Programs</h1><button class="btn" style="min-height:44px;padding:0 16px" data-act="newProg">+ New</button></div><div class="list" id="plist" style="margin-top:12px"><p class="muted"><span class="spin"></span></p></div>`;
  const ps = await loadPrograms();
  $("plist").innerHTML = ps.length ? ps.map(p => { const d = progData(p), n = S.members.filter(m => m.program_id === p.id).length;
    return `<button class="item" data-act="openProg" data-id="${p.id}"><span><b>${esc(p.name)}</b><br><span class="small muted">${d.weeks.length} week${d.weeks.length === 1 ? "" : "s"} · ${n ? n + " lifter" + (n > 1 ? "s" : "") : "Not assigned"}</span></span><span>›</span></button>`; }).join("")
    : `<div class="empty">Write a training block once and every lifter sees today's session with their own weights.<br><button class="btn" style="margin-top:12px" data-act="newProg">Create your first program</button></div>`;
}
function rProgram() {
  const p = S.prog, d = progData(p); S.pw = Math.min(S.pw || 0, Math.max(0, d.weeks.length - 1)); const wk = d.weeks[S.pw];
  if (wk) S.pd = Math.min(S.pd || 0, Math.max(0, wk.days.length - 1)); const day = wk?.days[S.pd];
  $("cv").innerHTML = `<button class="link" data-act="backPlans">‹ Programs</button>
    <div class="row sp"><h1 style="margin:4px 0 2px">${esc(p.name)}</h1><button class="link small" data-act="renameProg">Rename</button></div>
    <div class="small muted">${d.weeks.length} week block</div>
    <div class="wkbar">${d.weeks.map((w, i) => `<button data-act="pweek" data-i="${i}" aria-pressed="${i === S.pw}">W${i + 1}</button>`).join("")}<button data-act="addWeek">+ Week</button></div>
    ${wk ? `<div class="row sp" style="margin:10px 0 6px"><b>Week ${S.pw + 1}</b><span class="row" style="gap:12px"><button class="link small" data-act="copyWeek">Copy to new week</button><button class="link small" data-act="delWeek">Delete week</button></span></div>
      <div class="chips">${wk.days.map((x, i) => `<button class="chip" data-act="pday" data-i="${i}" aria-pressed="${i === S.pd}">${esc(x.name)}</button>`).join("")}<button class="chip" data-act="addDay">+ Day</button></div>
      ${day ? `<div class="list" style="margin-top:10px">${day.items.map((it, i) => `<div class="card pitem"><div class="row sp"><div class="row" style="gap:8px">${liftBadge(it.lift)}<b>${esc(it.lift)}</b></div><span class="row" style="gap:10px"><button class="link small" data-act="mvItem" data-i="${i}" data-d="-1" aria-label="Move up">↑</button><button class="link small" data-act="delItem" data-i="${i}" aria-label="Delete exercise">✕</button></span></div>
          <div class="row wrapr" style="gap:6px;margin-top:8px"><span class="rx">${itemRx(it)}</span>${it.video ? `<span class="small muted">🎥 Video on top set</span>` : ""}</div>${it.note ? `<div class="small muted" style="margin-top:6px">${esc(it.note)}</div>` : ""}</div>`).join("")}
        <button class="add" data-act="addItem">+ Add exercise</button></div>
        <div class="row" style="gap:14px;margin-top:6px"><button class="link small" data-act="renameDay">Rename day</button><button class="link small" data-act="delDay">Delete day</button></div>` : `<div class="empty" style="margin-top:10px">Add a training day to this week.</div>`}`
    : `<div class="empty" style="margin-top:12px">Add the first week of the block.</div>`}
    <h2>Assign to lifters</h2>
    <div class="card"><label for="pStart" style="margin-top:0">Start date (week 1, day 1)</label><input id="pStart" type="date" value="${S.progStart || nextMonday()}">
      <div class="list" style="margin-top:10px">${S.members.length ? S.members.map(m => `<label class="item" style="cursor:pointer"><span class="row" style="gap:10px">${avatar(m.profiles?.full_name)}<span><b>${esc(m.profiles?.full_name || "Lifter")}</b><br><span class="small muted">${m.program_id === p.id ? "On this program since " + fmtD(m.program_start) : m.program_id ? "On another program" : "No program"}</span></span></span><input type="checkbox" class="asg" aria-label="Assign" data-asg="${m.athlete_id}" ${m.program_id === p.id ? "checked" : ""}></label>`).join("") : `<div class="empty">No lifters yet.</div>`}</div>
      <button class="btn full" style="margin-top:10px" data-act="assignProg">Save assignments</button></div>
    <button class="btn danger full" style="margin-top:18px" data-act="delProg">Delete program</button>`;
}
const nextMonday = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return ymd(d); };
function itemForm(cb) {
  let lift = "Squat", mode = "rpe";
  open(`<h2 style="margin-top:4px">Add exercise</h2><form id="itf" novalidate>
    <label>Lift</label><div class="chips" id="iLift">${[...LIFTS, "Other"].map(l => `<button type="button" class="chip" data-l="${l}" aria-pressed="${l === lift}">${l}</button>`).join("")}</div>
    <input id="iOther" placeholder="Exercise, e.g. Pause squat" hidden style="margin-top:8px" aria-label="Exercise name">
    <div class="grid2"><div><label for="iSets">Sets</label><input id="iSets" inputmode="numeric" value="3"></div><div><label for="iReps">Reps</label><input id="iReps" inputmode="numeric" value="3"></div></div>
    <label>Load by</label><div class="seg" style="margin:0"><button type="button" data-m="rpe" aria-pressed="true">RPE</button><button type="button" data-m="pct" aria-pressed="false">% of max</button></div>
    <label for="iVal" id="iValL">RPE</label><input id="iVal" inputmode="decimal" value="8">
    <label class="kchk" style="margin-top:12px"><input type="checkbox" id="iVid"> Ask for video on the top set</label>
    <label for="iNote">Note (optional)</label><input id="iNote" placeholder="e.g. 2 second pause">
    <p class="err" id="iErr" aria-live="polite"></p><button class="btn full">Add</button></form>`);
  $("iLift").onclick = e => { const b = e.target.closest("[data-l]"); if (!b) return; lift = b.dataset.l; $("iLift").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("iOther").hidden = lift !== "Other"; };
  document.querySelectorAll("#itf .seg button").forEach(b => b.onclick = () => { mode = b.dataset.m; document.querySelectorAll("#itf .seg button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("iValL").textContent = mode === "rpe" ? "RPE" : "% of max"; $("iVal").value = mode === "rpe" ? "8" : "80"; });
  $("itf").onsubmit = e => { e.preventDefault(); const name = lift === "Other" ? $("iOther").value.trim() : lift, sets = parseInt($("iSets").value, 10), reps = parseInt($("iReps").value, 10), val = num($("iVal").value);
    if (!name) return $("iErr").textContent = "Enter the exercise name.";
    if (!(sets > 0 && sets <= 20) || !(reps > 0 && reps <= 30)) return $("iErr").textContent = "Enter sets (1–20) and reps (1–30).";
    if (mode === "rpe" ? !(val >= 5 && val <= 10) : !(val >= 30 && val <= 110)) return $("iErr").textContent = mode === "rpe" ? "RPE should be 5–10." : "Percent should be 30–110.";
    cb({ lift: name, sets, reps, rpe: mode === "rpe" ? val : null, pct: mode === "pct" ? val : null, video: $("iVid").checked, note: $("iNote").value.trim() || null }); close(); };
}
async function loadMyProgram() {
  const m = S.membership; if (!m?.program_id) return null;
  const { data } = await sb.from("programs").select("id, name, data").eq("id", m.program_id).maybeSingle(); return cleanProgram(data);
}
function targetKg(it, prof, st) {
  const L = mainLift(it.lift); if (!L) return null;
  const best = Math.max(st?.[L]?.now || 0, +prof?.["best_" + L.toLowerCase()] || 0) || null; if (!best) return null;
  if (it.pct) return rd(best * it.pct / 100);
  if (it.rpe) { const e = it.reps + (10 - it.rpe), lo = Math.max(1, Math.floor(e)), f = e - lo, pc = f ? pctAt(lo) + (pctAt(lo + 1) - pctAt(lo)) * f : pctAt(lo); return rd(best * pc / 100); }
  return null;
}
function progPos(m, d) { if (!m?.program_start) return null; const days = Math.round((parseD(today()) - parseD(m.program_start)) / 864e5); if (days < 0) return { before: true, days: -days }; const w = Math.floor(days / 7); return w >= d.weeks.length ? { done: true } : { w }; }
async function todayCard(hist) {
  const el = $("today"); if (!el) return; const p = await loadMyProgram(); if (!p) { el.innerHTML = ""; return; }
  const d = progData(p), pos = progPos(S.membership, d);
  if (!pos) { el.innerHTML = ""; return; }
  if (pos.before) { el.innerHTML = `<h2>Today</h2><div class="card"><b>${esc(p.name)}</b><div class="small muted">Starts ${fmtD(S.membership.program_start)} (${pos.days} day${pos.days > 1 ? "s" : ""} to go).</div></div>`; return; }
  if (pos.done) { el.innerHTML = `<h2>Today</h2><div class="card"><b>${esc(p.name)}</b><div class="small muted">Block finished. Ask your coach for the next one.</div></div>`; return; }
  const wk = d.weeks[pos.w]; if (!wk?.days.length) { el.innerHTML = ""; return; }
  const ws = plusDays(S.membership.program_start, pos.w * 7), done = {};
  for (const s of hist) if (s.plan_ref && String(s.performed_on).slice(0, 10) >= ws) done[s.plan_ref] = s;
  const dayDone = i => wk.days[i].items.length > 0 && wk.days[i].items.every((it, j) => Array.from({ length: it.sets }, (_, n) => done[`${p.id}:${pos.w}:${i}:${j}:${n}`]).every(Boolean));
  if (S.tday == null || S.tday >= wk.days.length) { S.tday = wk.days.findIndex((_, i) => !dayDone(i)); if (S.tday < 0) S.tday = wk.days.length - 1; }
  const day = wk.days[S.tday], st = liftStats(hist);
  if (!day.items.length) { el.innerHTML = `<h2>Today</h2><div class="chips" style="margin-bottom:10px">${wk.days.map((x, i) => `<button class="chip" data-act="tday" data-i="${i}" aria-pressed="${i === S.tday}">${esc(x.name)}</button>`).join("")}</div><div class="card small muted">Nothing planned for ${esc(day.name)}.</div>`; return; }
  S.todayCtx = { p, pos, st };
  el.innerHTML = `<h2>Today</h2><div class="sub small muted" style="margin:-6px 0 8px">${esc(p.name)} · Week ${pos.w + 1} of ${d.weeks.length}</div>
    <div class="chips" style="margin-bottom:10px">${wk.days.map((x, i) => `<button class="chip" data-act="tday" data-i="${i}" aria-pressed="${i === S.tday}">${dayDone(i) ? "✓ " : ""}${esc(x.name)}</button>`).join("")}</div>
    ${day.items.map((it, j) => { const key = `${p.id}:${pos.w}:${S.tday}:${j}`, t = targetKg(it, S.me, st), n = Array.from({ length: it.sets }, (_, k) => done[key + ":" + k]).filter(Boolean).length;
      return `<div class="card" style="margin-bottom:10px"><div class="row sp"><div class="row" style="gap:8px">${liftBadge(it.lift)}<b>${esc(it.lift)}</b></div><span class="pill ${n === it.sets ? "ok" : ""}" style="${n === it.sets ? "" : "color:var(--mute)"}">${n} / ${it.sets} done</span></div>
        <div class="small muted" style="margin:4px 0 6px">${itemRx(it)}${it.note ? " · " + esc(it.note) : ""}</div>
        ${Array.from({ length: it.sets }, (_, k) => { const s = done[key + ":" + k];
          return `<button class="pset ${s ? "on" : ""}" data-act="${s ? "noop" : "logPlanned"}" data-j="${j}" data-k="${k}"><span class="n">${k + 1}</span><span class="w">${s ? kg(s.weight_kg) + " × " + s.reps : t ? kg(t) + " × " + it.reps : it.reps + " reps"}</span><span class="small muted">${s ? (s.rpe != null ? "RPE " + +s.rpe : "") : it.rpe ? "target RPE " + it.rpe : it.pct ? it.pct + "%" : ""}${!s && it.video && k === it.sets - 1 ? " · 🎥" : ""}</span><span class="chk ${s ? "ok" : ""}">${s ? "✓" : ""}</span></button>`; }).join("")}</div>`; }).join("")}`;
}

// ---------- team: coaches, branding, announcements, leaderboard (v1.6 / v1.9) ----------
function dots(total, bw, div) {
  if (!total || !bw) return null; const F = div === "F";
  const b = Math.min(Math.max(bw, 40), F ? 150 : 210);
  const c = F ? [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706] : [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093];
  return total * 500 / (c[0] + c[1] * b + c[2] * b ** 2 + c[3] * b ** 3 + c[4] * b ** 4);
}
async function boardHTML() {
  const { data, error } = await sb.rpc("team_board"); if (error) throw error;
  const rows = (data || []).map(r => ({ ...r, dots: r.division ? dots(+r.total, +r.bodyweight, r.division) : null })).sort((a, b) => (b.dots ?? -1) - (a.dots ?? -1) || b.total - a.total);
  if (!rows.length) return `<div class="empty">No one on the board yet. Lifters turn it on in My details.</div>`;
  return `<div class="card board">${rows.map((r, i) => `<div class="brow${r.is_me ? " me" : ""}"><span class="rk">${i + 1}</span><span style="flex:1;min-width:0"><b>${esc(r.full_name)}</b>${r.is_me ? " (you)" : ""}<br><span class="small muted">${r.weight_class ? esc(r.weight_class) + " · " : ""}Total ${kg(r.total)}</span></span><span class="dts">${r.dots ? r1(r.dots) : "–"}<small>DOTS</small></span></div>`).join("")}</div>
    <p class="small dim">DOTS compares lifters across bodyweights. It needs a logged bodyweight and the division in My details.</p>`;
}
async function loadAnnouncements(teamId, limit = 5) { const { data } = await sb.from("announcements").select("id, body, created_at, author_id, profiles(full_name)").eq("team_id", teamId).order("created_at", { ascending: false }).limit(limit); return data || []; }
const annHTML = list => list.map(a => `<div class="ann"><div class="small muted"><b>${esc(a.profiles?.full_name || "Coach")}</b> · ${ago(a.created_at)}</div><p>${esc(a.body)}</p>${S.me.role === "coach" ? `<button class="link small" data-act="delAnn" data-id="${a.id}">Delete</button>` : ""}</div>`).join("");
async function loadCoaches() {
  const { data: asst } = await sb.from("team_coaches").select("coach_id, approved, profiles(full_name)").eq("team_id", S.team.id);
  const { data: head } = await sb.from("profiles").select("id, full_name").eq("id", S.team.coach_id).maybeSingle();
  return [{ id: S.team.coach_id, name: head?.full_name || "Head coach", head: true }, ...(asst || []).map(a => ({ id: a.coach_id, name: a.profiles?.full_name || "Coach", pending: a.approved === false }))];
}
const coachLink = () => location.origin + location.pathname + "?coach=" + S.team.coach_code;

// ---------- v1.90 events ----------
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  try {
    // video tools
    if (a === "vrate") { const v = vidEl(); if (v) v.playbackRate = +b.dataset.r; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    else if (a === "vstep") { const v = vidEl(); if (v) { v.pause(); v.currentTime = Math.max(0, v.currentTime + (+b.dataset.d) / 30); } }
    else if (a === "vpin") { const v = vidEl(); if (!v) return; v.pause(); S.pinT = v.currentTime; pinChip(); document.querySelector("#panel .cform textarea")?.focus(); }
    else if (a === "unpin") { S.pinT = null; pinChip(); }
    else if (a === "seek") { const v = vidEl(); if (v) { v.currentTime = +b.dataset.t; v.pause(); v.scrollIntoView({ block: "center", behavior: "smooth" }); } }
    else if (a === "vdraw") startDraw();
    else if (a === "dcolor") { if (S.draw) S.draw.color = b.dataset.c; b.parentElement.querySelectorAll("[data-act=dcolor]").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    else if (a === "dundo") { S.draw?.strokes.pop(); S.draw?.redraw(); }
    else if (a === "dcancel") endDraw();
    else if (a === "dsend") { b.disabled = true; b.innerHTML = '<span class="spin"></span>'; await sendDrawing(); }
    else if (a === "vcompare") await compareSheet(b.dataset.id);
    else if (a === "compareWith") await compareWith(b.dataset.id);
    else if (a === "reopenSet") openSet(b.dataset.id);
    else if (a === "cmpPlay") { const A = $("cmpA"), B = $("cmpB"); if (A.paused) { await Promise.all([A.play(), B.play()]); b.textContent = "❚❚ Pause"; } else { A.pause(); B.pause(); b.textContent = "▶︎ Play both"; } }
    else if (a === "cmpRestart") { for (const v of [$("cmpA"), $("cmpB")]) { v.pause(); v.currentTime = 0; } }
    else if (a === "cmpRate") { for (const v of [$("cmpA"), $("cmpB")]) v.playbackRate = +b.dataset.r; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    else if (a === "cmpStep") { const v = $("cmp" + b.dataset.v); v.pause(); v.currentTime = Math.max(0, v.currentTime + (+b.dataset.d) / 30); }
    // voice notes
    else if (a === "vrec") await startVoice();
    else if (a === "vstop") await stopVoice();
    else if (a === "vcancel") { killVoice(); S.voice = null; $("voiceBar").hidden = true; }
    else if (a === "vsend") await sendVoice(b);
    // coach review
    else if (a === "reviewMode") await startReviewMode(b.dataset.id);
    else if (a === "revLifter") { S.revLifter = b.dataset.id; rReview(); window.scrollTo(0, 0); }
    else if (a === "revBack") { S.revLifter = null; rReview(); }
    else if (a === "skipQ") { const id = b.dataset.id; S.queue = S.queue.filter(x => x !== id).concat([id]); openSet(S.queue[0]); }
    else if (a === "star") { const on = b.dataset.on !== "1"; const { error } = await sb.from("sets").update({ starred: on }).eq("id", b.dataset.id); if (error) throw error; b.dataset.on = on ? "1" : "0"; b.textContent = on ? "★ Starred" : "☆ Star"; b.setAttribute("aria-pressed", on); S.dirty = true; toast(on ? "Starred. This clip won't be cleared" : "Unstarred"); }
    else if (a === "toggleStarred") { S.starredOnly = !S.starredOnly; S.showReviewed = S.starredOnly ? true : S.showReviewed; rReview(); }
    // meet prep
    else if (a === "meetDay") await meetDay();
    else if (a === "attRes") await setAttemptResult(b.dataset.l, +b.dataset.i, b.dataset.v === "1");
    else if (a === "closeMeet") { S.meetDate = null; close(); render(); }
    // programs
    else if (a === "newProg") { open(`<h2 style="margin-top:4px">New program</h2><form id="npf2"><label for="npN">Name</label><input id="npN" placeholder="e.g. Nationals peak" maxlength="80"><label for="npW">Weeks</label><input id="npW" inputmode="numeric" value="4"><label for="npD">Training days per week</label><input id="npD" inputmode="numeric" value="3"><p class="err" id="npE"></p><button class="btn full">Create</button></form>`);
      $("npf2").onsubmit = async ev => { ev.preventDefault(); const name = $("npN").value.trim(), w = Math.min(16, Math.max(1, parseInt($("npW").value, 10) || 4)), dn = Math.min(7, Math.max(1, parseInt($("npD").value, 10) || 3)); if (!name) return $("npE").textContent = "Give it a name.";
        const data = { weeks: Array.from({ length: w }, () => ({ days: Array.from({ length: dn }, (_, i) => ({ name: "Day " + (i + 1), items: [] })) })) };
        const { data: p, error } = await sb.from("programs").insert({ team_id: S.team.id, name, data }).select().single(); if (error) return $("npE").textContent = error.message;
        close(); S.prog = p; S.pw = 0; S.pd = 0; rProgram(); }; }
    else if (a === "openProg") { S.prog = S.programs.find(p => p.id === b.dataset.id); S.pw = 0; S.pd = 0; rProgram(); window.scrollTo(0, 0); }
    else if (a === "backPlans") { S.prog = null; rPlans(); }
    else if (a === "pweek") { S.pw = +b.dataset.i; S.pd = 0; rProgram(); }
    else if (a === "pday") { S.pd = +b.dataset.i; rProgram(); }
    else if (["addWeek", "copyWeek", "delWeek", "addDay", "delDay", "delItem", "mvItem", "renameDay", "renameProg", "addItem"].includes(a)) {
      const p = S.prog, d = progData(p); p.data = d; const wk = d.weeks[S.pw];
      if (a === "addWeek") { d.weeks.push({ days: (d.weeks.at(-1)?.days || [{ name: "Day 1" }]).map(x => ({ name: x.name, items: [] })) }); S.pw = d.weeks.length - 1; S.pd = 0; }
      else if (a === "copyWeek") { d.weeks.splice(S.pw + 1, 0, JSON.parse(JSON.stringify(wk))); S.pw++; toast("Week copied"); }
      else if (a === "delWeek") { if (!confirm("Delete week " + (S.pw + 1) + "?")) return; d.weeks.splice(S.pw, 1); S.pw = Math.max(0, S.pw - 1); }
      else if (a === "addDay") { wk.days.push({ name: "Day " + (wk.days.length + 1), items: [] }); S.pd = wk.days.length - 1; }
      else if (a === "delDay") { if (!confirm("Delete " + wk.days[S.pd].name + "?")) return; wk.days.splice(S.pd, 1); S.pd = Math.max(0, S.pd - 1); }
      else if (a === "delItem") wk.days[S.pd].items.splice(+b.dataset.i, 1);
      else if (a === "mvItem") { const it = wk.days[S.pd].items, i = +b.dataset.i; if (i > 0) [it[i - 1], it[i]] = [it[i], it[i - 1]]; }
      else if (a === "renameDay") { const n = prompt("Day name", wk.days[S.pd].name); if (!n?.trim()) return; wk.days[S.pd].name = n.trim().slice(0, 30); }
      else if (a === "renameProg") { const n = prompt("Program name", p.name); if (!n?.trim()) return; p.name = n.trim().slice(0, 80); }
      else if (a === "addItem") { return itemForm(async it => { wk.days[S.pd].items.push(it); await saveProgram(p); rProgram(); }); }
      await saveProgram(p); rProgram(); }
    else if (a === "assignProg") { const p = S.prog, start = $("pStart").value || nextMonday(); S.progStart = start;
      for (const cb of document.querySelectorAll("[data-asg]")) { const m = S.members.find(x => x.athlete_id === cb.dataset.asg), was = m.program_id === p.id;
        if (cb.checked && (!was || m.program_start !== start)) { const { error } = await sb.from("team_members").update({ program_id: p.id, program_start: start }).eq("team_id", S.team.id).eq("athlete_id", m.athlete_id); if (error) throw error; m.program_id = p.id; m.program_start = start; }
        else if (!cb.checked && was) { const { error } = await sb.from("team_members").update({ program_id: null, program_start: null }).eq("team_id", S.team.id).eq("athlete_id", m.athlete_id); if (error) throw error; m.program_id = null; m.program_start = null; } }
      toast("Assignments saved"); rProgram(); }
    else if (a === "delProg") { if (!confirm("Delete " + S.prog.name + "? Lifters on it lose their Today screen.")) return; const { error } = await sb.from("programs").delete().eq("id", S.prog.id); if (error) throw error; S.members.forEach(m => { if (m.program_id === S.prog.id) m.program_id = null; }); S.prog = null; rPlans(); toast("Program deleted"); }
    else if (a === "tday") { S.tday = +b.dataset.i; todayCard(S.athHist || []); }
    else if (a === "logPlanned") { const c = S.todayCtx; const it = progData(c.p).weeks[c.pos.w].days[S.tday].items[+b.dataset.j], key = `${c.p.id}:${c.pos.w}:${S.tday}:${b.dataset.j}`;
      const t = targetKg(it, S.me, c.st);
      logSetForm({ lift: it.lift, w: t, reps: it.reps, rpe: it.rpe || 8, planRef: key + ":" + b.dataset.k, video: it.video && +b.dataset.k === it.sets - 1 }); }
    // team
    else if (a === "brandColor") { if (!/^#[0-9a-f]{6}$/i.test(b.dataset.c || "")) return; const { error } = await sb.from("teams").update({ brand_color: b.dataset.c }).eq("id", S.team.id); if (error) throw error; S.team.brand_color = b.dataset.c; rTeam(); }
    else if (a === "brandLogo") $("logoIn").click();
    else if (a === "copyCoach") { try { await navigator.clipboard.writeText(coachLink()); toast("Coach invite link copied"); } catch (er) { open(`<h2 style="margin-top:4px">Copy this link</h2><textarea readonly style="min-height:90px">${esc(coachLink())}</textarea>`); } }
    else if (a === "cancelCoachReq") { const { error } = await sb.from("team_coaches").delete().eq("coach_id", S.me.id); if (error) throw error; await boot(S.session); }
    else if (a === "okCoach") { const { error } = await sb.from("team_coaches").update({ approved: true }).eq("team_id", S.team.id).eq("coach_id", b.dataset.id); if (error) throw error; rTeam(); toast("Coach approved"); }
    else if (a === "rmCoach") { if (!confirm("Remove this coach from the team?")) return; const { error } = await sb.from("team_coaches").delete().eq("team_id", S.team.id).eq("coach_id", b.dataset.id); if (error) throw error; rTeam(); toast("Coach removed"); }
    else if (a === "leaveTeam") { if (!confirm("Leave " + S.team.name + "?")) return; const { error } = await sb.from("team_coaches").delete().eq("team_id", S.team.id).eq("coach_id", S.me.id); if (error) throw error; await boot(S.session); }
    else if (a === "delAnn") { const { error } = await sb.from("announcements").delete().eq("id", b.dataset.id); if (error) throw error; b.closest(".ann")?.remove(); }
    else if (a === "dismissAnn") { lsSet("wl-ann-seen", b.dataset.t); $("annBox")?.remove(); }
    else if (a === "joinCoach") { const code = $("jcCode").value.trim(); if (!code) return; const { data: cd, error } = await sb.rpc("join_as_coach", { code }); if (error) { $("jcErr").textContent = error.message; return; } if (!cd) { $("jcErr").textContent = "That coach code doesn't match a team."; return; } toast("Request sent. The head coach needs to approve you"); await boot(S.session); }
  } catch (er) { fail(er); b.disabled = false; }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.matches("[data-kit]")) { const k = lsGet("wl-kit", {}); k[t.dataset.kit] = t.checked; lsSet("wl-kit", k); }
  if (t.matches("[data-att]")) { const v = num(t.value), L = t.dataset.att, i = +t.dataset.i;
    if (i === 0 && $("wu-" + L)) $("wu-" + L).innerHTML = v == null ? "" : wuText(toKg(v));
    try { await saveMeet(mt => { const arr = (mt.att[L] || [null, null, null]).slice(); arr[i] = v == null ? null : toKg(v); mt.att[L] = arr; }); } catch (er) { fail(er); } }
  if (t.id === "mdName") { try { await saveMeet(mt => { mt.name = t.value.trim().slice(0, 80); }); } catch (er) { fail(er); } }
  if (t.id === "mdDate" && t.value) { S.meetDate = t.value; await meetDay(); }
  if (t.id === "logoIn" && t.files[0]) { const f = t.files[0]; if (f.size > 2 * 1048576) return toast("Logo must be under 2 MB");
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast("Use a PNG, JPG or WebP image");
    try { const path = `${S.team.id}/logo-${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
      await uploadClip(path, f, () => {}, "brand"); const { error } = await sb.from("teams").update({ logo_path: path }).eq("id", S.team.id); if (error) throw error; S.team.logo_path = path; rTeam(); toast("Logo updated"); } catch (er) { fail(er); } }
});
document.addEventListener("submit", async e => {
  if (e.target.id === "bwf") { e.preventDefault(); const v = num($("bwIn").value); if (!(v > 20 && v < 400)) return toast("Enter your bodyweight in kg");
    const { error } = await sb.from("bodyweights").upsert({ athlete_id: S.me.id, on_date: today(), kg: v }, { onConflict: "athlete_id,on_date" }); if (error) return fail(error); toast("Bodyweight logged"); render(); }
  if (e.target.id === "annF") { e.preventDefault(); const body = $("annT").value.trim(); if (!body) return;
    const { data, error } = await sb.from("announcements").insert({ team_id: S.team.id, author_id: S.me.id, body }).select("id").single(); if (error) return fail(error);
    notify("announce", data.id); toast("Posted to the team"); rTeam(); }
});

// ---------- plans (v1.95) ----------
const BUY_URL = "https://onyxlab.gumroad.com/l/rymrw";
const TIERS = [[10, 25], [25, 49], [50, 69], [100, 99]];
const buyLink = () => `${BUY_URL}?wanted=true&team=${encodeURIComponent(S.team.id)}${S.session?.user?.email ? "&email=" + encodeURIComponent(S.session.user.email) : ""}`;
async function refreshTeam() { if (!S.team) return; const { data } = await sb.from("teams").select(TEAM_COLS).eq("id", S.team.id).maybeSingle(); if (!data) return; await withCodes(data); const before = S.team.plan_limit; S.team = data; if ($("planCard")) $("planCard").innerHTML = planCardHTML(); if (data.plan_limit > before && S.waitingPay) { S.waitingPay = false; toast(`Plan unlocked: up to ${data.plan_limit} lifters`); } }
const teamFull = () => S.team && !S.team.comp && S.members.length >= (S.team.plan_limit || 3);
function planCardHTML() {
  const t = S.team; if (!t) return ""; const n = S.members.length, lim = t.plan_limit || 3;
  if (t.comp) return `<div class="card"><div class="row sp"><b>Free for life</b><span class="pill ok">Unlimited lifters</span></div><p class="small muted" style="margin:6px 0 0">${n} lifter${n === 1 ? "" : "s"} on the team. No payment needed.</p></div>`;
  const st = t.license_status, paid = t.license_key && lim > 3, pct = Math.min(100, n / lim * 100);
  return `<div class="card"><div class="row sp"><b>${paid ? esc(t.license_tier || `Up to ${lim} lifters`) : "Free plan"}</b><span class="pill ${n >= lim ? "bad" : n >= lim - 1 ? "warn" : "ok"}">${n} / ${lim} lifters</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:${pct}%"></i></div>
    ${t.extra_license_key && S.isHead ? `<p class="small bad" style="margin:8px 0 0"><b>You're paying for WhiteLight twice.</b> You have two active subscriptions. Cancel one in your Gumroad library (it shows under your purchases) so you're only charged once. Your team keeps the bigger plan either way.</p>` : ""}
    ${st === "cancelling" ? `<p class="small warn" style="margin:8px 0 0">Your membership is cancelled and ends at the end of this billing month.</p>` : ""}
    ${st === "payment_failed" ? `<p class="small warn" style="margin:8px 0 0">Your last payment failed. Update your card on Gumroad to keep your plan.</p>` : ""}
    ${st === "ended" || st === "invalid" ? `<p class="small bad" style="margin:8px 0 0">Your paid plan has ended, so the team is back to 3 lifters. Lifters already on the team stay, but nobody new can join.</p>` : ""}
    ${S.isHead ? `${!paid || n >= lim - 1 ? `<div class="tiers">${TIERS.map(([l, p]) => `<div class="tier${l === lim ? " on" : ""}"><b>${l}</b><span class="small muted">lifters</span><span class="pr">$${p}<small>/mo</small></span></div>`).join("")}</div>
      <a class="btn full" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:10px" href="${buyLink()}" target="_blank" rel="noopener" data-paylink="1">${paid ? "Change plan on Gumroad" : "Upgrade on Gumroad"}</a>
      <p class="small muted" style="margin:8px 0 0">Your team unlocks by itself a few seconds after you pay. Come back to WhiteLight and it updates.</p>` : ""}
      <details class="lic" style="margin-top:10px"><summary class="small muted">Have a licence key instead?</summary>
      <form id="licF" class="row" style="gap:8px;margin-top:8px"><input id="licK" placeholder="${paid ? "Replace licence key" : "Paste your licence key"}" autocapitalize="characters" autocomplete="off" aria-label="Licence key"><button class="btn ghost" style="min-height:50px;padding:0 14px">Activate</button></form>
      <p class="err" id="licE" aria-live="polite"></p></details>
      <p class="small dim" style="margin:4px 0 0">Free for a coach and 3 lifters. Billed monthly, cancel any time on Gumroad.</p>`
    : `<p class="small muted" style="margin:8px 0 0">Only the head coach can change the plan.</p>`}</div>`;
}
async function maybeCheckPlan(force) {
  if (!S.isHead || S.team.comp || !S.team.license_key) return; const k = "wl-plan-" + S.team.id; if (!force && lsGet(k, "") === today()) return; lsSet(k, today());
  try { const { data } = await sb.functions.invoke("license", { body: { action: "check" } }); if (data?.ok) { Object.assign(S.team, { plan_limit: data.plan_limit, license_tier: data.license_tier, license_status: data.license_status, extra_license_key: data.extra_license_key }); if ($("planCard")) $("planCard").innerHTML = planCardHTML(); } } catch (e) {}
}
document.addEventListener("click", e => { if (e.target.closest("[data-paylink]")) { S.waitingPay = true; let n = 0; clearInterval(S.payPoll); S.payPoll = setInterval(() => { if (++n > 120 || !S.waitingPay) return clearInterval(S.payPoll); if (document.visibilityState === "visible") refreshTeam(); }, 5000); } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.me?.role === "coach" && S.team) refreshTeam(); });
document.addEventListener("submit", async e => {
  if (e.target.id !== "licF") return; e.preventDefault(); const key = $("licK").value.trim(), btn = e.target.querySelector("button"); if (!key) return;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; $("licE").textContent = "";
  try { const { data, error } = await sb.functions.invoke("license", { body: { action: "activate", key } }); if (error) throw error;
    if (!data?.ok) { $("licE").textContent = data?.error || "Couldn't activate that key."; return; }
    const { data: t } = await sb.from("teams").select(TEAM_COLS).eq("id", S.team.id).single(); if (t) S.team = await withCodes(t); toast(data.message || "Plan unlocked"); rTeam();
  } catch (er) { $("licE").textContent = "Couldn't reach the server. Try again."; } finally { btn.disabled = false; btn.textContent = "Activate"; }
});

// ---------- v1.97: plate calculator, rest timer, PR card, Needs you, export ----------
const PL = { kg: [[25, "#d4242c"], [20, "#2563eb"], [15, "#f2c230"], [10, "#16a34a"], [5, "#e4e4e7"], [2.5, "#1a1a1a"], [1.25, "#c9c9cf"], [0.5, "#c9c9cf"]],
  lb: [[45, "#2563eb"], [35, "#f2c230"], [25, "#16a34a"], [10, "#e4e4e7"], [5, "#1a1a1a"], [2.5, "#c9c9cf"]] };
const barCfg = () => { const c = lsGet("wl-bar", null) || {}; const sys = c.sys === "lb" || c.sys === "kg" ? c.sys : unit(); return { sys, bar: c.bar ?? (sys === "lb" ? 45 : 20), col: c.col ?? (sys === "kg") }; };
const setBarCfg = c => lsSet("wl-bar", c);
// Plates for each side, for a total given in kg. Works in the plate system's own unit.
function loadBar(totalKg, cfg = barCfg()) {
  if (totalKg == null || !(totalKg > 0)) return null;
  const sys = cfg.sys, target = sys === "lb" ? Math.round(totalKg * LB * 2) / 2 : totalKg, col = sys === "kg" && cfg.col ? 2.5 : 0;
  let side = (target - cfg.bar - col * 2) / 2; const want = side; if (side < 0) return { sys, target, bar: cfg.bar, col, plates: [], made: cfg.bar + col * 2, under: true };
  const plates = []; for (const [w, c] of PL[sys]) while (side >= w - 1e-6) { plates.push({ w, c }); side -= w; }
  const made = cfg.bar + col * 2 + plates.reduce((a, p) => a + p.w, 0) * 2;
  return { sys, target, bar: cfg.bar, col, plates, made: Math.round(made * 100) / 100, off: Math.round((target - made) * 100) / 100, want };
}
const plH = (w, sys) => { const big = sys === "lb" ? 45 : 25, r = w / big; return r >= 0.55 ? 1 : r >= 0.38 ? 0.84 : r >= 0.2 ? 0.66 : r >= 0.1 ? 0.48 : 0.36; };
const plW = (w, sys) => { const r = w / (sys === "lb" ? 45 : 25); return r >= 0.38 ? 1 : r >= 0.1 ? 0.62 : 0.42; };
const fmtP = w => String(+w);
const groupP = ps => { const g = []; for (const p of ps) { const l = g.at(-1); if (l && l.w === p.w) l.n++; else g.push({ ...p, n: 1 }); } return g; };
// One sleeve of the bar, inside plate next to the collar stop. mirror draws the left side.
function sleeveSVG(r, x0, H, pw, dir, lab) {
  let s = "", x = x0; const cy = H / 2, gap = 2;
  const put = (w, h, fill, extra = "") => { const xx = dir > 0 ? x : x - w; s += `<rect x="${xx.toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, w / 3).toFixed(1)}" fill="${fill}" ${extra}/>`; const mid = xx + w / 2; x += dir * (w + gap); return mid; };
  put(pw * 0.5, H * 0.26, "#a1a1aa");
  for (const p of r.plates) { const w = pw * plW(p.w, r.sys), h = H * 0.9 * plH(p.w, r.sys), dark = p.c === "#1a1a1a";
    const mid = put(w, h, p.c, dark ? 'stroke="#4a4a52"' : "");
    if (lab && w >= pw * 0.6) s += `<text x="${mid.toFixed(1)}" y="${(cy + 4.5).toFixed(1)}" text-anchor="middle" font-size="${Math.round(pw * 0.48)}" font-weight="800" fill="${["#f2c230", "#e4e4e7", "#c9c9cf"].includes(p.c) ? "#0b0b0c" : "#fff"}">${fmtP(p.w)}</text>`; }
  if (r.col) { put(pw * 0.6, H * 0.34, "#d1d1d6"); }
  return s;
}
function barSVG(r, { w = 340, h = 150, both = false, lab = true } = {}) {
  const pw = both ? w / 24 : Math.min(28, w / 12), cy = h / 2;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block" aria-hidden="true"><rect x="0" y="${cy - 5}" width="${w}" height="10" rx="3" fill="#8a8a93"/><rect x="0" y="${cy - 5}" width="${w}" height="3" fill="#b5b5bd"/>`;
  if (both) { s += `<rect x="${w * 0.4}" y="${cy - 9}" width="${w * 0.2}" height="18" rx="4" fill="#6b6b73"/>`; s += sleeveSVG(r, w * 0.36, h, pw, -1, lab) + sleeveSVG(r, w * 0.64, h, pw, 1, lab); }
  else s += sleeveSVG(r, w * 0.12, h, pw, 1, lab);
  return s + "</svg>";
}
const perSideText = r => r.plates.length ? r.plates.map(p => fmtP(p.w)).join(" · ") : "Just the bar";
function plateBodyHTML(r) {
  if (!r) return `<p class="small muted">Type a weight to see how to load it.</p>`;
  const u = r.sys;
  return `<div class="pbar">${barSVG(r)}</div>
    ${r.under ? `<p class="small warn" style="margin:8px 0 0">That's less than the bar${r.col ? " and collars" : ""} (${fmtP(r.made)} ${u}).</p>` : r.off ? `<p class="small warn" style="margin:8px 0 0">Can't make ${fmtP(r.target)} ${u} exactly. Closest is ${fmtP(r.made)} ${u}.</p>` : ""}
    <div class="phd">Each side, inside to out</div>
    <div class="pchips">${r.plates.length ? groupP(r.plates).map(p => `<span class="pchip"><i style="background:${p.c}${p.c === "#1a1a1a" ? ";border:1px solid #555" : ""}"></i>${fmtP(p.w)} × ${p.n}</span>`).join("") : `<span class="small muted">No plates. Just the bar.</span>`}${r.col ? `<span class="pchip"><i style="background:#d1d1d6"></i>Collar 2.5</span>` : ""}</div>
    <div class="phd">Setup</div>
    <div class="pchips">${(u === "kg" ? [20, 15] : [45, 35]).map(v => `<button type="button" class="pseg" data-act="pcBar" data-v="${v}" aria-pressed="${r.bar === v}">Bar ${v} ${u}</button>`).join("")}
      ${u === "kg" ? `<button type="button" class="pseg" data-act="pcCol" aria-pressed="${!!r.col}">${r.col ? "Collars 2.5 kg" : "No collars"}</button>` : ""}
      <button type="button" class="pseg" data-act="pcSys" data-v="kg" aria-pressed="${u === "kg"}">kg plates</button><button type="button" class="pseg" data-act="pcSys" data-v="lb" aria-pressed="${u === "lb"}">lb plates</button></div>
    <div class="row sp small" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><span class="muted">Bar ${fmtP(r.bar)}${r.col ? " + collars " + fmtP(r.col * 2) : ""} + plates ${fmtP(Math.max(0, r.made - r.bar - r.col * 2))}</span><b>= ${fmtP(r.made)} ${u}</b></div>`;
}
const miniPlateHTML = r => !r ? "" : `<button type="button" class="pmini" data-act="pcToggle"><span class="pmb">${barSVG(r, { w: 150, h: 40, lab: false })}</span><span style="flex:1;min-width:0;text-align:left"><b>${perSideText(r)}</b><br><span class="small muted">each side${r.off ? " · closest " + fmtP(r.made) + " " + r.sys : ""}</span></span><span class="dim">${S.pcOpen ? "⌃" : "›"}</span></button>`;
function updateLogPlates() {
  const el = $("lPlate"); if (!el) return; const v = num($("lW")?.value), r = v == null ? null : loadBar(toKg(v));
  el.innerHTML = miniPlateHTML(r) + (S.pcOpen && r ? `<div class="pfull">${plateBodyHTML(r)}</div>` : "");
}
function plateSheet(w) {
  S.pcKg = w ?? S.pcKg ?? null;
  open(`<h2 style="margin-top:4px">Load the bar</h2><label for="pcW">Weight (${unit()})</label><input id="pcW" inputmode="decimal" placeholder="${unit() === "lb" ? "465" : "210"}" value="${S.pcKg != null ? fromKg(S.pcKg) : ""}"><div class="small dim" id="pcConv" style="margin-top:4px;min-height:18px"></div><div id="pcBody" style="margin-top:8px"></div><button class="btn full" style="margin-top:14px" data-act="closeSheet">Done</button>`);
  const upd = () => { const v = num($("pcW").value); S.pcKg = v == null ? null : toKg(v); $("pcConv").textContent = v == null ? "" : unit() === "lb" ? "= " + kg(S.pcKg) : "= " + lb(v); $("pcBody").innerHTML = plateBodyHTML(loadBar(S.pcKg)); };
  $("pcW").oninput = upd; upd();
}
const redrawPlates = () => { if ($("pcBody")) { $("pcBody").innerHTML = plateBodyHTML(loadBar(S.pcKg)); } updateLogPlates(); };

// Rest timer: starts after a set is logged
function startRest(secs) {
  secs = secs || lsGet("wl-rest", 180); stopRest(); const end = Date.now() + secs * 1000; S.rest = { end, secs };
  let el = $("rest"); if (!el) { el = document.createElement("div"); el.id = "rest"; el.className = "rest"; el.setAttribute("role", "timer"); document.body.appendChild(el); }
  const tick = () => { const left = Math.max(0, Math.round((S.rest.end - Date.now()) / 1000));
    el.innerHTML = `<span class="rl">Rest</span><b class="rt${left === 0 ? " go" : ""}">${left ? fmtT(left) : "Go"}</b><span class="row" style="gap:6px"><button data-act="restAdj" data-d="-30" aria-label="30 seconds less">−30</button><button data-act="restAdj" data-d="30" aria-label="30 seconds more">+30</button><button data-act="restStop" aria-label="Stop timer">✕</button></span>`;
    if (!left && !S.rest.done) { S.rest.done = true; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} toast("Rest's up. Time for the next set"); setTimeout(() => { if (S.rest?.done) stopRest(); }, 20000); } };
  tick(); S.rest.iv = setInterval(tick, 500);
}
function stopRest() { if (S.rest) clearInterval(S.rest.iv); S.rest = null; $("rest")?.remove(); }

// PR card for Instagram stories, drawn on a 1080x1920 canvas
async function prCard(s) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d");
  try { await document.fonts?.ready; } catch (e) {}
  const F = (wt, px) => `${wt} ${px}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
  const bg = g.createRadialGradient(540, 340, 40, 540, 340, 1300); bg.addColorStop(0, "#2a2a33"); bg.addColorStop(0.45, "#121216"); bg.addColorStop(1, "#08080a"); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
  for (const x of [404, 540, 676]) { const gl = g.createRadialGradient(x, 156, 20, x, 156, 140); gl.addColorStop(0, "rgba(255,255,255,.5)"); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.beginPath(); g.arc(x, 156, 140, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, 156, 46, 0, 7); g.fill(); }
  const ctr = (t, y, font, col = "#fafafa", ls = 0) => { g.font = font; g.fillStyle = col; g.textAlign = "center"; try { g.letterSpacing = ls + "px"; } catch (e) {} g.fillText(t, 540, y); try { g.letterSpacing = "0px"; } catch (e) {} };
  const L = mainLift(s.lift), title = s.is_pr ? `NEW ${(L || s.lift).toUpperCase()} PR` : `${(L || s.lift).toUpperCase()} · GOOD LIFT`;
  ctr("THREE WHITE LIGHTS", 310, F(700, 32), "#a1a1aa", 10);
  let ts = 108; g.font = F(800, ts); while (g.measureText(title).width > 960 && ts > 60) { ts -= 4; g.font = F(800, ts); } ctr(title, 432, F(800, ts));
  const u = unit(), big = u === "lb" ? r1(s.weight_kg * LB) : r1(+s.weight_kg), unitTxt = u;
  g.font = F(800, 300); const bw = g.measureText(big).width; g.font = F(800, 96); const uw = g.measureText(unitTxt).width; const x0 = 540 - (bw + 14 + uw) / 2;
  g.textAlign = "left"; g.fillStyle = "#fafafa"; g.font = F(800, 300); g.fillText(big, x0, 760); g.fillStyle = "#a1a1aa"; g.font = F(800, 96); g.fillText(unitTxt, x0 + bw + 14, 760);
  ctr(u === "lb" ? kg(s.weight_kg) : lb(s.weight_kg), 850, F(600, 48), "#a1a1aa");
  // loaded bar
  const r = loadBar(+s.weight_kg);
  g.fillStyle = "rgba(255,255,255,.04)"; g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2; const rr = (x, y, w, h, k) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, k) : g.rect(x, y, w, h); };
  rr(52, 920, 976, 400, 48); g.fill(); g.stroke();
  if (r) { const img = new Image(); const svg = barSVG(r, { w: 976, h: 400, both: true }).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif" `).replace('width="100%" style="display:block"', 'width="976" height="400"');
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }); try { g.drawImage(img, 52, 920, 976, 400); } catch (e) {}
    ctr(`Each side: ${perSideText(r)}${r.col ? " + collar" : ""}`, 1384, F(700, 34), "#d4d4d8"); }
  // pills
  const e = e1rm(+s.weight_kg, +s.reps, s.rpe), pills = [`${s.reps} rep${s.reps > 1 ? "s" : ""}`, s.rpe != null ? `RPE ${+s.rpe}` : null, e && s.reps > 1 ? `e1RM ${u === "lb" ? r1(e * LB) + " lb" : r1(e) + " kg"}` : null].filter(Boolean);
  g.font = F(600, 32); const pw = pills.map(p => g.measureText(p).width + 64), tot = pw.reduce((a, b) => a + b, 0) + (pills.length - 1) * 20; let px = 540 - tot / 2;
  pills.forEach((p, i) => { g.fillStyle = "rgba(255,255,255,.04)"; g.strokeStyle = "rgba(255,255,255,.16)"; rr(px, 1448, pw[i], 76, 38); g.fill(); g.stroke(); g.fillStyle = "#fafafa"; g.textAlign = "center"; g.fillText(p, px + pw[i] / 2, 1497); px += pw[i] + 20; });
  const team = S.membership?.teams?.name || S.team?.name || "";
  ctr(s.profiles?.full_name || S.me.full_name || "", 1630, F(800, 60));
  ctr([team, fmtD(s.performed_on) + " " + String(s.performed_on).slice(0, 4)].filter(Boolean).join(" · "), 1690, F(400, 34), "#a1a1aa");
  // footer logo
  g.strokeStyle = "#3a3a42"; g.fillStyle = "#0b0b0c"; g.lineWidth = 2; const lw = 108, lx = 540 - (lw + 18 + 210) / 2; rr(lx, 1770, lw, 40, 20); g.fill(); g.stroke(); g.fillStyle = "#fff"; for (const k of [0, 1, 2]) { g.beginPath(); g.arc(lx + 26 + k * 28, 1790, 10, 0, 7); g.fill(); }
  g.textAlign = "left"; g.font = F(800, 44); g.fillStyle = "#fafafa"; g.fillText("WhiteLight", lx + lw + 18, 1806);
  ctr("Logged and reviewed on WhiteLight", 1866, F(500, 28), "#71717a");
  return new Promise(res => c.toBlob(res, "image/png"));
}
async function sharePR(id) {
  const s = await loadSet(id); const blob = await prCard(s); if (!blob) throw new Error("Couldn't make the card");
  const name = `WhiteLight-${(mainLift(s.lift) || "lift").toLowerCase()}-${s.performed_on}.png`, file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const url = URL.createObjectURL(blob);
  open(`<h2 style="margin-top:4px">Your card</h2><img src="${url}" alt="PR card" style="width:100%;border-radius:16px;border:1px solid var(--line)"><a class="btn full" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:12px" href="${url}" download="${name}">Save image</a><p class="small dim" style="text-align:center">On iPhone, press and hold the picture and choose Save to Photos.</p>`);
}

// Needs you: what the coach should look at first
async function needsYou(sets) {
  const box = $("needs"); if (!box || !S.members.length) return; const ids = S.members.map(m => m.athlete_id), items = [];
  const waiting = sets.filter(s => !s.verdict).sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const s of waiting.slice(0, 3)) { const h = (Date.now() - new Date(s.created_at)) / 36e5; if (h >= 12) items.push({ k: "wait", t: `${esc(s.profiles?.full_name || "Lifter")}'s ${esc(s.lift)} ${kg(s.weight_kg)} × ${s.reps}`, d: `Waiting ${h >= 48 ? Math.round(h / 24) + " days" : Math.round(h) + " hours"}`, open: s.id, sev: h >= 48 ? "bad" : "warn" }); }
  try {
    const [{ data: rec }, { data: bws }] = await Promise.all([
      sb.from("sets").select("athlete_id, performed_on").in("athlete_id", ids).gte("performed_on", daysAgo(60)).order("performed_on", { ascending: false }).limit(2000),
      sb.from("bodyweights").select("athlete_id, on_date, kg").in("athlete_id", ids).gte("on_date", daysAgo(30)).order("on_date", { ascending: false }).limit(1000)]);
    const last = {}; for (const r of rec || []) if (!last[r.athlete_id] || r.performed_on > last[r.athlete_id]) last[r.athlete_id] = r.performed_on;
    const lbw = {}; for (const r of bws || []) if (!lbw[r.athlete_id] || r.on_date > lbw[r.athlete_id].on_date) lbw[r.athlete_id] = r;
    for (const m of S.members) { const n = m.profiles?.full_name || "Lifter", l = last[m.athlete_id], gap = l ? -daysTo(l) : null;
      if (gap == null || gap >= 7) items.push({ k: "quiet", t: esc(n), d: gap == null ? "No sets logged in 60 days" : `No sets for ${gap} days`, id: m.athlete_id, sev: gap == null || gap >= 14 ? "bad" : "warn" });
      const lim = classLimit(m.profiles?.weight_class), b = lbw[m.athlete_id];
      if (lim && b && +b.kg > lim) { const md = m.meet_date ? daysTo(m.meet_date) : null; items.push({ k: "bw", t: esc(n), d: `${r1(+b.kg)} kg, ${r1(+b.kg - lim)} over ${esc(m.profiles.weight_class)}${md != null && md >= 0 ? ` · meet in ${md} days` : ""}`, id: m.athlete_id, sev: md != null && md >= 0 && md <= 21 ? "bad" : "warn" }); }
      const [ps, pc] = payStatus(m); if (pc === "bad") items.push({ k: "fee", t: esc(n), d: ps === "Not paid" ? "Fee not paid" : "Fee " + ps.toLowerCase(), id: m.athlete_id, sev: "warn" }); }
  } catch (e) { console.error(e); }
  if (!$("needs")) return;
  if (!items.length) { box.innerHTML = ""; return; }
  const IC = { wait: "⏱", quiet: "💤", bw: "⚖️", fee: "💸" }, order = { bad: 0, warn: 1 };
  items.sort((a, b) => order[a.sev] - order[b.sev]);
  const show = S.needsAll ? items : items.slice(0, 4);
  box.innerHTML = `<div class="card needs"><div class="row sp"><b>Needs you</b><span class="pill ${items.some(i => i.sev === "bad") ? "bad" : "warn"}">${items.length}</span></div>
    ${show.map(i => `<button class="nrow" ${i.open ? `data-open="${i.open}"` : `data-act="needGo" data-id="${i.id}"`}><span class="nic" aria-hidden="true">${IC[i.k]}</span><span style="flex:1;min-width:0;text-align:left"><b>${i.t}</b><br><span class="small ${i.sev === "bad" ? "bad" : "muted"}">${i.d}</span></span><span class="dim">›</span></button>`).join("")}
    ${items.length > 4 ? `<button class="link small" data-act="needsAll">${S.needsAll ? "Show less" : "Show all " + items.length}</button>` : ""}</div>`;
}

// Export sets to CSV
const csvCell = v => { const s = v == null ? "" : String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; };
async function exportCSV() {
  const coach = S.me.role === "coach"; let q = sb.from("sets").select("athlete_id, lift, weight_kg, reps, set_count, rpe, performed_on, verdict, is_pr, notes, profiles!sets_athlete_id_fkey(full_name)").order("performed_on", { ascending: false }).limit(10000);
  q = coach ? q.in("athlete_id", S.members.map(m => m.athlete_id)) : q.eq("athlete_id", S.me.id);
  const { data, error } = await q; if (error) throw error; if (!data?.length) return toast("No sets to export yet");
  const head = ["Date", ...(coach ? ["Lifter"] : []), "Lift", "Weight (kg)", "Weight (lb)", "Reps", "Sets", "RPE", "e1RM (kg)", "Call", "PR", "Notes"];
  const rows = data.map(s => { const e = e1rm(+s.weight_kg, +s.reps, s.rpe); return [String(s.performed_on).slice(0, 10), ...(coach ? [s.profiles?.full_name || ""] : []), s.lift, r1(+s.weight_kg), r1(+s.weight_kg * LB), s.reps, s.set_count ?? 1, s.rpe ?? "", e ? r1(e) : "", s.verdict === "good" ? "Good lift" : s.verdict === "no" ? "No lift" : "Pending", s.is_pr ? "Yes" : "", s.notes || ""]; });
  const csv = "\ufeff" + [head, ...rows].map(r => r.map(csvCell).join(",")).join("\r\n");
  const name = `WhiteLight-${coach ? (S.team?.name || "team").replace(/[^\w]+/g, "-") : "my-sets"}-${today()}.csv`, blob = new Blob([csv], { type: "text/csv" }), file = new File([blob], name, { type: "text/csv" });
  if (/iphone|ipad|android/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast(`Exported ${data.length} sets`);
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  try {
    if (a === "pcToggle") { S.pcOpen = !S.pcOpen; updateLogPlates(); }
    else if (a === "pcBar" || a === "pcCol" || a === "pcSys") { const c = barCfg();
      if (a === "pcBar") c.bar = +b.dataset.v; else if (a === "pcCol") c.col = !c.col; else if (c.sys !== b.dataset.v) { c.sys = b.dataset.v; c.bar = c.sys === "lb" ? 45 : 20; c.col = c.sys === "kg"; }
      setBarCfg(c); redrawPlates(); }
    else if (a === "plates") plateSheet();
    else if (a === "restAdj") { if (S.rest) { S.rest.end += +b.dataset.d * 1000; if (S.rest.end < Date.now()) S.rest.end = Date.now(); S.rest.done = false; } }
    else if (a === "restStop") stopRest();
    else if (a === "restLen") { const v = +b.dataset.v; lsSet("wl-rest", v); b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); toast(v ? "Rest timer set to " + fmtT(v) : "Rest timer off"); }
    else if (a === "sharePR") { b.disabled = true; const t = b.innerHTML; b.innerHTML = '<span class="spin"></span> Making card…'; try { await sharePR(b.dataset.id); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } } }
    else if (a === "needGo") { S.coachTab = "athletes"; S.athleteId = b.dataset.id; rCoach(); window.scrollTo(0, 0); }
    else if (a === "needsAll") { S.needsAll = !S.needsAll; needsYou(S.revSets || []); }
    else if (a === "exportCSV") { b.disabled = true; try { await exportCSV(); } finally { b.disabled = false; } }
  } catch (er) { fail(er); b.disabled = false; }
});
document.addEventListener("input", e => { if (e.target.id === "lW") updateLogPlates(); });

// ---------- EVENTS ----------
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b) { const c = e.target.closest("[data-open]"); if (c && !e.target.closest("button,a,input,textarea,video")) openSet(c.dataset.open); return; } const a = b.dataset.act;
  try {
    if (a === "authmode") rAuth(b.dataset.m);
    else if (a === "role") { S.signupRole = b.dataset.r; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
      const ml = S.signupRole === "coach" ? 8 : 12, pw = $("aPass"), h = $("pwHint"); if (pw) pw.minLength = ml; if (h) h.textContent = `At least ${ml} characters.`; }
    else if (a === "forgot") { const email = $("aEmail").value.trim(); if (!email) { $("aErr").textContent = "Type your email above first."; return; }
      const captchaToken = await captcha(); if (TURNSTILE_SITE && !captchaToken) { $("aErr").textContent = "Please complete the check above first."; return; }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname, ...(captchaToken ? { captchaToken } : {}) }); captchaReset(); if (error) throw error; $("aErr").textContent = ""; toast("Check your email for a reset link"); }
    else if (a === "setup2fa") render2FAEnroll();
    else if (a === "reload") boot(S.session);
    else if (a === "menu") open(`<h2 style="margin-top:4px">${esc(S.me.full_name)}</h2><p class="muted" style="margin-top:-4px">${esc(S.session.user.email)} · ${S.me.role === "coach" ? "Coach" : "Lifter"}</p>
      <label>Units for entering weights</label><div class="seg"><button data-act="setunit" data-u="kg" aria-pressed="${unit() === "kg"}">Kilograms (kg)</button><button data-act="setunit" data-u="lb" aria-pressed="${unit() === "lb"}">Pounds (lb)</button></div>
      <p class="small dim" style="margin:-6px 0 14px">Weights always show in both, kg first.</p>
      ${S.me.role === "athlete" ? `<label>Rest timer after logging a set</label><div class="seg">${[[0, "Off"], [120, "2:00"], [180, "3:00"], [300, "5:00"]].map(([v, l]) => `<button data-act="restLen" data-v="${v}" aria-pressed="${lsGet("wl-rest", 180) === v}">${l}</button>`).join("")}</div>` : ""}
      <div class="grid2" style="margin-bottom:14px"><button class="btn ghost" data-act="plates">🏋️ Plate calculator</button><button class="btn ghost" data-act="exportCSV">⬇︎ Export sets (CSV)</button></div>
      <div class="list">${S.me.role === "coach" ? `<div class="small muted" style="text-align:center">🔐 Two-factor sign-in is on for your coach account</div>` : ""}${pushState() === "granted" ? `<div class="small muted" style="text-align:center">🔔 Notifications are on for this phone</div>` : `<button class="btn full" data-act="enablePush">🔔 Turn on notifications</button>`}<button class="btn ghost full" data-act="editprofile">Edit my details</button><button class="btn ghost full" data-act="refresh">Refresh</button>
      <button class="btn ghost full" data-act="signout">Sign out</button><button class="btn danger full" data-act="deleteAcct">Delete my account</button></div><p class="small dim" style="text-align:center;margin:14px 0 0">WhiteLight v${APP_VERSION}</p>`);
    else if (a === "editprofile") profileForm();
    else if (a === "setunit") { const u = b.dataset.u; const { error } = await sb.from("profiles").update({ unit: u }).eq("id", S.me.id); if (error) throw error;
      S.me.unit = u; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); toast("You'll enter weights in " + (u === "kg" ? "kilograms" : "pounds")); render(); }
    else if (a === "refresh") { close(); await boot(S.session); toast("Up to date"); }
    else if (a === "signout") { close(); await dropPush(); await sb.auth.signOut(); }
    else if (a === "enablePush") { close(); await enablePush(); }
    else if (a === "plift") { S.plift = b.dataset.l; if (S.hist && $("prog")) $("prog").innerHTML = progressHTML(S.hist.sets, S.hist.who); }
    else if (a === "hideNbar") { try { localStorage.setItem("wl-nbar-hide", "1"); } catch (er) {} updateNotifBar(); }
    else if (a === "deleteAcct") open(`<h2 style="margin-top:4px">Delete your account?</h2><p class="muted">This permanently deletes your account, your sets, videos, comments, voice notes and drawings${S.me.role === "coach" ? ", and your team" : ""}. It can't be undone.</p><label for="delC">Type DELETE to confirm</label><input id="delC" autocapitalize="characters"><p class="err" id="delErr" aria-live="polite"></p><div class="grid2"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" data-act="confirmDeleteAcct">Delete forever</button></div>`);
    else if (a === "confirmDeleteAcct") { if ($("delC").value.trim().toUpperCase() !== "DELETE") { $("delErr").textContent = "Type DELETE to confirm."; return; }
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      await deleteSetMedia(); await emptyFolder("media", S.me.id); await emptyFolder("clips", S.me.id);
      if (S.isHead && S.team) await emptyFolder("brand", S.team.id);
      const { error } = await sb.rpc("delete_my_account"); if (error) throw error;
      close(); await sb.auth.signOut(); toast("Your account has been deleted"); }
    else if (a === "closeSheet") close();
    else if (a === "ctab") { S.coachTab = b.dataset.t; S.athleteId = null; S.prog = null; S.revLifter = null; rCoach(); }
    else if (a === "toggleReviewed") { S.showReviewed = !S.showReviewed; rReview(); }
    else if (a === "athlete") { S.athleteId = b.dataset.id; rAthleteDetail(); window.scrollTo(0, 0); }
    else if (a === "backAthletes") { S.athleteId = null; rAthletes(); }
    else if (a === "paidMonth") { const cur = $("mPaid").value && parseD($("mPaid").value) > new Date() ? parseD($("mPaid").value) : new Date(); cur.setMonth(cur.getMonth() + 1); $("mPaid").value = ymd(cur); toast("Tap Save to keep it"); }
    else if (a === "removeAthlete") { const m = S.members.find(x => x.athlete_id === S.athleteId);
      open(`<h2 style="margin-top:4px">Remove ${esc(m?.profiles?.full_name || "this lifter")}?</h2><p class="muted">They leave your team and you stop seeing their sets. Their account and videos stay theirs.</p><div class="grid2"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" data-act="confirmRemove">Remove</button></div>`); }
    else if (a === "confirmRemove") { const { error } = await sb.from("team_members").delete().eq("team_id", S.team.id).eq("athlete_id", S.athleteId); if (error) throw error;
      close(); S.members = S.members.filter(x => x.athlete_id !== S.athleteId); S.athleteId = null; rAthletes(); toast("Removed"); }
    else if (a === "copyInvite") { try { await navigator.clipboard.writeText(inviteLink()); toast("Invite link copied"); } catch (er) { open(`<h2 style="margin-top:4px">Copy this link</h2><textarea readonly style="min-height:90px">${esc(inviteLink())}</textarea><button class="btn full" style="margin-top:10px" data-act="closeSheet">Done</button>`); } }
    else if (a === "renameTeam") { open(`<h2 style="margin-top:4px">Rename team</h2><form id="rf"><input id="rN" value="${esc(S.team.name)}" aria-label="Team name"><button class="btn full" style="margin-top:12px">Save</button></form>`);
      $("rf").onsubmit = async ev => { ev.preventDefault(); const name = $("rN").value.trim(); if (!name) return; const { error } = await sb.from("teams").update({ name }).eq("id", S.team.id); if (error) return fail(error); S.team.name = name; close(); rTeam(); }; }
    else if (a === "play") { b.disabled = true; b.innerHTML = '<span class="spin"></span> Loading video…';
      const { data, error } = await sb.storage.from("clips").createSignedUrl(b.dataset.path, 3600); if (error) throw error;
      $("v-" + b.dataset.id).innerHTML = `<video src="${esc(data.signedUrl)}" controls playsinline autoplay preload="metadata"></video>`; }
    else if (a === "verdict") { const v = b.dataset.v || null; b.disabled = true;
      const { data: pr, error } = await sb.rpc("review_set", { sid: b.dataset.id, v }); if (error) throw error;
      if (v) notify("verdict", b.dataset.id);
      const card = b.closest("[data-set]"), lift = card.dataset.lift || "", w = card.querySelector(".num")?.textContent.split(" × ")[0] || "";
      toast(pr ? `White lights! New ${lift.toLowerCase()} PR: ${w}` : v === "good" ? "White lights. Good lift" : v === "no" ? "Red lights. No lift" : "Call cleared");
      if (pr) { await loadMembers(); }
      if (b.closest("#panel")) { if (v && nextInQueue(b.dataset.id)) return; S.dirty = true; return openSet(b.dataset.id); }
      if (v && !S.showReviewed && S.coachTab === "review" && !S.athleteId) {
        card.dataset.v = v; const row = b.closest(".row.sp"); row.innerHTML = v === "good" ? `<span class="pill ok pop">${lights("good")} Good lift</span>` : `<span class="pill bad pop">${lights("no")} No lift</span>`;
        S.pending = Math.max(0, (S.pending || 1) - 1); const bd = document.querySelector('[data-t="review"] .badge'); if (bd) { if (S.pending) bd.textContent = S.pending; else bd.remove(); }
        setTimeout(() => { card.style.transition = "opacity .3s"; card.style.opacity = "0"; setTimeout(() => card.remove(), 300); }, 1100);
      } else render(); }
    else if (a === "delset") { const id = b.dataset.id; open(`<h2 style="margin-top:4px">Delete this set?</h2><p class="muted">The set, its video and all feedback on it are removed for good.</p><div class="grid2"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" data-act="confirmDel" data-id="${id}">Delete</button></div>`); }
    else if (a === "confirmDel") { const id = b.dataset.id; const { data: s } = await sb.from("sets").select("video_path").eq("id", id).single();
      if (s?.video_path) await sb.storage.from("clips").remove([s.video_path]);
      await deleteSetMedia(id);
      const { error } = await sb.from("sets").delete().eq("id", id); if (error) throw error; close(); render(); toast("Set deleted"); }
  } catch (er) { fail(er); b.disabled = false; }
});
document.addEventListener("submit", async e => {
  const f = e.target.closest("[data-cform]"); if (!f) return; e.preventDefault();
  const input = f.querySelector("textarea,input"), body = input.value.trim(); if (!body) return;
  const btn = f.querySelector("button"); btn.disabled = true;
  const { data: cm, error } = await sb.from("comments").insert({ set_id: f.dataset.cform, author_id: S.me.id, body, video_t: S.pinT ?? null }).select("id").single();
  btn.disabled = false; if (error) return fail(error);
  notify("comment", cm.id);
  input.value = ""; input.style.height = ""; S.pinT = null; pinChip(); S.dirty = true; S.threadN = -1; await refreshThread();
  const t = $("thread"); if (t) t.lastElementChild?.scrollIntoView({ block: "nearest" });
});
document.addEventListener("keydown", e => { const c = e.target.closest?.("[data-open]"); if (c && e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openSet(c.dataset.open); } });
document.addEventListener("input", e => { if (e.target.matches(".cform textarea")) { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px"; } });
$("fab").onclick = logSetForm;
document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible" || !S.me) return; if ($("sheet").hidden) render(); else if (S.openSet) refreshThread(); });

sb.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") { open(`<h2 style="margin-top:4px">Set a new password</h2><form id="npf"><input id="npw" type="password" minlength="8" autocomplete="new-password" aria-label="New password" placeholder="New password (at least 8 characters)"><p class="err" id="npErr" aria-live="polite"></p><button class="btn full">Save password</button></form>`);
    $("npf").onsubmit = async ev => { ev.preventDefault(); if ($("npw").value.length < 8) { $("npErr").textContent = "Use at least 8 characters."; return; } const { error } = await sb.auth.updateUser({ password: $("npw").value }); if (error) { $("npErr").textContent = error.message; return; } close(); toast("Password updated"); }; return; }
  if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "INITIAL_SESSION") setTimeout(() => boot(session), 0);
});
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
