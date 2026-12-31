if (window.top !== window.self) { document.documentElement.style.display = "none"; try { window.top.location = window.self.location; } catch (e) {} }
// WhiteLight — coach & athlete app (Onyx Labs)
// Supabase project config. The publishable key is safe to ship in an app; the database rules protect the data.
const SUPABASE_URL = "https://wwehoyzeshhqvxjzuein.supabase.co";
const APP_VERSION = "1.99.8";
const TURNSTILE_SITE = "0x4AAAAAAHKeiKKEXF3HFjZw"; // Cloudflare Turnstile site key (public). It must be here before CAPTCHA is turned on in Supabase, or nobody can sign in.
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
// v1.98.1: invite and coach codes, licence key and subscription id only come from the server, and only to coaches of the team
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
function close() { leaveBox(); try { killVoice(); } catch (e) {} S.voice = null; S.draw = null; S.queue = null; S.viewer = null; $("sheet").hidden = true; $("panel").innerHTML = ""; clearInterval(S.poll); if (S.openSet) { S.openSet = null; S.dirty && render(); S.dirty = false; }
  if (S.mt && S.me?.role === "coach") { const m = S.mt.m; S.mt = null; if ($("cPlan")) coachMeetExtras(m).catch(() => {}); } }
$("sheet").addEventListener("click", e => { if (e.target.id === "sheet") close(); });
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; if (!$("ask").hidden) $("ask").hidden = true; else if (!$("sheet").hidden) close(); });
$("ask").addEventListener("click", e => { if (e.target.id === "ask") $("ask").hidden = true; });
const lights = st => `<span class="lights ${st === true || st === "good" ? "on" : st === "no" ? "red" : ""}" aria-hidden="true"><i></i><i></i><i></i></span>`;
function fail(e) { console.error(e); toast(e?.message || "Something went wrong. Check your connection."); }

// remember an invite code from ?join=CODE until the athlete is signed in
try { const q = new URLSearchParams(location.search), j = q.get("join"), c = q.get("coach"); if (j) localStorage.setItem("wl-join", j.toUpperCase()); if (c) localStorage.setItem("wl-coachjoin", c.toUpperCase()); if (j || c) history.replaceState(null, "", location.pathname); } catch (e) {}
const pendingJoin = () => { try { return localStorage.getItem("wl-join") || ""; } catch (e) { return ""; } };
const clearJoin = () => { try { localStorage.removeItem("wl-join"); } catch (e) {} };

// ---------- AUTH ----------
// a password box with a button to show what was typed (hidden again every time the screen opens)
const pwField = (id, attrs) => `<div class="pw"><input id="${id}" name="password" type="password" ${attrs}><button type="button" data-act="eye" data-for="${id}" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="sl" d="M4 4l16 16"/></svg></button></div>`;
const cleanCode = c => String(c || "").replace(/[\s-]+/g, "").toUpperCase();
const codeHTML = c => `<div class="code">${(String(c || "").match(/.{1,4}/g) || []).map(x => `<span>${esc(x)}</span>`).join("")}</div>`;
// Bot protection: Cloudflare Turnstile, only when a site key is set. Supabase does the real checking, so if Cloudflare
// can't load here we still send the request and let Supabase decide.
let cfLoad = null, cfMount = 0;
const loadCaptcha = () => cfLoad = cfLoad || new Promise((ok, no) => {
  if (window.turnstile) return ok();
  const sc = document.createElement("script"); sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true;
  sc.onload = () => window.turnstile ? ok() : no(); sc.onerror = () => { sc.remove(); no(); }; document.head.appendChild(sc);
}).catch(e => { cfLoad = null; throw e; }); // forget a failed load, so the next try starts fresh
// The login screen can be drawn twice in a row (an expired saved sign-in does that). Only the newest draw gets a box,
// always in a brand new element, because Cloudflare refuses to use the same one twice.
async function mountCaptcha() {
  const mine = ++cfMount; S.cfTok = null; S.cfFail = false;
  try { if (window.turnstile && S.cf != null) window.turnstile.remove(S.cf); } catch (e) {} S.cf = null;
  try {
    await loadCaptcha(); const el = $("cfBox"); if (mine !== cfMount || !el) return;
    const box = document.createElement("div"); el.replaceChildren(box);
    S.cf = window.turnstile.render(box, { sitekey: TURNSTILE_SITE, theme: "dark", size: el.clientWidth < 300 ? "compact" : "flexible",
      callback: t => { if (mine === cfMount) { S.cfTok = t; S.cfFail = false; } }, "expired-callback": () => { if (mine === cfMount) S.cfTok = null; },
      "error-callback": () => { if (mine === cfMount) { S.cfTok = null; S.cfFail = true; } return true; } });
    if (S.cf == null) S.cfFail = true;
  } catch (e) { if (mine === cfMount) S.cfFail = true; }
}
// The check usually passes by itself in a second or two, so wait for it instead of complaining (a saved password can be faster).
async function captcha() {
  if (!TURNSTILE_SITE) return null;
  for (let i = 0; i < 40 && !S.cfTok && !S.cfFail; i++) await new Promise(r => setTimeout(r, 200));
  if (!S.cfTok && !S.cfFail) throw new Error("Finish the check above, then try again.");
  return S.cfTok;
}
// Each check works once, so get a new one after every try. If the box is missing, put it back.
function captchaReset() {
  if (!TURNSTILE_SITE || !$("cfBox")) return;
  if (!window.turnstile || S.cf == null || S.cfFail || !$("cfBox").firstElementChild?.childElementCount) return void mountCaptcha();
  S.cfTok = null; try { window.turnstile.reset(S.cf); } catch (e) { mountCaptcha(); }
}
const authErr = (err, or) => /captcha/i.test(err?.message || "") ? "The security check didn't go through. Check your connection, turn off any ad blocker for this page and try again." : err?.message || or;
// Age check (v1.99.6): WhiteLight is for 13 and over. The date of birth is checked here on the phone and never sent or saved;
// the account only remembers that the check was passed.
const MIN_AGE = 13;
const dobField = `<label for="aDob">Date of birth</label><input id="aDob" type="date" autocomplete="bday" max="${today()}" required><p class="small dim" style="margin:4px 0 0">Only used to check your age. We don't save it.</p>`;
function ageOf(v) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ""); if (!m) return null; const [ty, tm, td] = today().split("-").map(Number); const n = ty - m[1] - (tm < +m[2] || (tm === +m[2] && td < +m[3]) ? 1 : 0); return n >= 0 && n <= 120 ? n : null; }
const TOO_YOUNG = "You can't use WhiteLight right now.";
const ageBlocked = () => Date.now() - lsGet("wl-age", 0) < 864e5; // a "no" sticks for a day, so changing the date and trying again doesn't work
function rAgeCheck(session) {
  $("tabs").hidden = true; $("fab").hidden = true; $("topRight").innerHTML = "";
  const no = ageBlocked();
  $("main").innerHTML = `<div class="authhero">${bigLights(170)}</div><h1 style="text-align:center">${no ? "Sorry" : "One quick check"}</h1>
    ${no ? `<div class="card"><p style="margin-top:0">${TOO_YOUNG}</p><p class="muted">You can delete your account and everything in it, or sign out.</p><button class="btn danger full" data-act="deleteAcct">Delete my account</button></div>`
      : `<form id="ageF" class="card" novalidate>${dobField}<p class="err" id="ageErr" aria-live="polite"></p><button class="btn full">Continue</button></form>`}
    <p class="small dim" style="text-align:center;margin-top:16px"><a href="privacy.html" style="color:var(--ink)">Privacy policy</a> · <button class="link" data-act="signout" style="padding:0">Sign out</button></p>`;
  if (!no) $("ageF").onsubmit = async e => { e.preventDefault(); const n = ageOf($("aDob").value); if (n == null) { $("ageErr").textContent = "Enter your date of birth."; return; }
    if (n < MIN_AGE) { lsSet("wl-age", Date.now()); return rAgeCheck(session); }
    const { data, error } = await sb.auth.updateUser({ data: { age_ok: true } }); if (error) { $("ageErr").textContent = error.message; return; }
    boot({ ...session, user: { ...(data?.user || session.user), user_metadata: { ...session.user.user_metadata, age_ok: true } } }); };
}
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
    ${mode === "up" ? `<label for="aName">Your name</label><input id="aName" maxlength="80" autocomplete="name" required>
    <label>I am a…</label><div class="seg" style="margin:0"><button type="button" data-act="role" data-r="athlete" aria-pressed="${!S.signupRole || S.signupRole === "athlete"}">Lifter</button><button type="button" data-act="role" data-r="coach" aria-pressed="${S.signupRole === "coach"}">Coach</button></div>${dobField}` : ""}
    <label for="aEmail">Email</label><input id="aEmail" name="username" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>
    <label for="aPass">Password</label>${pwField("aPass", `autocomplete="${mode === "in" ? "current-password" : "new-password"}" minlength="${mode === "in" ? 6 : (S.signupRole === "coach" ? 8 : 12)}" required`)}${mode === "up" ? `<p class="small dim" id="pwHint" style="margin:4px 0 0">At least ${S.signupRole === "coach" ? 8 : 12} characters.</p>` : ""}
    ${TURNSTILE_SITE ? `<div id="cfBox" style="margin-top:12px;min-height:65px"></div>` : ""}
    <p class="err" id="aErr" aria-live="polite">${esc(msg)}</p>
    <button class="btn full" id="aBtn">${mode === "in" ? "Sign in" : "Create account"}</button>
    ${mode === "in" ? `<button type="button" class="link" data-act="forgot">Forgot password?</button>` : ""}
  </form>
  <p class="small dim" style="text-align:center;margin-top:16px">Are you a coach? <a href="coaches.html" style="color:var(--ink)">See what WhiteLight does for coaches</a></p>
  <p class="small dim" style="text-align:center;margin-top:0"><a href="privacy.html" style="color:var(--ink)">Privacy policy</a></p>`;
  if (TURNSTILE_SITE) mountCaptcha();
  $("authForm").onsubmit = async e => {
    e.preventDefault(); const email = $("aEmail").value.trim(), password = $("aPass").value, btn = $("aBtn");
    const minLen = mode === "in" ? 6 : (S.signupRole === "coach" ? 8 : 12);
    if (!email || password.length < minLen) { $("aErr").textContent = `Enter your email and a password of at least ${minLen} characters.`; return; }
    $("aErr").textContent = ""; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const captchaToken = await captcha();
      if (mode === "in") {
        const { error } = await sb.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : undefined }); if (error) throw error;
      } else {
        const name = $("aName").value.trim(); if (!name) throw new Error("Enter your name.");
        const age = ageOf($("aDob").value); if (age == null) throw new Error("Enter your date of birth.");
        if (age < MIN_AGE) lsSet("wl-age", Date.now()); if (ageBlocked()) throw new Error(TOO_YOUNG);
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name, role: S.signupRole || "athlete", age_ok: true }, emailRedirectTo: location.origin + location.pathname, ...(captchaToken ? { captchaToken } : {}) } });
        if (error) throw error;
        if (!data.session) { rAuth("in", ""); $("main").insertAdjacentHTML("afterbegin", `<div class="card" style="margin-bottom:14px;border-color:#fff"><b>Check your email</b><p class="muted" style="margin:4px 0 0">We sent a link to ${esc(email)}. Tap it to confirm, then sign in here.</p></div>`); return; }
      }
    } catch (err) { captchaReset(); $("aErr").textContent = authErr(err, "Couldn't sign in."); btn.disabled = false; btn.textContent = mode === "in" ? "Sign in" : "Create account"; }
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
// Phones write the place a video was filmed into the file. This blanks those notes (moov/udta/meta/uuid boxes) before upload; the picture and sound aren't touched.
async function stripPlace(file) {
  if (!/mp4|quicktime|m4v|3gpp/.test(file.type) && !/\.(mp4|mov|m4v|3gp)$/i.test(file.name || "")) return file;
  const tag = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)), NOTE = ["udta", "meta", "uuid"];
  const head = (d, o, left) => { let size = d.getUint32(o), h = 8; if (size === 1) { if (left < 16) return null; size = d.getUint32(o + 8) * 4294967296 + d.getUint32(o + 12); h = 16; } else if (size === 0) size = left; return size >= h && size <= left ? { size, h, t: tag(d, o + 4) } : null; };
  const blank = (u8, o, b) => { u8.set([102, 114, 101, 101], o + 4); u8.fill(0, o + b.h, o + b.size); }; // rename to "free" and zero it, so nothing else in the file moves
  const walk = (buf, from, to) => { const d = new DataView(buf), u8 = new Uint8Array(buf); for (let o = from; o + 8 <= to;) { const b = head(d, o, to - o); if (!b) return; if (NOTE.includes(b.t)) blank(u8, o, b); else if (b.t === "moov" || b.t === "trak") walk(buf, o + b.h, o + b.size); o += b.size; } };
  const out = []; let changed = false;
  for (let o = 0; o + 8 <= file.size;) {
    const d = new DataView(await file.slice(o, o + 16).arrayBuffer()), b = head(d, 0, file.size - o); if (!b) return file;
    if ((b.t === "moov" || NOTE.includes(b.t)) && b.size < 100 * 1048576) { const buf = await file.slice(o, o + b.size).arrayBuffer(); walk(buf, 0, b.size); out.push(buf); changed = true; } else out.push(file.slice(o, o + b.size));
    o += b.size;
  }
  return changed ? new File(out, file.name || "clip.mp4", { type: file.type || "video/mp4" }) : file;
}
// Redraws a logo, which drops any photo data (place, phone, time) that came with it. Logos are public, so this matters.
async function cleanLogo(file) {
  const u = URL.createObjectURL(file); try {
    const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error("Couldn't read that image")); im.src = u; });
    const k = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, "image/png")); if (!b) throw new Error("Couldn't read that image"); return b;
  } finally { URL.revokeObjectURL(u); }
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
  if (!session) { S.me = null; S.mt = null; S.athTab = "home"; S.pcKg = null; S.mx = null; S.rev = null; $("ask").hidden = true; rAuth("in"); return; }
  try {
    const uid = session.user.id;
    let { data: me, error } = await sb.from("profiles").select("*").eq("id", uid).single(); if (error) throw error;
    S.me = me;
    const ageOk = session.user.user_metadata?.age_ok === true; // accounts made before v1.99.6 are asked once
    if (me.role !== "coach" && !ageOk) return rAgeCheck(session);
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
      if (!ageOk) return rAgeCheck(session);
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
      // On a team but the team can't be read: the coach's plan doesn't cover this lifter right now.
      S.uncovered = !!S.membership && !S.membership.teams;
      if (S.membership) lifterPlanCheck();
      if (S.membership?.teams) { const { data: c } = await sb.from("profiles").select("full_name").eq("id", S.membership.teams.coach_id).maybeSingle(); S.coachName = c?.full_name || "your coach"; }
    }
    render(); resyncPush();
    const qs = new URLSearchParams(location.search), dl = qs.get("set"); if (dl || qs.get("ann")) history.replaceState(null, "", location.pathname); if (dl) openSet(dl);
  } catch (e) { fail(e); $("main").innerHTML = `<div class="empty">Couldn't load your account.<br><button class="btn ghost" style="margin-top:12px" data-act="reload">Try again</button></div>`; }
}
// Once a day (or each time the paused screen opens) ask the server to re-check the team's plan with Gumroad.
async function lifterPlanCheck() {
  const k = "wl-lplan", off = S.uncovered; if (!off && lsGet(k, "") === today()) return; lsSet(k, today());
  try { await sb.functions.invoke("license", { body: { action: "check" } }); if (!off) return;
    const { data } = await sb.from("team_members").select("teams(name)").eq("athlete_id", S.me.id).limit(1); if (data?.[0]?.teams) boot(S.session); } catch (e) {}
}
function rUncovered() {
  $("tabs").hidden = true; $("fab").hidden = true;
  $("main").innerHTML = `<div class="card" style="text-align:center;margin-top:24px;padding:28px 20px"><div>${bigLights(72, "no")}</div>
    <h1 style="margin:18px 0 8px;font-size:26px;text-transform:none">Ask your coach to upgrade their plan, as you aren't covered at the moment</h1>
    <p class="muted" style="margin:0 0 18px">Your sets are still saved. You'll be back in as soon as your coach upgrades.</p>
    <button class="btn full" data-act="reload">Check again</button>
    <button class="btn ghost full" style="margin-top:10px" data-act="exportCSV">Export my sets</button>
    <button class="link small" style="margin-top:16px" data-act="lifterLeave">Leave this team</button></div>`;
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
      <div class="lift">${liftBadge(s.lift)}${esc(s.lift)}</div><div class="small dim">${fmtD(s.performed_on)}${clipLabel(s)}${s.starred ? " · ★" : ""}</div></div>
      <div style="text-align:right"><div class="num">${kg(s.weight_kg)} × ${s.reps}${s.set_count > 1 ? ` <span class="small muted">× ${s.set_count} sets</span>` : ""}</div><div class="small muted">${lb(s.weight_kg)}${s.rpe != null ? ` · RPE ${+s.rpe}` : ""}</div></div></div>
    ${s.is_pr ? `<div class="pill" style="margin-top:10px;color:#fff;background:#2a2a30">New PR · ${esc(s.lift)} ${kg(s.weight_kg)}</div>` : ""}
    <div class="row sp wrapr" style="margin-top:12px">${verdictPill(s.verdict)}
      ${coach && !done ? `<span class="row" style="gap:8px"><button class="btn nolift" data-act="verdict" data-v="no" data-id="${s.id}">${lights("no")} No lift</button><button class="btn" style="min-height:44px" data-act="verdict" data-v="good" data-id="${s.id}">${lights("good")} Good lift</button></span>` : ""}</div>
    <div class="peek${fresh ? " new" : ""}">${last ? `<span class="pk"><b>${esc(nameOf(last.author_id))}:</b> ${esc(lastTxt(last))}</span>` : `<span class="pk dim">${coach ? "Tap to watch and give feedback" : "No feedback yet. Tap to open"}</span>`}<span class="cnt">${fresh ? `<span class="udot" aria-label="Unread"></span>` : ""}💬 ${cm.length}${fresh ? ` <i>New</i>` : ""} ›</span></div>
  </article>`;
}
function bubbles(cm) {
  if (!cm.length) return `<p class="dim small" style="text-align:center;margin:8px 0 4px">${S.me.role === "coach" ? "No feedback yet. Tell them what you saw." : "No feedback yet. Your coach's notes will show here."}</p>`;
  return cm.map(c => { const mine = c.author_id === S.me.id; return `<div class="bub${mine ? " me" : ""}"><div class="who">${esc(nameOf(c.author_id))} · ${ago(c.created_at)}</div>${c.video_t != null ? `<button class="tchip" data-act="seek" data-t="${+c.video_t}" data-i="${+c.clip_i || 0}">▶ ${S.viewer?.clips.length > 1 ? `Set ${(+c.clip_i || 0) + 1} · ` : ""}${fmtT(c.video_t)}</button>` : ""}${c.audio_path ? `<div class="aud" data-aud="${esc(c.audio_path)}"><span class="spin"></span> Voice note</div>` : ""}${c.image_path ? `<div class="mimg" data-img="${esc(c.image_path)}"><span class="spin"></span></div>` : ""}${c.body ? `<p>${esc(c.body)}</p>` : ""}</div>`; }).join("");
}
async function loadSet(id) {
  const { data, error } = await sb.from("sets").select("*, profiles!sets_athlete_id_fkey(full_name), comments(id, body, author_id, created_at, audio_path, image_path, video_t, clip_i)").eq("id", id).single(); if (error) throw error;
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
  S.viewer = clipsOf(s).length ? { id: s.id, clips: clipsOf(s), i: 0 } : null;
  const q = S.queue && coach ? `<div class="qbar"><span class="small muted">Review ${S.queueTotal - S.queue.length + 1} of ${S.queueTotal}</span><span class="row" style="gap:12px">${S.queue.length > 1 ? `<button class="link small" data-act="skipQ" data-id="${s.id}">Skip ›</button>` : ""}<button class="link small" data-act="closeSheet">Exit</button></span></div>` : "";
  open(`<div class="detail" data-set="${s.id}" data-lift="${esc(s.lift)}">${q}
    <div class="row sp" style="align-items:flex-start"><div>
      ${coach ? `<div class="small muted" style="font-weight:600">${esc(s.profiles?.full_name || "")}</div>` : ""}
      <div class="lift" style="font-weight:800;font-size:20px;display:flex;align-items:center;gap:8px">${liftBadge(s.lift)}${esc(s.lift)}</div><div class="small dim">${fmtD(s.performed_on)}</div></div>
      <div style="text-align:right"><div class="num">${kg(s.weight_kg)} × ${s.reps}${s.set_count > 1 ? ` <span class="small muted">× ${s.set_count} sets</span>` : ""}</div><div class="small muted">${lb(s.weight_kg)}${s.rpe != null ? ` · RPE ${+s.rpe}` : ""}</div></div></div>
    ${s.is_pr ? `<div class="pill" style="margin-top:10px;color:#fff;background:#2a2a30">New PR · ${esc(s.lift)} ${kg(s.weight_kg)}</div>` : ""}
    ${s.notes ? `<div class="note"><b>${coach ? "Lifter's note" : "Your note"}</b><p>${esc(s.notes)}</p></div>` : ""}
    ${viewerHTML(s)}
    ${videoTools(s)}
    <div class="row sp wrapr" style="margin-top:12px">${verdictPill(s.verdict)}
      ${coach ? (done ? `<button class="link small" data-act="verdict" data-v="" data-id="${s.id}">Change call</button>` : `<span class="row" style="gap:8px"><button class="btn nolift" data-act="verdict" data-v="no" data-id="${s.id}">${lights("no")} No lift</button><button class="btn" style="min-height:44px" data-act="verdict" data-v="good" data-id="${s.id}">${lights("good")} Good lift</button></span>`) : (!done ? `<button class="link small" data-act="delset" data-id="${s.id}">Delete</button>` : "")}</div>
    ${s.verdict === "good" ? `<button class="btn ${s.is_pr ? "" : "ghost "}full" style="margin-top:12px" data-act="sharePR" data-id="${s.id}">${s.is_pr ? "📸 Share your PR card" : "📸 Share card"}</button>` : ""}
    ${coach && s.video_path ? `<div class="row" style="margin-top:10px"><button class="tb" style="flex:none" data-act="star" data-id="${s.id}" data-on="${s.starred ? 1 : 0}" aria-pressed="${!!s.starred}">${s.starred ? "★ Starred" : "☆ Star"}</button><span class="small dim">Starred videos are kept. Others clear 30 days after the call.</span></div>` : ""}
    <h3 class="thhead">Feedback</h3>
    <div class="thread" id="thread">${bubbles(s.comments)}</div>
    <div class="pin" id="pinChip" hidden></div>
    <div class="vbar" id="voiceBar" hidden></div>
    <form class="cform" data-cform="${s.id}"><button type="button" class="mic" data-act="vrec" aria-label="Record a voice note">🎤</button><textarea rows="1" placeholder="${coach ? "Feedback for this set…" : "Reply to your coach…"}" aria-label="Write a message" maxlength="2000"></textarea><button class="btn" type="submit">Send</button></form>
  </div>`);
  S.threadN = s.comments.length;
  if (S.viewer) await showClip(0);
  hydrateMedia($("thread"));
  clearInterval(S.poll); S.poll = setInterval(refreshThread, 8000);
}
async function refreshThread() {
  const id = S.openSet, t = $("thread"); if (!id || !t || $("sheet").hidden) { clearInterval(S.poll); return; }
  const { data } = await sb.from("comments").select("id, body, author_id, created_at, audio_path, image_path, video_t, clip_i").eq("set_id", id).order("created_at");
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
  if (S.uncovered) return rUncovered();
  const m = S.membership, me = S.me, t = S.athTab = S.athTab || "home";
  drawTabs([["home", "Home"], ["plates", "Plate Math"], ["meet", "Meet Prep"]], t, "atab"); $("fab").hidden = !m || t !== "home";
  if (t === "plates") { $("main").innerHTML = `<div id="cv"></div>`; return rPlates(); }
  if (t === "meet") { $("main").innerHTML = `<h1 style="margin:4px 0 10px">Meet Prep</h1><div id="mdBox"><p class="muted" style="text-align:center;padding:30px 0"><span class="spin"></span></p></div><div id="bw" style="margin-top:14px"></div>`;
    loadBW(me.id).then(bw => { if ($("bw")) $("bw").innerHTML = bwCardHTML(bw, me.weight_class, true); }).catch(() => {}); return meetDay(); }
  const total = [me.best_squat, me.best_bench, me.best_deadlift].every(v => v != null) ? (+me.best_squat + +me.best_bench + +me.best_deadlift) : null;
  const meet = m?.meet_date ? daysTo(m.meet_date) : null;
  $("main").innerHTML = !m ? `
    <h1>Join your coach</h1><p class="muted">Ask your coach for the team code, or open the invite link they sent you.</p>
    <form class="card" id="joinForm"><label for="jCode">Team code</label><input id="jCode" autocapitalize="characters" placeholder="e.g. A1B2 C3D4 E5F6" autocomplete="off" required><p class="err" id="jErr" aria-live="polite"></p><button class="btn full">Join team</button></form>` : `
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
    <h2>Team leaderboard</h2><div id="board"><p class="muted"><span class="spin"></span></p></div>
    <h2>My sets</h2><div class="list" id="feed"><p class="muted"><span class="spin"></span></p></div>`;
  if (!m) { $("joinForm").onsubmit = async e => { e.preventDefault(); const code = cleanCode($("jCode").value); if (!code) { $("jErr").textContent = "Enter the code from your coach."; return; } const { data: jd, error } = await sb.rpc("join_team", { code }); if (error) { $("jErr").textContent = error.message; return; } if (!jd) { $("jErr").textContent = "That code doesn't match a team. Check it with your coach."; return; } toast("You're on the team"); boot(S.session); }; return; }
  renderProgress(me.id, "athlete");
  athleteExtras(m).catch(e => console.error(e));
  try { const sets = await fetchSets({ athlete: me.id }); $("feed").innerHTML = sets.length ? sets.map(s => setCard(s)).join("") : `<div class="empty">No sets yet. Tap <b>+ Log a set</b> after your next top set.</div>`; } catch (e) { fail(e); }
}

function logSetForm(pre) {
  pre = pre && pre.planRef ? pre : {};
  let lift = pre.lift ? (LIFTS.includes(mainLift(pre.lift)) ? mainLift(pre.lift) : "Other") : "Squat", rpe = pre.rpe || 8, vids = [];
  open(`<h2 style="margin-top:4px">${pre.planRef ? "Log planned set" : "Log a set"}</h2><form id="lf" novalidate>
    <label>Lift</label><div class="chips" id="lLift">${[...LIFTS, "Other"].map(l => `<button type="button" class="chip" data-l="${l}" aria-pressed="${l === lift}">${l}</button>`).join("")}</div>
    <input id="lOther" maxlength="80" placeholder="Exercise name, e.g. Pause squat" ${lift === "Other" ? `value="${esc(pre.lift)}"` : "hidden"} style="margin-top:8px" aria-label="Exercise name">
    <div class="grid2"><div><label for="lW">Weight (${unit()})</label><input id="lW" inputmode="decimal" placeholder="${unit() === "lb" ? "440" : "200"}" value="${pre.w ? fromKg(pre.w) : ""}"><div class="small dim" id="lConv" style="margin-top:4px;min-height:18px"></div></div><div><label for="lR">Reps</label><input id="lR" inputmode="numeric" placeholder="3" value="${pre.reps || ""}"></div></div>
    <div id="lPlate"></div>
    <label>RPE</label><div class="chips" id="lRpe">${RPES.map(r => `<button type="button" class="chip" data-r="${r}" aria-pressed="${r === rpe}">${r}</button>`).join("")}</div>
    <label id="lVidL">Videos</label><input id="lVid" type="file" accept="video/*" multiple hidden>
    <div id="lVids"></div>
    <button type="button" class="vbtn" id="lVidBtn" style="margin-top:0"></button>
    <p class="small dim" style="margin:6px 0 0">Up to ${MAX_CLIPS} videos, 60 seconds each. Big ones are shrunk to 720p before upload.</p>
    <label for="lN">Notes (optional)</label><textarea id="lN" maxlength="2000" placeholder="How did it feel? Anything for your coach?"></textarea>
    <div class="grid2"><div><label for="lD">Date</label><input id="lD" type="date" value="${today()}"></div><div><label for="lS">Sets done</label><input id="lS" inputmode="numeric" placeholder="1" value="${pre.sets || ""}" aria-describedby="lSh"><div class="small dim" style="margin-top:4px">How many sets at this weight.</div></div></div>
    <div class="prog" id="lProg" hidden><div class="row sp small"><span id="lPT">Preparing…</span><span id="lPP"></span></div><div class="bar"><i id="lPB" style="width:0%"></i></div><div class="small dim" id="lPH" style="margin-top:4px"></div></div>
    <p class="err" id="lErr" aria-live="polite"></p>
    <button class="btn full" id="lBtn">Save set</button></form>`);
  $("lLift").onclick = e => { const b = e.target.closest("[data-l]"); if (!b) return; lift = b.dataset.l; $("lLift").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("lOther").hidden = lift !== "Other"; };
  $("lRpe").onclick = e => { const b = e.target.closest("[data-r]"); if (!b) return; rpe = +b.dataset.r; $("lRpe").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); };
  $("lVidBtn").onclick = () => $("lVid").click();
  const drawVids = () => {
    $("lVids").innerHTML = vids.map((v, i) => `<div class="lvid"><div class="lth"><video src="${v.url}#t=0.1" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>${v.d ? `<span>${fmtT(v.d)}</span>` : ""}</div><div style="flex:1"><div class="row sp"><b class="small">Set ${i + 1}</b><button type="button" class="link small" style="min-height:32px;padding:0 6px" data-rm="${i}" aria-label="Remove the video of set ${i + 1}">✕</button></div><input data-cap="${i}" maxlength="100" value="${esc(v.caption)}" placeholder="Add a caption…" aria-label="Caption for set ${i + 1}"></div></div>`).join("");
    $("lVidBtn").textContent = vids.length ? "+ Add another video" : pre.video ? "Add video · your coach asked for one" : "Add video of the set"; $("lVidBtn").hidden = vids.length >= MAX_CLIPS; $("lS").placeholder = Math.max(1, vids.length); };
  $("lVids").oninput = e => { const i = e.target.dataset.cap; if (i != null) vids[i].caption = e.target.value; };
  $("lVids").onclick = e => { const b = e.target.closest("[data-rm]"); if (!b) return; const [v] = vids.splice(+b.dataset.rm, 1); URL.revokeObjectURL(v.url); if (v.path) sb.storage.from("clips").remove([v.path]).then(() => {}, () => {}); drawVids(); };
  drawVids();
  $("lW").oninput = () => { const v = num($("lW").value); $("lConv").textContent = v == null ? "" : unit() === "lb" ? "= " + kg(toKg(v)) : "= " + lb(v); }; S.pcOpen = false; updateLogPlates(); $("lW").oninput();
  $("lVid").onchange = async e => {
    const add = [...e.target.files]; e.target.value = ""; let msg = "", btn = $("lBtn"); $("lErr").textContent = ""; btn.disabled = true;
    for (const file of add) {
      if (vids.length >= MAX_CLIPS) { msg = `You can add up to ${MAX_CLIPS} videos.`; break; }
      const m = await vidMeta(file); if (!$("lVids")) return;
      if (m && isFinite(m.d) && m.d > MAX_SECS + 0.5) { msg = `One video is ${Math.round(m.d)} seconds. Trim it to ${MAX_SECS} seconds or less in your Photos app, then add it again.`; continue; }
      if (file.size > 300 * 1048576) { msg = "One video is over 300 MB. Trim it a bit and try again."; continue; }
      vids.push({ file, d: m && isFinite(m.d) ? m.d : 0, url: URL.createObjectURL(file), caption: "", path: null }); drawVids();
    }
    btn.disabled = false; $("lErr").textContent = msg; };
  $("lf").onsubmit = async e => {
    e.preventDefault(); const w = num($("lW").value), r = parseInt($("lR").value, 10), name = lift === "Other" ? $("lOther").value.trim() : lift;
    if (!name) { $("lErr").textContent = "Enter the exercise name."; return; }
    if (w == null || w < 0) { $("lErr").textContent = "Enter the weight in " + unit() + "."; return; }
    if (!(r > 0)) { $("lErr").textContent = "Enter how many reps."; return; }
    const scRaw = $("lS").value.trim(), setCount = scRaw === "" ? Math.max(1, vids.length) : parseInt(scRaw, 10);
    if (!(setCount > 0 && setCount <= 99)) { $("lErr").textContent = "Enter how many sets (1–99), or leave it blank."; return; }
    const btn = $("lBtn"); btn.disabled = true;
    try {
      const P = $("lProg"), setP = (t, f, h) => { if (!$("lPT")) return; $("lPT").textContent = t; $("lPP").textContent = Math.round(f * 100) + "%"; $("lPB").style.width = (f * 100).toFixed(1) + "%"; $("lPH").textContent = h || ""; };
      const list = vids.slice(); if (list.length) { P.hidden = false; P.scrollIntoView({ block: "center", behavior: "smooth" }); btn.innerHTML = '<span class="spin"></span> Working…'; $("lVidBtn").disabled = true; $("lVids").querySelectorAll("button").forEach(x => { x.disabled = true; }); }
      for (const [n, v] of list.entries()) {
        if (v.path) continue; // already uploaded before a failed try
        const file = v.file, of = list.length > 1 ? `Video ${n + 1} of ${list.length} · ` : "";
        setP(of + "Shrinking…", 0, "Keep WhiteLight open until it's done.");
        const small = await shrinkVideo(file, f => setP(of + "Shrinking…", f, "Keep WhiteLight open until it's done.")), same = small === file, out = await stripPlace(small);
        if (out.size > 50 * 1048576) throw new Error(`${list.length > 1 ? "Video " + (n + 1) : "This video"} is still over 50 MB after shrinking. Trim it shorter and try again.`);
        const ext = same ? ((file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "mp4") : out.name.split(".").pop();
        const path = `${S.me.id}/${crypto.randomUUID()}.${ext}`, typed = out.type ? out : new Blob([out], { type: "video/mp4" });
        setP(of + "Uploading…", 0, "0 of " + mb(typed.size));
        await uploadClip(path, typed, f => setP(of + "Uploading…", f, mb(typed.size * f) + " of " + mb(typed.size) + (!same ? " · shrunk from " + mb(file.size) : "")));
        v.path = path; setP(of + "Uploaded", 1, "");
      }
      const clips = list.map(v => ({ path: v.path, caption: v.caption.trim() || null }));
      btn.innerHTML = '<span class="spin"></span> Saving…';
      const { data: ins, error } = await sb.from("sets").insert({ athlete_id: S.me.id, lift: name, weight_kg: toKg(w), reps: r, set_count: setCount, rpe, notes: $("lN").value.trim() || null, performed_on: $("lD").value || today(), video_path: clips[0]?.path || null, clips, plan_ref: pre.planRef || null }).select("id").single();
      if (error) throw error;
      if (ins?.id) notify("set", ins.id);
      close(); toast("Set logged. Your coach can see it now"); render(); if (lsGet("wl-rest", 180)) startRest();
    } catch (err) { $("lErr").textContent = err.message || "Couldn't save. Check your connection."; btn.disabled = false; btn.textContent = "Save set"; $("lProg").hidden = true; $("lVidBtn").disabled = false; $("lVids").querySelectorAll("button").forEach(x => { x.disabled = false; }); }
  };
}

function profileForm() {
  const me = S.me;
  open(`<h2 style="margin-top:4px">My details</h2><form id="pf">
    <label for="pN">Name</label><input id="pN" maxlength="80" value="${esc(me.full_name)}">
    ${me.role === "athlete" ? `<label for="pWc">Weight class</label><input id="pWc" maxlength="30" value="${esc(me.weight_class || "")}" placeholder="e.g. 93 kg">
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

// ---------- MENU ----------
const TAB_IC = { review: '<path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="18" cy="16" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>',
    athletes: '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c1.8.7 3 2.5 3.5 5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    plans: '<rect x="4" y="3.5" width="16" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    team: '<rect x="2.5" y="8" width="19" height="8" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="16.5" cy="12" r="1.6" fill="currentColor"/>',
    home: '<path d="M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5V14h-5v6.5H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    plates: '<path d="M1.5 12h3M19.5 12h3M9.5 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="4.5" y="7.5" width="2.5" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="7" y="4.5" width="3" height="15" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="4.5" width="3" height="15" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="17" y="7.5" width="2.5" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>',
    meet: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1 4.5 3.7 5M16 5.5h3.5c0 3-1 4.5-3.7 5M12 13v4M8.5 20h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' };
function drawTabs(tabs, cur, act) {
  $("tabs").hidden = false;
  $("tabsIn").innerHTML = tabs.map(([k, l]) => `<button data-act="${act}" data-t="${k}" ${k === cur ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_IC[k]}</svg>${l}${k === "review" && S.pending ? `<span class="badge">${S.pending}</span>` : ""}</button>`).join("");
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
    <form class="card" id="tf"><label for="tN">Team name</label><input id="tN" maxlength="80" placeholder="e.g. Iron Temple Powerlifting" required><p class="err" id="tErr" aria-live="polite"></p><button class="btn full">Create team</button></form>
    <h2>Coaching with someone else?</h2><div class="card"><p class="small muted" style="margin-top:0">Ask the head coach for their coach code.</p><input id="jcCode" placeholder="Coach code" autocapitalize="characters" aria-label="Coach code"><p class="err" id="jcErr" aria-live="polite"></p><button class="btn ghost full" data-act="joinCoach">Join as a coach</button></div>`;
    $("tf").onsubmit = async e => { e.preventDefault(); const name = $("tN").value.trim(); if (!name) { $("tErr").textContent = "Give your team a name."; return; }
      const { data, error } = await sb.from("teams").insert({ coach_id: S.me.id, name }).select(TEAM_COLS).single(); if (data) await withCodes(data); if (error) { $("tErr").textContent = error.message; return; }
      S.team = data; S.isHead = true; S.members = []; S.coachTab = "team"; render(); };
    return;
  }
  const t = S.coachTab;
  drawTabs([["review", "Review"], ["athletes", "Lifters"], ["plans", "Programs"], ["plates", "Plate Math"], ["team", "Team"]], t, "ctab");
  $("main").innerHTML = `<div id="cv"></div>`;
  if (t === "review") return rReview();
  if (t === "athletes") return S.athleteId ? rAthleteDetail() : rAthletes();
  if (t === "plans") return S.prog ? rProgram() : rPlans();
  if (t === "plates") return rPlates();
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
  const off = offPlan();
  $("cv").innerHTML = `<h1>Lifters <span class="dim" style="font-size:20px">${S.members.length}${S.team.comp ? "" : " / " + (S.team.plan_limit || 3)}</span></h1>${off.size ? `<div class="nb" style="margin-bottom:12px;border-color:#5b2525"><div><b>${off.size} lifter${off.size > 1 ? "s" : ""} not on your current plan</b><div class="small muted">Your plan covers the ${S.team.plan_limit || 3} who joined first. The others can't use the team until ${S.isHead ? "you upgrade" : "the head coach upgrades"}.</div></div>${S.isHead ? `<button class="btn" style="min-height:40px;padding:0 14px;flex:none" data-act="ctab" data-t="team">Upgrade</button>` : ""}</div>` : teamFull() ? `<div class="nb" style="margin-bottom:12px;border-color:#5b2525"><div><b>Team full</b><div class="small muted">You're at your plan's limit. Upgrade in Team → Plan to add more lifters.</div></div><button class="btn" style="min-height:40px;padding:0 14px;flex:none" data-act="ctab" data-t="team">Upgrade</button></div>` : ""}${billingSummary()}<div class="list">${S.members.length ? S.members.map(m => { const p = m.profiles || {}, [ps, pc] = payStatus(m), meet = m.meet_date ? daysTo(m.meet_date) : null;
    if (off.has(m.athlete_id)) return `<button class="item" data-act="athlete" data-id="${m.athlete_id}"><span class="row" style="gap:12px;min-width:0;opacity:.6">${avatar(p.full_name)}<b>${esc(p.full_name || "Lifter")}</b></span>${offPill}</button>`;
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
  if (offPlan().has(m.athlete_id)) { $("cv").innerHTML = `<button class="link" data-act="backAthletes">‹ All lifters</button>
    <div class="row" style="gap:12px;margin:8px 0 14px">${avatar(p.full_name)}<h1 style="margin:0">${esc(p.full_name || "Lifter")}</h1></div>
    <div class="card">${offPill}<p style="margin:12px 0 0">Your plan covers the ${S.team.plan_limit || 3} lifters who joined first. ${esc((p.full_name || "This lifter").split(" ")[0])} can't log sets or see the team, and you can't see their training, until ${S.isHead ? "you upgrade" : "the head coach upgrades"} or another lifter leaves. Nothing has been deleted.</p>
    ${S.isHead ? `<button class="btn full" style="margin-top:14px" data-act="ctab" data-t="team">Upgrade plan</button>` : ""}</div>
    <button class="btn danger full" style="margin-top:20px" data-act="removeAthlete">Remove from team</button>`; return; }
  $("cv").innerHTML = `<button class="link" data-act="backAthletes">‹ All lifters</button>
    <div class="row" style="gap:12px;margin:8px 0 14px">${avatar(p.full_name)}<h1 style="margin:0">${esc(p.full_name || "Lifter")}</h1></div>
    <div class="grid3"><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Squat")}Squat</div><div class="v">${statV(p.best_squat)}</div></div><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Bench")}Bench</div><div class="v">${statV(p.best_bench)}</div></div><div class="stat"><div class="l row" style="gap:6px">${liftBadge("Deadlift")}Deadlift</div><div class="v">${statV(p.best_deadlift)}</div></div></div>
    <form class="card" id="mf" style="margin-top:12px">
      <div class="grid2"><div><label for="mMeet">Next meet</label><input id="mMeet" maxlength="80" value="${esc(m.meet_name || "")}" placeholder="e.g. Nationals"></div><div><label for="mDate">Meet date</label><input id="mDate" type="date" value="${m.meet_date || ""}"></div></div>
      <label for="mProg">Program link (Google Sheets)</label><input id="mProg" maxlength="1000" type="url" value="${esc(m.program_url || "")}" placeholder="https://docs.google.com/…">
      <div class="grid2"><div><label for="mFee">Monthly fee</label><input id="mFee" inputmode="decimal" value="${m.monthly_fee ?? ""}" placeholder="0"></div><div><label for="mPaid">Paid until</label><input id="mPaid" type="date" value="${m.paid_until || ""}"></div></div>
      <div class="row sp" style="margin-top:8px">${ps ? `<span class="pill ${pc}">${ps}</span>` : "<span></span>"}<button type="button" class="link small" data-act="paidMonth">Mark paid +1 month</button></div>
      <label for="mNotes">Private notes</label><textarea id="mNotes" maxlength="5000" placeholder="Injuries, cues, goals… only you see these">${esc(m.coach_notes || "")}</textarea>
      <p class="err" id="mErr" aria-live="polite"></p><button class="btn full">Save</button></form>
    <h2>Progress</h2><div id="prog"><p class="muted"><span class="spin"></span></p></div>
    <h2>Meet prep</h2><button class="btn full" style="margin-bottom:10px" data-act="meetDay" data-id="${m.athlete_id}">Open meet day</button><div id="cPlan"><p class="muted"><span class="spin"></span></p></div><div id="bw" style="margin-top:10px"></div>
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
    ${S.isHead ? `<button class="btn ghost full" style="margin-top:12px;background:var(--card)" data-act="renameTeam">✏️ Rename team</button>` : ""}
    <h2>Post to the team</h2>
    <form class="card" id="annF"><textarea id="annT" maxlength="1000" placeholder="e.g. Training cancelled Saturday. Meet entries close Friday." aria-label="Announcement"></textarea><button class="btn full" style="margin-top:10px">Post and notify everyone</button></form>
    <div id="annList" class="list" style="margin-top:10px"></div>
    <h2>Plan</h2><div id="planCard">${planCardHTML()}</div>
    <h2>Invite lifters</h2>
    <div class="card"><div class="small muted" style="font-weight:600">Team code</div>${codeHTML(t.invite_code)}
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
      <p class="small dim" style="margin-bottom:0">Your lifters see the logo and colour on their home screen.</p></div>` : `<button class="link small" data-act="leaveTeam" style="margin-top:14px">Leave this team</button>`}`;
  loadAnnouncements(t.id).then(l => { if ($("annList")) $("annList").innerHTML = annHTML(l); });
  boardHTML().then(h => { if ($("board")) $("board").innerHTML = h; }).catch(() => { if ($("board")) $("board").innerHTML = `<div class="empty">Couldn't load the leaderboard.</div>`; });
  const cs = await loadCoaches(); S.names = Object.fromEntries(cs.map(c => [c.id, c.name]));
  if ($("coachList")) $("coachList").innerHTML = cs.map(c => `<div class="row sp" style="padding:6px 0"><span class="row" style="gap:10px">${avatar(c.name)}<span><b>${esc(c.name)}</b><br><span class="small ${c.pending ? "warn" : "muted"}">${c.head ? "Head coach" : c.pending ? "Waiting for your approval" : "Coach"}${c.id === S.me.id ? " · you" : ""}</span></span></span>${S.isHead && !c.head ? `<span class="row" style="gap:10px">${c.pending ? `<button class="btn" style="min-height:38px;padding:0 12px" data-act="okCoach" data-id="${c.id}">Approve</button>` : ""}<button class="link small" data-act="rmCoach" data-id="${c.id}">${c.pending ? "Decline" : "Remove"}</button></span>` : ""}</div>`).join("")
    + (S.isHead ? `<div style="border-top:1px solid var(--line);margin-top:8px;padding-top:12px"><div class="small muted" style="font-weight:600">Coach code</div>${codeHTML(t.coach_code)}<p class="small muted" style="margin:0 0 10px">Assistant coaches use this link. They can review sets, reply and edit programs.</p><button class="btn ghost full" data-act="copyCoach">Copy coach invite link</button></div>` : "");
}
async function athleteExtras(m) {
  const [hist, anns] = await Promise.all([loadHistory({ athlete: S.me.id }), loadAnnouncements(m.team_id, 1)]);
  S.athHist = hist; await todayCard(hist);
  const a = anns[0], seen = lsGet("wl-ann-seen", "");
  if (a && $("annBox") && a.created_at > seen && daysTo(a.created_at.slice(0, 10)) > -14) $("annBox").innerHTML = `<div class="ann big" style="margin-top:12px"><div class="row sp"><span class="small" style="font-weight:800;letter-spacing:.08em">📣 FROM ${esc((a.profiles?.full_name || "COACH").toUpperCase())}</span><button class="link small" data-act="dismissAnn" data-t="${esc(a.created_at)}" aria-label="Dismiss">✕</button></div><p>${esc(a.body)}</p><div class="small dim">${ago(a.created_at)}</div></div>`;
  boardHTML().then(h => { if ($("board")) $("board").innerHTML = h; }).catch(() => { if ($("board")) $("board").innerHTML = ""; });
}
async function coachMeetExtras(m) {
  const [p, bw] = await Promise.all([loadPlan(m.athlete_id), loadBW(m.athlete_id)]), ms = meetsOf(p).filter(hasPlan).reverse();
  if ($("cPlan")) $("cPlan").innerHTML = ms.length ? ms.slice(0, 3).map(mt => { const tot = meetTotal(mt);
    return `<div class="card" style="margin-bottom:10px"><div class="row sp"><b>${esc(mt.name || "Meet")} · ${fmtD(mt.date)}</b>${tot ? `<span class="pill ok">Total ${kg(tot)}</span>` : ""}</div>
      ${LIFTS.map(L => `<div class="row sp small" style="margin-top:8px"><span class="row" style="gap:6px">${liftBadge(L)}${L}</span><span>${(mt.att[L] || []).map((w, i) => `<span class="${mt.res[L]?.[i] === true ? "ok" : mt.res[L]?.[i] === false ? "bad" : "dim"}">${(w ?? mt.opt[L][i].find(x => x != null)) != null ? r1(w ?? mt.opt[L][i].find(x => x != null)) : "–"}</span>`).join(" · ") || "–"}</span></div>`).join("")}</div>`; }).join("")
    : `<div class="card small muted">Nothing planned yet. Open meet day to set warm-ups, attempts and the checklist with your lifter.</div>`;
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

// ---------- several videos per entry (v1.99.3) ----------
const MAX_CLIPS = 5;
// Every video of an entry, in order. Entries from before v1.99.3 have only video_path.
const clipsOf = s => { const c = Array.isArray(s.clips) ? s.clips.filter(x => x && typeof x.path === "string") : []; return c.length ? c.map(x => ({ path: x.path, caption: typeof x.caption === "string" ? x.caption : "" })) : s.video_path ? [{ path: s.video_path, caption: "" }] : []; };
const clipLabel = s => { const n = clipsOf(s).length; return n > 1 ? ` · 🎥 ${n} videos` : n ? " · 🎥 Video" : s.video_deleted ? " · Clip cleared" : ""; };
function viewerHTML(s) {
  const c = clipsOf(s); if (!c.length) return ""; const many = c.length > 1;
  return `<div class="vid" id="v-${s.id}"><div class="vwait"><span><span class="spin"></span> Loading video…</span></div>
    ${many ? `<div class="vtop" aria-hidden="true"><div class="vbars">${c.map(() => "<i><b></b></i>").join("")}</div><span class="vcount" id="vCount"></span></div><button class="varr l" data-act="clip" data-i="prev" aria-label="Previous set">‹</button><button class="varr r" data-act="clip" data-i="next" aria-label="Next set">›</button>` : ""}
    <p class="vcap" id="vCap" hidden></p></div>
    ${many ? `<div class="vsets" role="group" aria-label="Choose a set">${c.map((_, i) => `<button class="tb" data-act="clip" data-i="${i}" aria-pressed="false">Set ${i + 1}</button>`).join("")}</div>` : ""}`;
}
// Show one of the entry's videos. Resolves with the video element once it is in the page.
async function showClip(i, { play = false } = {}) {
  const V = S.viewer; if (!V || i < 0 || i >= V.clips.length) return null; const box = $("v-" + V.id); if (!box) return null;
  const rate = vidEl()?.playbackRate || 1; endDraw(); if (S.pinT != null) { S.pinT = null; pinChip(); } V.i = i;
  const c = V.clips[i], cap = $("vCap"); cap.textContent = c.caption; cap.hidden = !c.caption;
  if ($("vCount")) $("vCount").textContent = `Set ${i + 1} of ${V.clips.length}`;
  box.querySelectorAll(".vbars b").forEach((b, k) => { b.style.width = k < i ? "100%" : "0"; });
  box.querySelectorAll(".varr").forEach(b => { b.hidden = b.dataset.i === "prev" ? i === 0 : i === V.clips.length - 1; });
  document.querySelectorAll("#panel .vsets button").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  if (!c.url || c.exp < Date.now()) { const { data, error } = await sb.storage.from("clips").createSignedUrl(c.path, 3600); if (error || !data) { if (S.viewer === V && V.i === i) box.querySelector("video,.vwait")?.replaceWith(Object.assign(document.createElement("div"), { className: "vwait", textContent: "Couldn't load the video." })); return null; } c.url = data.signedUrl; c.exp = Date.now() + 3e6; }
  if (S.viewer !== V || V.i !== i || !box.isConnected) return null;
  const v = document.createElement("video"); v.crossOrigin = "anonymous"; v.controls = true; v.playsInline = true; v.preload = "metadata"; if (S.queue) { v.autoplay = true; v.muted = true; } else if (play) v.autoplay = true; v.src = c.url;
  v.addEventListener("loadedmetadata", () => { v.playbackRate = rate; }); v.addEventListener("timeupdate", () => { const b = box.querySelectorAll(".vbars b")[i]; if (b && v.duration) b.style.width = Math.min(100, v.currentTime / v.duration * 100) + "%"; });
  box.querySelector("video,.vwait").replaceWith(v); return v;
}
// swipe between an entry's videos (not over the player's own controls, not while drawing)
{ let st = null;
  document.addEventListener("touchstart", e => { const box = e.target.closest?.("#panel .vid"); st = null; if (!box || S.draw || !(S.viewer?.clips.length > 1) || e.touches.length !== 1) return; const t = e.touches[0]; if (t.clientY > box.getBoundingClientRect().bottom - 64) return; st = [t.clientX, t.clientY]; }, { passive: true });
  document.addEventListener("touchend", e => { if (!st) return; const t = e.changedTouches[0], dx = t.clientX - st[0], dy = t.clientY - st[1]; st = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) showClip(S.viewer.i + (dx < 0 ? 1 : -1), { play: true }).catch(fail); }, { passive: true }); }
// which moment, and which video, a comment is about
const pinCols = (t = S.pinT) => ({ video_t: t ?? null, ...(t != null && S.viewer?.i ? { clip_i: S.viewer.i } : {}) });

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
  const { data: cm, error } = await sb.from("comments").insert({ set_id: S.openSet, author_id: S.me.id, body: "", image_path: path, ...pinCols(v.currentTime || 0) }).select("id").single(); if (error) throw error;
  notify("comment", cm.id); endDraw(); S.dirty = true; S.threadN = -1; await refreshThread(); toast("Marked-up frame sent");
}
async function compareSheet(id) {
  const cols = "id, athlete_id, lift, weight_kg, reps, rpe, performed_on, video_path, clips", at = S.viewer?.id === id ? S.viewer.i : 0;
  const { data: s } = await sb.from("sets").select(cols).eq("id", id).single(); if (!s) return;
  const { data: others } = await sb.from("sets").select(cols).eq("athlete_id", s.athlete_id).ilike("lift", s.lift).not("video_path", "is", null).neq("id", id).order("performed_on", { ascending: false }).limit(20);
  const pick = [s, ...(others || [])].flatMap(o => { const c = clipsOf(o); return c.map((x, i) => ({ o, i, x, many: c.length > 1 })); }).filter(p => !(p.o.id === id && p.i === at));
  S.compareBase = { s, i: at }; S.comparePick = pick;
  open(`<button class="link" data-act="reopenSet" data-id="${id}">‹ Back to set</button><h2 style="margin-top:4px">Compare with…</h2><p class="muted small">Pick another ${esc(s.lift.toLowerCase())} video.</p>
    <div class="list">${pick.length ? pick.map(({ o, i, x, many }, k) => `<button class="item" data-act="compareWith" data-i="${k}"><span><b>${kg(o.weight_kg)} × ${o.reps}</b>${o.rpe != null ? " @ RPE " + +o.rpe : ""}<br><span class="small muted">${o.id === id ? "This entry" : fmtD(o.performed_on)}${many ? " · Set " + (i + 1) : ""}${x.caption ? " · " + esc(x.caption) : ""}</span></span><span>›</span></button>`).join("") : `<div class="empty">No other ${esc(s.lift.toLowerCase())} videos yet.</div>`}</div>`);
}
async function compareWith(k) {
  const A = S.compareBase, B = S.comparePick?.[k]; if (!A || !B) return; const a = A.s, b = B.o;
  const [ua, ub] = await Promise.all([clipsOf(a)[A.i], B.x].map(c => sb.storage.from("clips").createSignedUrl(c.path, 3600)));
  const lab = (x, i) => `${fmtD(x.performed_on)}${clipsOf(x).length > 1 ? " · Set " + (i + 1) : ""} · ${kg(x.weight_kg)} × ${x.reps}${x.rpe != null ? " @ " + +x.rpe : ""}`;
  open(`<button class="link" data-act="reopenSet" data-id="${a.id}">‹ Back to set</button><h2 style="margin-top:4px">Side by side</h2>
    <div class="cmp"><figure><video id="cmpA" src="${esc(ua.data?.signedUrl || "")}" playsinline muted preload="auto"></video><figcaption>${lab(a, A.i)}</figcaption></figure>
    <figure><video id="cmpB" src="${esc(ub.data?.signedUrl || "")}" playsinline muted preload="auto"></video><figcaption>${lab(b, B.i)}</figcaption></figure></div>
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
  const { data: cm, error } = await sb.from("comments").insert({ set_id: S.openSet, author_id: S.me.id, body: "", audio_path: path, ...pinCols() }).select("id").single(); if (error) throw error;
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
async function loadPlan(athleteId, strict) { const { data, error } = await sb.from("meet_plans").select("*").eq("athlete_id", athleteId).maybeSingle(); if (error && strict) throw error; return data || { athlete_id: athleteId, data: {}, approved: false, _new: true }; }
function warmups(opener) { if (!opener) return []; const out = [20]; for (const f of [0.4, 0.55, 0.7, 0.8, 0.88, 0.94]) { const w = rd(opener * f); if (w > out.at(-1)) out.push(w); } return out; }
// Meets are stored per date in meet_plans.data.meets. att/res hold the attempts taken and how they went (charts and leaderboard read these); opt holds the planned options (1, 2A-C, 3A-C),
// pick which option was taken, rec record attempts, wu warm-up sets, note the notes per lift, why the quick reason for a red light. Both people can write here, so everything is cleaned before it is used.
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
const numN = v => v != null && v !== "" && Number.isFinite(+v) && +v >= 0 && +v <= 1000 ? +v : null;
function cleanMeet(x) {
  x = x && typeof x === "object" ? x : {}; const o = { name: str(x.name, 80), div: str(x.div, 40), att: {}, res: {}, opt: {}, pick: {}, rec: {}, wu: {}, note: {}, why: {} };
  for (const L of LIFTS) {
    const A = o.att[L] = [0, 1, 2].map(i => numN(x.att?.[L]?.[i])); o.res[L] = [0, 1, 2].map(i => { const r = x.res?.[L]?.[i]; return r === true || r === false ? r : null; });
    const O = o.opt[L] = [0, 1, 2].map(i => Array.from({ length: i ? 3 : 1 }, (_, j) => numN(x.opt?.[L]?.[i]?.[j]))), P = o.pick[L] = [0, 1, 2].map(i => { const p = x.pick?.[L]?.[i]; return i === 0 ? 0 : [0, 1, 2].includes(p) ? p : A[i] != null ? Math.max(0, O[i].indexOf(A[i])) : null; });
    for (const i of [0, 1, 2]) if (P[i] != null) { if (A[i] != null || i === 0) O[i][P[i]] = A[i]; else P[i] = null; }
    o.rec[L] = O.map((a, i) => a.map((_, j) => x.rec?.[L]?.[i]?.[j] === true));
    const w = x.wu?.[L]; o.wu[L] = Array.isArray(w) ? w.slice(0, 12).map((r, j) => ({ id: str(r?.id, 12) || "r" + j, w: numN(r?.w), reps: str(r?.reps, 40), belt: r?.belt === true })) : [];
    o.note[L] = str(x.note?.[L], 1000);
    o.why[L] = [0, 1, 2].map(i => str(x.why?.[L]?.[i], 40));
  }
  return o;
}
function meetsOf(p) {
  const d = p?.data || {}, ms = { ...(d.meets && typeof d.meets === "object" ? d.meets : {}) };
  if (d.plan && Object.keys(d.plan).length && !Object.keys(ms).length) ms[d.date || today()] = { name: d.name || "", att: d.plan, res: d.results || {} }; // older saved attempts
  return Object.entries(ms).filter(([date]) => /^\d{4}-\d\d-\d\d$/.test(date)).map(([date, x]) => ({ date, ...cleanMeet(x) })).sort((a, b) => a.date.localeCompare(b.date));
}
const madeBest = (mt, L) => { let b = null; (mt.att[L] || []).forEach((w, i) => { if (mt.res[L]?.[i] === true && w != null) b = Math.max(b || 0, +w); }); return b; };
const meetTotal = mt => mt && LIFTS.every(L => madeBest(mt, L) != null) ? LIFTS.reduce((s, L) => s + madeBest(mt, L), 0) : null;
// made attempts become singles at RPE 10, so the progress charts count them
const meetSets = p => meetsOf(p).flatMap(m => LIFTS.flatMap(L => (m.att[L] || []).map((w, i) => m.res[L]?.[i] === true && w != null ? { lift: L, weight_kg: +w, reps: 1, rpe: 10, performed_on: m.date, verdict: "good", meet: true } : null).filter(Boolean)));
// Meet day. The lifter has it on the Meet Prep tab; a coach opens it for one of their lifters. S.mt says whose it is, S.meetLift which lift's card is open.
const KIT = ["Singlet", "Belt", "Knee sleeves", "Wrist wraps", "Squat shoes", "Deadlift shoes", "Long socks", "T-shirt", "Chalk", "ID / passport", "Federation card", "Food & water"];
const WHY = { Squat: ["Depth", "Early start", "Early rack", "Foot moved", "Couldn't finish"], Bench: ["Early press", "Early rack", "Butt came up", "Uneven lockout", "Couldn't finish"], Deadlift: ["Early down", "Hitching", "Soft lockout", "Grip", "Couldn't finish"] };
const optName = (i, j) => i ? (i + 1) + "ABC"[j] : "1", otherUnit = v => v == null ? "" : unit() === "lb" ? r1(v) + " kg" : lb(v);
// The checklist is saved with the meet plan, so lifter and coach share it. Until someone changes it, it is the standard list (with what this phone had ticked).
function kitOf(p) {
  const k = p?.data?.kit; if (Array.isArray(k)) return k.filter(x => x && typeof x.n === "string" && x.n).map(x => ({ n: x.n.slice(0, 40), on: x.on === true })).slice(0, 60);
  const old = S.me.role === "athlete" ? lsGet("wl-kit", {}) || {} : {}; return KIT.map(n => ({ n, on: !!old[n] }));
}
async function meetDay(athleteId) {
  const coach = S.me.role === "coach", m = coach ? S.members.find(x => x.athlete_id === athleteId) : S.membership; if (coach && !m) return;
  const id = coach ? athleteId : S.me.id; if (S.mt?.id !== id) { S.meetDate = null; S.kitEdit = false; S.meetLift = null; } S.mt = { id, m };
  if (coach) open(`<div id="mdBox"><p class="muted" style="text-align:center;padding:30px 0"><span class="spin"></span></p></div>`);
  let p; try { [p, S.meetNotes] = await Promise.all([loadPlan(id, true), loadMeetNotes(id)]); } catch (e) { if ($("mdBox")) $("mdBox").innerHTML = `<div class="empty">Couldn't load meet day. Check your connection.<br><button class="btn ghost" style="margin-top:12px" data-act="meetDay" data-id="${esc(id)}">Try again</button></div>`; return; }
  if (S.mt?.id !== id) return; S.plan = p; drawMeet();
  clearInterval(S.meetPoll); S.meetPoll = setInterval(meetSync, 8000);
}
// While it is open, pick up what the other person changed. Never while someone is typing or a change is being saved.
async function meetSync() {
  const box = $("mdBox"); if (!box || !S.mt) return clearInterval(S.meetPoll);
  const busy = () => S.meetBusy || !$("ask").hidden || $("mdBox") !== box || (box.contains(document.activeElement) && document.activeElement.matches("input:not([type=checkbox]),textarea")) || [...box.querySelectorAll("[data-draft]")].some(x => x.value);
  if (document.visibilityState !== "visible" || busy()) return; const id = S.mt.id;
  try { const [p, n] = await Promise.all([loadPlan(id, true), loadMeetNotes(id)]); if (S.mt?.id !== id || busy() || (p.updated_at === S.plan?.updated_at && n.length === S.meetNotes.length)) return; S.plan = p; S.meetNotes = n; drawMeet(); } catch (e) {}
}
// What lifter and coach wrote about the red lights. Its own table, so nobody can change the other person's words.
async function loadMeetNotes(id) {
  const { data, error } = await sb.from("meet_notes").select("id, author_id, meet_date, lift, attempt, body, created_at").eq("athlete_id", id).order("created_at", { ascending: false }).limit(300); if (error) throw error;
  S.names = S.names || {}; const unknown = [...new Set(data.map(c => c.author_id))].filter(x => x !== S.me.id && !S.names[x]);
  if (unknown.length) { const { data: ps } = await sb.from("profiles").select("id, full_name").in("id", unknown); for (const p of ps || []) S.names[p.id] = p.full_name; }
  return data.reverse();
}
const notesFor = (L, i) => (S.meetNotes || []).filter(n => n.meet_date === S.meetDate && n.lift === L && n.attempt === i);
const meetTop = () => { if (S.me.role === "coach") $("panel").scrollTop = 0; else window.scrollTo(0, 0); };
const hasPlan = x => LIFTS.some(L => x.att[L].concat(...x.opt[L]).some(w => w != null));
const meetName = date => S.mt?.m?.meet_date === date ? S.mt.m.meet_name || "" : "";
const thisMeet = () => meetsOf(S.plan).find(x => x.date === S.meetDate) || { date: S.meetDate, ...cleanMeet({ name: meetName(S.meetDate) }) };
function drawMeet() {
  const box = $("mdBox"); if (!box) return; const { m } = S.mt;
  if (!S.meetDate) S.meetDate = m?.meet_date && daysTo(m.meet_date) >= -14 ? m.meet_date : meetsOf(S.plan).filter(x => daysTo(x.date) >= -14 && hasPlan(x))[0]?.date || today();
  // Redrawing must not take away what someone is still typing: the box in use, and unsent replies.
  const view = [S.mt.id, S.meetDate, S.meetLift || ""].join(), at = document.activeElement, kept = box.dataset.view !== view ? [] : [...box.querySelectorAll("input:not([type=checkbox]):not([type=date]),textarea")]
    .filter(x => (x === at && !x.dataset.bad || x.matches("[data-draft]")) && x.value !== x.defaultValue).map(x => ({ q: boxSel(x), v: x.value, on: x === at, a: x.selectionStart, b: x.selectionEnd }));
  const mt = thisMeet(); box.innerHTML = S.meetLift ? meetLiftHTML(mt, S.meetLift) : meetHomeHTML(mt); box.dataset.view = view;
  for (const { q, v, on, a, b } of kept) { const x = q && box.querySelector(q); if (!x) continue; x.value = v; if (!on) continue; x.focus({ preventScroll: true }); try { x.setSelectionRange(a, b); } catch (e) {}
    if (!x.matches("[data-draft]")) x.addEventListener("blur", () => { if (x.isConnected && x.value !== x.defaultValue) x.dispatchEvent(new Event("change", { bubbles: true })); }, { once: true }); }
}
const boxSel = x => x.id ? "#" + x.id : x.dataset.opt ? `[data-opt="${x.dataset.opt}"]` : x.dataset.wu ? `[data-wu="${CSS.escape(x.dataset.wu)}"][data-f="${x.dataset.f}"]` : x.form?.dataset.why ? `form[data-why="${x.form.dataset.why}"] input` : null;
// On an iPhone, tapping a button leaves the text box in use, so its text would not be saved before the screen changes.
function leaveBox(to) { const el = document.activeElement; if (el && el.matches("input,textarea") && $("mdBox")?.contains(el) && !(to && (el === to || el.form && el.form.contains(to)))) el.blur(); }
document.addEventListener("click", e => leaveBox(e.target), true);
const meetWho = () => S.me.role === "coach" ? S.mt.m.profiles || {} : S.me;
function meetHomeHTML(mt) {
  const p = S.plan, coach = S.me.role === "coach", who = meetWho(), date = mt.date, d = daysTo(date), tot = meetTotal(mt), kit = kitOf(p), PR = [who.best_squat, who.best_bench, who.best_deadlift].map(v => v == null ? null : +v), past = meetsOf(p).filter(x => x.date !== date && hasPlan(x)).reverse();
  const sh = v => v == null ? "–" : unit() === "lb" ? r1(v * LB) : r1(v), span = a => { const v = a.filter(x => x != null); if (!v.length) return "–"; const lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? sh(lo) : sh(lo) + "–" + sh(hi); };
  const sum = (i, j) => { const v = LIFTS.map(L => mt.opt[L][i][j]); return v.some(x => x == null) ? null : v.reduce((a, b) => a + b, 0); };
  return `<div class="meetday">${coach ? `<div class="small muted" style="font-weight:700;letter-spacing:.1em">MEET DAY</div>` : ""}
    <div class="hero" style="padding:16px;margin-top:8px"><div class="row sp" style="align-items:flex-start"><div><b style="font-size:20px">${esc(who.full_name || "Lifter")}</b><div class="small muted">${[mt.div, who.weight_class].filter(Boolean).map(esc).join(" · ") || (coach ? "" : "Add your weight class in My details")}</div></div><div style="text-align:right"><b>${d > 0 ? `${d} day${d > 1 ? "s" : ""} to go` : d === 0 ? "Today" : "Finished"}</b><div class="small muted">${fmtD(date)} ${date.slice(0, 4)}</div></div></div>
      <div class="g4">${[["Squat PR", PR[0]], ["Bench PR", PR[1]], ["Deadlift PR", PR[2]], ["Total PR", PR.every(v => v != null) ? PR.reduce((a, b) => a + b, 0) : null]].map(([l, v]) => `<div><div class="small dim">${l}</div><div class="v">${sh(v)}${v == null ? "" : `<small> ${unit()}</small>`}</div></div>`).join("")}</div></div>
    ${tot ? `<div class="card" style="margin-top:12px;text-align:center"><div class="small muted">Total</div><div style="font-family:var(--cond);font-size:44px;font-weight:800;line-height:1.1">${kg(tot)}</div><div class="small muted">${lb(tot)}</div></div>` : ""}
    <div class="grid2" style="margin-top:12px"><div><label for="mdName" style="margin-top:0">Meet</label><input id="mdName" maxlength="80" value="${esc(mt.name)}" placeholder="e.g. Nationals"></div><div><label for="mdDate" style="margin-top:0">Date</label><input id="mdDate" type="date" value="${esc(date)}"></div></div>
    <label for="mdDiv">Age division</label><input id="mdDiv" maxlength="40" value="${esc(mt.div)}" placeholder="e.g. Junior, Open, Masters 1">
    <p class="small muted" style="margin:14px 0 0">Tap a lift to open its card. Weights are in ${unit()}.</p>
    ${LIFTS.map(L => `<button type="button" class="card lcard" data-act="meetLift" data-l="${L}"><span class="row sp"><span class="row">${liftBadge(L)}<b style="font-size:18px">${L === "Bench" ? "Bench press" : L}</b></span><span class="row">${madeBest(mt, L) ? `<span class="pill ok">Best ${kg(madeBest(mt, L))}</span>` : ""}<span class="dim" style="font-size:20px">›</span></span></span>
      <span class="attrow">${[0, 1, 2].map(i => { const r = mt.res[L][i]; return `<span class="atc ${r === true ? "made" : r === false ? "miss" : ""}"><span class="small dim">${["1st", "2nd", "3rd"][i]}</span><span class="w" style="display:block;font-size:21px">${mt.pick[L][i] != null && mt.att[L][i] != null ? sh(mt.att[L][i]) : span(mt.opt[L][i])}</span></span>`; }).join("")}</span></button>`).join("")}
    ${debriefHTML(mt)}
    <h3 class="thhead">Total if all three are made</h3><div class="card" style="padding:4px 14px">${["Openers", "2nd attempts", "3rd attempts"].map((l, i) => `<div class="trow"><span class="small muted">${l}</span>${mt.opt.Squat[i].map((_, j) => `<span class="c">${i ? `<small>${"ABC"[j]}</small> ` : ""}${sh(sum(i, j))}</span>`).join("")}</div>`).join("")}</div>
    <p class="small dim" style="margin-top:10px">Made lifts count as singles in ${coach ? "their" : "your"} progress charts and estimated max.</p>
    ${past.length ? `<h3 class="thhead">Other meets</h3>${past.map(x => `<button type="button" class="row sp small prow" data-act="meetGo" data-d="${x.date}"><span><b>${esc(x.name || "Meet")}</b> · ${fmtD(x.date)} ${x.date.slice(0, 4)}</span><span>${meetTotal(x) != null ? kg(meetTotal(x)) : daysTo(x.date) >= 0 ? "Planned" : "No total"} ›</span></button>`).join("")}` : ""}
    <div class="row sp" style="margin-top:14px"><h3 class="thhead" style="margin:0">Checklist</h3><button class="link small" data-act="kitEdit">${S.kitEdit ? "Done" : "Edit"}</button></div>
    ${S.kitEdit ? `<div class="card" style="padding:4px 14px">${kit.map(k => `<div class="row sp kitr"><b>${esc(k.n)}</b><button class="mk bad" data-act="kitDel" data-n="${esc(k.n)}" aria-label="Remove ${esc(k.n)}">✕</button></div>`).join("") || `<p class="small muted">Nothing on the list yet.</p>`}</div>
      <form id="kitAdd" class="row" style="gap:8px;margin-top:10px"><input id="kitNew" data-draft maxlength="40" placeholder="Add something, e.g. Snacks" aria-label="Add to the checklist"><button class="btn" style="flex:none">Add</button></form>
      <p class="small dim" style="margin:8px 0 0">${coach ? "You and your lifter share this list." : "You and your coach share this list."}</p>`
      : kit.length ? `<div class="kit">${kit.map(k => `<label class="kchk"><input type="checkbox" data-kit="${esc(k.n)}" ${k.on ? "checked" : ""}> ${esc(k.n)}</label>`).join("")}</div>` : `<p class="small muted">Nothing on the list. Tap Edit to add things.</p>`}
    ${coach ? `<button class="btn ghost full" style="margin-top:14px" data-act="closeMeet">Done</button>` : ""}</div>`;
}
// One lift's card, laid out like a coach's meet sheet: warm-up, attempts with A/B/C options, notes
function meetLiftHTML(mt, L) {
  const u = unit(), o = u === "lb" ? "kg" : "lb", wu = mt.wu[L], sug = wu.length ? [] : warmups(mt.opt[L][0][0]), cell = v => v == null ? "" : fromKg(v);
  const row = (i, j) => { const v = mt.opt[L][i][j], on = mt.pick[L][i] === j, r = on ? mt.res[L][i] : null, n = optName(i, j), done = mt.res[L][i] != null;
    return `<div class="arow ${r === true ? "made" : r === false ? "miss" : on && i ? "pick" : ""}"><b>${n}</b><input inputmode="decimal" autocomplete="off" data-opt="${i},${j}" value="${cell(v)}" aria-label="${L} attempt ${n} in ${u}"><span class="conv small muted">${otherUnit(v)}</span><span class="acts"><button type="button" class="mk rec" data-act="recTog" data-i="${i}" data-j="${j}" aria-pressed="${mt.rec[L][i][j]}" aria-label="Record attempt">REC</button>${on ? `<button type="button" class="mk" data-act="attRes" data-i="${i}" data-v="1" aria-label="${n} made" aria-pressed="${r === true}">⚪</button><button type="button" class="mk" data-act="attRes" data-i="${i}" data-v="0" aria-label="${n} missed" aria-pressed="${r === false}">🔴</button>` : done ? "" : `<button type="button" class="mk pk" data-act="attPick" data-i="${i}" data-j="${j}">Pick</button>`}</span></div>`; };
  return `<div class="meetday"><button type="button" class="link" data-act="meetLift" data-l="">‹ All lifts</button>
    <div class="row sp" style="margin:2px 0 12px"><span class="row">${liftBadge(L)}<h1 style="margin:0">${L === "Bench" ? "Bench press" : L}</h1></span><span class="small muted" style="text-align:right">${esc([meetWho().full_name, mt.name].filter(Boolean).join(" · "))}</span></div>
    <div class="card" style="padding:12px 14px"><b>Warm up</b>${wu.length ? `<div class="wrow h"><span>#</span><span>${u}</span><span>${o}</span><span>Reps</span><span></span><span></span></div>${wu.map(({ id, w, reps, belt }, j) => `<div class="wrow"><span class="dim">${j + 1}</span><input inputmode="decimal" autocomplete="off" data-wu="${esc(id)}" data-f="w" value="${cell(w)}" aria-label="Warm-up ${j + 1} weight in ${u}"><span class="conv small muted">${otherUnit(w)}</span><input data-wu="${esc(id)}" data-f="reps" maxlength="40" autocomplete="off" value="${esc(reps)}" placeholder="Reps" aria-label="Warm-up ${j + 1} reps"><button type="button" class="mk belt" data-act="wuBelt" data-id="${esc(id)}" aria-pressed="${belt}" aria-label="Warm-up ${j + 1} with belt">Belt</button><button type="button" class="link small" data-act="wuDel" data-id="${esc(id)}" aria-label="Remove warm-up ${j + 1}">✕</button></div>`).join("")}<p class="small dim" style="margin:8px 0 0">Tap Belt for the sets done with a belt.</p>` : `<p class="small muted" style="margin:6px 0 0">${sug.length ? `Suggested from the opener: ${sug.map(w => u === "lb" ? r1(w * LB) : r1(w)).join(" → ")} ${u}` : "No warm-ups yet. Type the opener below for suggestions, or add your own."}</p>`}
      <div class="grid2" style="margin-top:10px;${sug.length ? "" : "grid-template-columns:1fr"}">${sug.length ? `<button type="button" class="btn ghost" style="min-height:44px" data-act="wuFill">Use these</button>` : ""}<button type="button" class="add" data-act="wuAdd" ${wu.length >= 12 ? "disabled" : ""}>+ Add a set</button></div></div>
    <div class="card" style="padding:12px 14px;margin-top:10px"><b>Attempts</b><div class="arow h"><span></span><span>${u}</span><span>${o}</span><span></span></div>${row(0, 0)}<div style="height:10px"></div>${[0, 1, 2].map(j => row(1, j)).join("")}<div style="height:10px"></div>${[0, 1, 2].map(j => row(2, j)).join("")}
      <p class="small dim" style="margin:10px 0 0">Pick A, B or C for the attempt you take, then ⚪ made or 🔴 missed. REC marks a record attempt.</p></div>
    <div class="card" style="padding:12px 14px;margin-top:10px"><label for="mdNote" style="margin-top:0">Notes</label><textarea id="mdNote" maxlength="1000" placeholder="Cues, rack height, belt…">${esc(mt.note[L])}</textarea></div>
    <button type="button" class="btn ghost full" style="margin-top:14px" data-act="meetLift" data-l="">Done</button></div>`;
}
// Red lights: why it was missed, and the talk about it afterwards
const redLights = mt => LIFTS.flatMap(L => [0, 1, 2].filter(i => mt.res[L][i] === false).map(i => ({ L, i, w: mt.att[L][i], n: optName(i, mt.pick[L][i] ?? 0), tag: mt.why[L][i], msgs: notesFor(L, i) })));
function debriefHTML(mt) {
  const rl = redLights(mt); if (!rl.length) return "";
  return `<h3 class="thhead">Debrief · red lights</h3>${rl.map(({ L, i, w, n, tag, msgs }) => `<div class="card" style="margin-bottom:10px;padding:14px"><div class="row sp wrapr"><span class="row">${liftBadge(L)}<b>${L} ${n} · ${w == null ? "–" : unit() === "lb" ? lb(w) : kg(w)}</b></span>${tag ? `<span class="pill bad">${esc(tag)}</span>` : ""}</div>
    ${msgs.length ? `<div class="thread" style="margin-top:10px">${msgs.map(c => { const mine = c.author_id === S.me.id; return `<div class="bub${mine ? " me" : ""}"><div class="who">${esc(nameOf(c.author_id))} · ${ago(c.created_at)}</div><p>${esc(c.body)}</p></div>`; }).join("")}</div>` : ""}
    ${tag || msgs.length ? `<form class="row" style="gap:8px;margin-top:10px" data-why="${L},${i}"><input data-draft maxlength="1000" autocomplete="off" placeholder="Reply…" aria-label="Reply about ${L} ${n}" style="min-height:44px"><button class="btn" style="min-height:44px;flex:none">Send</button></form>` : `<button type="button" class="btn ghost full" style="margin-top:10px" data-act="askWhy" data-l="${L}" data-i="${i}">Why was this lift red lighted?</button>`}</div>`).join("")}`;
}
function askWhy(L, i) {
  const mt = thisMeet(), r = redLights(mt).find(x => x.L === L && x.i === i); if (!r) return; let tag = r.tag;
  $("askIn").innerHTML = `<div class="row sp">${`<span class="lights red" aria-hidden="true"><i></i><i></i><i></i></span>`}<span class="small muted">${L} · ${r.n} · ${r.w == null ? "–" : unit() === "lb" ? lb(r.w) : kg(r.w)}</span></div>
    <h2 style="margin:10px 0 4px;font-size:20px">Why was this lift red lighted?</h2><p class="small muted" style="margin:0 0 12px">Saved for the debrief ${S.me.role === "coach" ? "with your lifter" : "with your coach"}.</p>
    <form id="whyF"><div class="chips" id="whyT">${WHY[L].map(t => `<button type="button" class="chip" data-t="${esc(t)}" aria-pressed="${t === tag}">${esc(t)}</button>`).join("")}</div>
    <textarea id="whyX" maxlength="1000" rows="2" style="margin-top:12px" placeholder="What happened?" aria-label="What happened"></textarea><p class="err" id="whyE" aria-live="polite" style="margin:4px 0"></p><button class="btn full">Send</button></form><button type="button" class="link small" style="width:100%" data-act="whyLater">Answer later</button>`;
  $("ask").hidden = false;
  $("whyT").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; tag = tag === b.dataset.t ? "" : b.dataset.t; $("whyT").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.t === tag)); };
  $("whyF").onsubmit = async e => { e.preventDefault(); const t = $("whyX").value.trim(), btn = e.target.querySelector(".btn.full"); if (!tag && !t) return $("whyE").textContent = "Tap a reason or type what happened.";
    btn.disabled = true; try { await saveWhy(L, i, t, tag); $("ask").hidden = true; drawMeet(); toast("Saved for the debrief"); } catch (er) { $("whyE").textContent = "Couldn't save. Check your connection."; btn.disabled = false; } };
}
async function saveWhy(L, i, t, tag) {
  const id = S.mt.id, meet_date = S.meetDate;
  if (tag != null && tag !== thisMeet().why[L][i]) await saveMeet(mt => { mt.why[L][i] = tag; });
  if (t) { const { error } = await sb.from("meet_notes").insert({ athlete_id: id, author_id: S.me.id, meet_date, lift: L, attempt: i, body: t }); if (error) throw error; const n = await loadMeetNotes(id); if (S.mt?.id === id) S.meetNotes = n; }
}
// Lifter and coach can both edit. Every save starts from the newest saved copy, makes only its own change, and tries again if the other person saved in between. Saves run one after another.
function changePlan(change) { const id = S.mt.id; S.meetBusy = (S.meetBusy || 0) + 1; const run = (S.meetQ || Promise.resolve()).catch(() => {}).then(() => changePlanNow(id, change)).finally(() => { S.meetBusy--; }); S.meetQ = run; return run; }
async function changePlanNow(id, change) {
  for (let i = 0; i < 6; i++) {
    const p = await loadPlan(id, true), data = JSON.parse(JSON.stringify(p.data || {}));
    if (!data.meets || typeof data.meets !== "object") data.meets = {}; for (const { date, ...x } of meetsOf(p)) if (!data.meets[date]) data.meets[date] = x; delete data.plan; delete data.results;
    change(data, p);
    const { data: saved, error } = p._new ? await sb.from("meet_plans").insert({ athlete_id: id, data }).select().maybeSingle() : await sb.from("meet_plans").update({ data }).eq("athlete_id", id).eq("updated_at", p.updated_at).select().maybeSingle();
    if (error && error.code !== "23505") throw error;
    if (saved) { if (S.mt?.id === id) S.plan = saved; return; }
  }
  throw new Error("Couldn't save that change. Try again.");
}
function saveMeet(change) { const date = S.meetDate, name = meetName(date); return changePlan(d => { const mt = cleanMeet(d.meets[date] || { name }); change(mt); d.meets[date] = mt; }); }
const saveKit = change => changePlan((d, p) => { d.kit = change(kitOf(p)); });
const saveOpt = (L, i, j, v) => saveMeet(mt => { mt.opt[L][i][j] = v; if (mt.pick[L][i] === j) { mt.att[L][i] = v; if (v == null) mt.res[L][i] = null; } });
const pickAttempt = (L, i, j) => saveMeet(mt => { if (mt.opt[L][i][j] == null) return; mt.pick[L][i] = j; mt.att[L][i] = mt.opt[L][i][j]; });
const suggestedReps = (j, n) => j === 0 ? "8" : j >= n - 2 ? "1" : ["5", "4", "3", "2"][Math.min(j - 1, 3)];
const setResult = (L, i, v) => saveMeet(mt => { if (mt.att[L][i] != null) mt.res[L][i] = v; });
const newRow = (w, reps) => ({ id: Math.random().toString(36).slice(2, 10), w, reps, belt: false });
// After typing: refresh once nobody is typing any more, so the next box never loses focus
const softDraw = () => setTimeout(() => { const box = $("mdBox"), el = document.activeElement; if (!box || !S.mt || S.meetBusy || (box.contains(el) && el.matches("input,textarea")) || [...box.querySelectorAll("[data-draft]")].some(x => x.value)) return; drawMeet(); }, 350);
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b || !S.mt) return; const a = b.dataset.act, L = S.meetLift, i = +b.dataset.i, j = +b.dataset.j, id = b.dataset.id;
  try {
    if (a === "meetLift") { S.meetLift = LIFTS.includes(b.dataset.l) ? b.dataset.l : null; drawMeet(); meetTop(); }
    else if (a === "meetGo") { S.meetDate = b.dataset.d; drawMeet(); meetTop(); }
    else if (a === "kitEdit") { S.kitEdit = !S.kitEdit; drawMeet(); }
    else if (a === "kitDel") { b.disabled = true; await saveKit(k => k.filter(x => x.n !== b.dataset.n)); drawMeet(); }
    else if (a === "recTog") { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); await saveMeet(mt => { mt.rec[L][i][j] = on; }); }
    else if (a === "attPick") { await S.meetQ?.catch(() => {}); if (thisMeet().opt[L][i][j] == null) return toast("Type a weight for " + optName(i, j) + " first"); await pickAttempt(L, i, j); drawMeet(); }
    else if (a === "attRes") { await S.meetQ?.catch(() => {}); if (thisMeet().att[L][i] == null) return toast("Type the weight first"); const v = b.getAttribute("aria-pressed") === "true" ? null : b.dataset.v === "1";
      const at = S.mt.id; await setResult(L, i, v); if (S.mt?.id !== at || !$("mdBox")) return; drawMeet(); if (v === false && S.meetLift === L && !thisMeet().why[L][i] && !notesFor(L, i).length) askWhy(L, i); }
    else if (a === "wuAdd") { b.disabled = true; await saveMeet(mt => { if (mt.wu[L].length < 12) mt.wu[L].push(newRow(null, "")); }); drawMeet(); const w = document.querySelectorAll('#mdBox [data-f="w"]'); w[w.length - 1]?.focus(); }
    else if (a === "wuFill") { b.disabled = true; await saveMeet(mt => { const w = warmups(mt.opt[L][0][0]); if (!mt.wu[L].length) mt.wu[L] = w.map((x, k) => newRow(x, suggestedReps(k, w.length))); }); drawMeet(); }
    else if (a === "wuDel") { b.disabled = true; await saveMeet(mt => { mt.wu[L] = mt.wu[L].filter(r => r.id !== id); }); drawMeet(); }
    else if (a === "wuBelt") { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); await saveMeet(mt => { const r = mt.wu[L].find(x => x.id === id); if (r) r.belt = on; }); }
    else if (a === "askWhy") askWhy(b.dataset.l, i);
    else if (a === "whyLater") $("ask").hidden = true;
  } catch (er) { fail(er); drawMeet(); }
});
document.addEventListener("input", e => { const t = e.target; if (t.matches("[data-opt],[data-f=w]")) { const c = t.parentElement.querySelector(".conv"); if (c) c.textContent = otherUnit(toKg(num(t.value))); } });
document.addEventListener("change", async e => {
  const t = e.target; if (!S.mt || !$("mdBox")?.contains(t)) return; const L = S.meetLift;
  const read = () => { if (!t.value.trim()) return null; const v = numN(toKg(num(t.value))); if (v == null) { toast("Type a weight up to 1000 kg"); return undefined; } return v; };
  try {
    if (t.matches("[data-kit]")) { const n = t.dataset.kit, on = t.checked; return await saveKit(k => { const x = k.find(y => y.n === n); if (x) x.on = on; return k; }); }
    if (t.id === "mdDate") { if (t.value) { S.meetDate = t.value; t.blur(); drawMeet(); } return; }
    if (t.matches("[data-opt]")) { const [i, j] = t.dataset.opt.split(",").map(Number), v = read(); if (v === undefined) { t.dataset.bad = 1; return drawMeet(); } await saveOpt(L, i, j, v); }
    else if (t.matches("[data-wu]")) { const id = t.dataset.wu, f = t.dataset.f, v = f === "w" ? read() : t.value.trim().slice(0, 40); if (v === undefined) { t.dataset.bad = 1; return drawMeet(); } await saveMeet(mt => { const r = mt.wu[L].find(x => x.id === id); if (r) r[f] = v; }); }
    else if (t.id === "mdNote") { const v = t.value.trim().slice(0, 1000); await saveMeet(mt => { mt.note[L] = v; }); }
    else if (t.id === "mdName") { const v = t.value.trim().slice(0, 80); await saveMeet(mt => { mt.name = v; }); }
    else if (t.id === "mdDiv") { const v = t.value.trim().slice(0, 40); await saveMeet(mt => { mt.div = v; }); }
    else return;
    softDraw();
  } catch (er) { fail(er); }
});
document.addEventListener("submit", async e => {
  const f = e.target; if (!S.mt) return;
  if (f.id === "kitAdd") { e.preventDefault(); const n = $("kitNew").value.trim().slice(0, 40); if (!n) return; if (kitOf(S.plan).some(x => x.n.toLowerCase() === n.toLowerCase())) return toast("That's already on the list"); if (kitOf(S.plan).length >= 60) return toast("That's a full list");
    f.querySelector("button").disabled = true; try { await saveKit(k => k.some(x => x.n === n) ? k : [...k, { n, on: false }]); $("kitNew").value = ""; drawMeet(); $("kitNew")?.focus(); } catch (er) { fail(er); f.querySelector("button").disabled = false; } }
  else if (f.dataset.why) { e.preventDefault(); const [L, i] = f.dataset.why.split(","), t = f.querySelector("input").value.trim(), btn = f.querySelector("button"); if (!t) return;
    btn.disabled = true; try { await saveWhy(L, +i, t, null); const x = document.querySelector(`#mdBox form[data-why="${L},${i}"] input`); if (x) x.value = ""; drawMeet(); } catch (er) { fail(er); btn.disabled = false; } }
});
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
    ${mine ? `<form id="bwf" class="row" style="gap:6px"><input id="bwIn" inputmode="decimal" placeholder="kg" style="width:84px" aria-label="Today's bodyweight in kg"><button class="btn" style="min-height:50px;padding:0 14px;flex:none">Log</button></form>` : ""}</div>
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
    <input id="iOther" maxlength="80" placeholder="Exercise, e.g. Pause squat" hidden style="margin-top:8px" aria-label="Exercise name">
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
    else if (a === "clip") { const i = b.dataset.i; await showClip(i === "prev" ? S.viewer.i - 1 : i === "next" ? S.viewer.i + 1 : +i, { play: true }); }
    else if (a === "seek") { const i = Math.min(+b.dataset.i || 0, (S.viewer?.clips.length || 1) - 1), v = S.viewer && S.viewer.i !== i ? await showClip(i) : vidEl(); if (v) { if (v.readyState < 1) await new Promise(r => { v.addEventListener("loadedmetadata", r, { once: true }); v.addEventListener("error", r, { once: true }); setTimeout(r, 6000); }); v.currentTime = +b.dataset.t; v.pause(); v.scrollIntoView({ block: "center", behavior: "smooth" }); } }
    else if (a === "vdraw") startDraw();
    else if (a === "dcolor") { if (S.draw) S.draw.color = b.dataset.c; b.parentElement.querySelectorAll("[data-act=dcolor]").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    else if (a === "dundo") { S.draw?.strokes.pop(); S.draw?.redraw(); }
    else if (a === "dcancel") endDraw();
    else if (a === "dsend") { b.disabled = true; b.innerHTML = '<span class="spin"></span>'; await sendDrawing(); }
    else if (a === "vcompare") await compareSheet(b.dataset.id);
    else if (a === "compareWith") await compareWith(+b.dataset.i);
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
    else if (a === "meetDay") await meetDay(b.dataset.id);
    else if (a === "closeMeet") close();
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
    else if (a === "joinCoach") { const code = cleanCode($("jcCode").value); if (!code) return; const { data: cd, error } = await sb.rpc("join_as_coach", { code }); if (error) { $("jcErr").textContent = error.message; return; } if (!cd) { $("jcErr").textContent = "That coach code doesn't match a team."; return; } toast("Request sent. The head coach needs to approve you"); await boot(S.session); }
  } catch (er) { fail(er); b.disabled = false; }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.id === "logoIn" && t.files[0]) { const f = t.files[0]; if (f.size > 2 * 1048576) return toast("Logo must be under 2 MB");
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast("Use a PNG, JPG or WebP image");
    try { const path = `${S.team.id}/logo-${Date.now()}.png`;
      await uploadClip(path, await cleanLogo(f), () => {}, "brand"); const { error } = await sb.from("teams").update({ logo_path: path }).eq("id", S.team.id); if (error) throw error; S.team.logo_path = path; rTeam(); toast("Logo updated"); } catch (er) { fail(er); } }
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
// Opens the exact Gumroad page with the "Cancel membership" button; without a saved subscription id, their Gumroad library.
const cancelLink = () => S.team?.gumroad_subscription_id ? `https://app.gumroad.com/subscriptions/${encodeURIComponent(S.team.gumroad_subscription_id)}/manage` : "https://app.gumroad.com/library";
const paying = () => !!S.isHead && !!S.team?.license_key && ["active", "payment_failed"].includes(S.team.license_status);
const cancelBtn = () => `<a class="btn ghost full" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:10px" href="${esc(cancelLink())}" target="_blank" rel="noopener" data-paylink="1">Cancel my plan</a>`;
// Lifters past the plan's limit (joined last) are paused. The database decides this too; here it's for showing it.
const offPlan = () => { if (!S.team || S.team.comp) return new Set(); return new Set([...S.members].sort((a, b) => (a.seq || 0) - (b.seq || 0)).slice(S.team.plan_limit || 3).map(m => m.athlete_id)); };
const offPill = `<span class="pill bad">Not on current plan</span>`;
const teamFull = () => S.team && !S.team.comp && S.members.length >= (S.team.plan_limit || 3);
function planCardHTML() {
  const t = S.team; if (!t) return ""; const n = S.members.length, lim = t.plan_limit || 3;
  if (t.comp) return `<div class="card"><div class="row sp"><b>Free for life</b><span class="pill ok">Unlimited lifters</span></div><p class="small muted" style="margin:6px 0 0">${n} lifter${n === 1 ? "" : "s"} on the team. No payment needed.</p></div>`;
  const st = t.license_status, paid = t.license_key && lim > 3, pct = Math.min(100, n / lim * 100);
  return `<div class="card"><div class="row sp"><b>${paid ? esc(t.license_tier || `Up to ${lim} lifters`) : "Free plan"}</b><span class="pill ${n >= lim ? "bad" : n >= lim - 1 ? "warn" : "ok"}">${n} / ${lim} lifters</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:${pct}%"></i></div>
    ${t.extra_license_key && S.isHead ? `<p class="small bad" style="margin:8px 0 0"><b>You're paying for WhiteLight twice.</b> You have two active subscriptions. Cancel one in your Gumroad library (it shows under your purchases) so you're only charged once. Your team keeps the bigger plan either way.</p>` : ""}
    ${st === "cancelling" ? `<p class="small warn" style="margin:8px 0 0">Your membership is cancelled and ends at the end of this billing month.${n > 3 ? " After that only the 3 lifters who joined first are covered." : ""}</p>` : ""}
    ${st === "payment_failed" ? `<p class="small warn" style="margin:8px 0 0">Your last payment failed. Update your card on Gumroad to keep your plan.</p>` : ""}
    ${st === "ended" || st === "invalid" ? `<p class="small bad" style="margin:8px 0 0">Your paid plan has ended, so the team is back to 3 lifters.</p>` : ""}
    ${n > lim ? `<p class="small bad" style="margin:8px 0 0"><b>${n - lim} lifter${n - lim > 1 ? "s aren't" : " isn't"} on your current plan.</b> They can't use the team until you upgrade. The ${lim} who joined first are covered.</p>` : ""}
    ${S.isHead ? `${!paid || n >= lim - 1 ? `<div class="tiers">${TIERS.map(([l, p]) => `<div class="tier${l === lim ? " on" : ""}"><b>${l}</b><span class="small muted">lifters</span><span class="pr">$${p}<small>/mo</small></span></div>`).join("")}</div>
      <a class="btn full" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:10px" href="${buyLink()}" target="_blank" rel="noopener" data-paylink="1">${paid ? "Change plan on Gumroad" : "Upgrade on Gumroad"}</a>
      <p class="small muted" style="margin:8px 0 0">Your team unlocks by itself a few seconds after you pay. Come back to WhiteLight and it updates.</p>` : ""}
      ${paying() ? `${cancelBtn()}<p class="small muted" style="margin:8px 0 0">Opens your membership on Gumroad. Tap Cancel membership there and you won't be charged again. Your team keeps the plan until the end of the month you already paid for. After that it covers the 3 lifters who joined first.</p>` : ""}
      <details class="lic" style="margin-top:10px"><summary class="small muted">Have a licence key instead?</summary>
      <form id="licF" class="row" style="gap:8px;margin-top:8px"><input id="licK" placeholder="${paid ? "Replace licence key" : "Paste your licence key"}" autocapitalize="characters" autocomplete="off" aria-label="Licence key"><button class="btn ghost" style="min-height:50px;padding:0 14px">Activate</button></form>
      <p class="err" id="licE" aria-live="polite"></p></details>
      <p class="small dim" style="margin:4px 0 0">Free for a coach and 3 lifters. Paid plans renew every month until you cancel. Cancel any time.</p>`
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

// ---------- v1.99.3: Plate Math (gym inventory, kg / lb / mixed, reverse, warm-up), max calculator, share picture; v1.97: rest timer, PR card, Needs you, export ----------
const PL = { kg: [[25, "#d4242c"], [20, "#2563eb"], [15, "#f2c230"], [10, "#16a34a"], [5, "#e4e4e7"], [2.5, "#1a1a1a"], [1.25, "#c9c9cf"], [0.5, "#c9c9cf"]],
  lb: [[45, "#2563eb"], [35, "#f2c230"], [25, "#16a34a"], [10, "#e4e4e7"], [5, "#1a1a1a"], [2.5, "#c9c9cf"]] };
const BARS = { kg: [20, 15, 25], lb: [45, 35, 55] }, LIGHT = ["#f2c230", "#e4e4e7", "#c9c9cf"], MAX_KG = 1000, MAX_PAIRS = 10;
const inKg = (w, u) => u === "lb" ? w / LB : w;
// Saved on this phone: plate system, bar, collars, and what the gym has. inv holds pairs per size (missing = plenty, 0 = none); extra holds sizes the person added.
function barCfg() {
  const c = lsGet("wl-bar", null) || {}, sys = ["kg", "lb", "mix"].includes(c.sys) ? c.sys : unit(), nums = a => Array.isArray(a) ? a.filter(x => typeof x === "number" && x > 0 && x <= 100) : [];
  const bars = {}, inv = {}, extra = {};
  for (const u of ["kg", "lb"]) { const b = nums(c.bars?.[u]).filter(x => BARS[u].includes(x)); bars[u] = b.length ? b : BARS[u].slice(0, 2); inv[u] = c.inv?.[u] && typeof c.inv[u] === "object" ? { ...c.inv[u] } : {}; extra[u] = nums(c.extra?.[u]); }
  const barU = sys === "mix" ? (c.barU === "lb" ? "lb" : "kg") : sys;
  return { sys, barU, bar: bars[barU].includes(c.bar) ? c.bar : bars[barU][0], col: c.col ?? true, bars, inv, extra };
}
const setBarCfg = c => lsSet("wl-bar", c);
const gymPlates = (u, c) => PL[u].map(([w, col]) => ({ w, u, c: col })).concat(c.extra[u].map(w => ({ w, u, c: "#52525b", own: true }))).map(p => ({ ...p, kg: inKg(p.w, u), n: Number.isInteger(c.inv[u][p.w]) && c.inv[u][p.w] >= 0 ? Math.min(MAX_PAIRS, c.inv[u][p.w]) : null })).sort((a, b) => b.kg - a.kg);
const havePlates = c => (c.sys === "mix" ? ["kg", "lb"] : [c.sys]).flatMap(u => gymPlates(u, c)).filter(p => p.n !== 0).sort((a, b) => b.kg - a.kg);
// Fewest plates that reach `want` per side with the plates there are. Without an exact match: the closest weight below it. tol lets mixed kg and lb plates count as a match when they are this close.
function pickPlates(want, ps, val, step, tol) {
  const q = v => Math.round(v / step), N = Math.floor((want + tol) / step + 1e-6), INF = 9999; if (N < 1) return [];
  const best = new Uint16Array(N + 1).fill(INF), chunks = []; best[0] = 0;
  for (const p of ps) { const w = q(val(p)); if (w < 1) continue; let left = Math.min(p.n ?? 40, Math.floor(N / w));
    for (let k = 1; left > 0; k *= 2) { const n = Math.min(k, left), W = n * w, took = new Uint8Array(N + 1); left -= n;
      for (let s = N; s >= W; s--) if (best[s - W] + n < best[s]) { best[s] = best[s - W] + n; took[s] = 1; }
      chunks.push({ p, n, W, took }); } }
  let at = -1; const lo = Math.max(0, Math.ceil((want - tol) / step - 1e-6)), mid = want / step;
  if (tol) for (let s = lo; s <= N; s++) if (best[s] < INF && (at < 0 || best[s] < best[at] || (best[s] === best[at] && Math.abs(s - mid) < Math.abs(at - mid)))) at = s;
  if (at < 0) for (let s = Math.min(N, Math.floor(mid + 1e-6)); s >= 0; s--) if (best[s] < INF) { at = s; break; }
  const out = []; for (let i = chunks.length - 1; i >= 0; i--) { const c = chunks[i]; if (c.took[at]) { for (let k = 0; k < c.n; k++) out.push(c.p); at -= c.W; } }
  return out.sort((a, b) => b.kg - a.kg);
}
// Plates for each side, for a total given in kg. Works in the plate system's own unit (mixed works in kg).
function loadBar(totalKg, cfg = barCfg()) {
  if (totalKg == null || !(totalKg > 0) || totalKg > MAX_KG) return null;
  const sys = cfg.sys, u = sys === "lb" ? "lb" : "kg", target = u === "lb" ? Math.round(totalKg * LB * 2) / 2 : totalKg, col = sys === "kg" && cfg.col ? 2.5 : 0;
  const bar = cfg.barU === u ? cfg.bar : inKg(cfg.bar, "lb"), val = p => p.u === u ? p.w : p.kg, side = (target - bar - col * 2) / 2, base = { sys, u, target, bar: cfg.bar, barU: cfg.barU, barW: bar, col };
  if (side < 0) return { ...base, plates: [], made: Math.round((bar + col * 2) * 100) / 100, under: side < -0.01 };
  const ps = havePlates(cfg); let plates = [], left = side;
  if (sys !== "mix") for (const p of ps) for (let k = 0; left >= p.w - 1e-6 && k < (p.n ?? 999); k++) { plates.push(p); left -= p.w; }
  if (sys === "mix") plates = pickPlates(side, ps, val, 0.01, 0.25);
  else if (left > 1e-6) { const alt = pickPlates(side, ps, val, 0.05, 0), sum = a => a.reduce((x, p) => x + p.w, 0); if (sum(alt) > sum(plates) + 1e-6) plates = alt; }
  const made = Math.round((bar + col * 2 + plates.reduce((a, p) => a + val(p), 0) * 2) * 100) / 100, off = Math.round((target - made) * 100) / 100;
  return { ...base, plates, made, off };
}
const plR = p => p.w / (p.u === "lb" ? 45 : 25);
const plH = p => { const r = plR(p); return r >= 0.78 ? 1 : r >= 0.56 ? 0.86 : r >= 0.38 ? 0.7 : r >= 0.2 ? 0.54 : r >= 0.1 ? 0.42 : 0.32; };
const plW = p => { const r = plR(p); return r >= 0.38 ? 1 : r >= 0.1 ? 0.68 : 0.48; };
const fmtP = w => String(Math.round(w * 100) / 100);
const plName = (p, sys) => fmtP(p.w) + (sys === "mix" ? " " + p.u : "");
const groupP = ps => { const g = []; for (const p of ps) { const l = g.at(-1); if (l && l.w === p.w && l.u === p.u) l.n++; else g.push({ ...p, n: 1 }); } return g; };
const dotCSS = c => `background:${c}${c === "#1a1a1a" ? ";border:1px solid #55555e" : ""}`;
// One sleeve of the bar, inside plate next to the collar stop. mirror draws the left side.
function sleeveSVG(r, x0, H, pw, dir, lab) {
  let s = "", x = x0; const cy = H / 2, gap = 2;
  const put = (w, h, fill, extra = "") => { const xx = dir > 0 ? x : x - w; s += `<rect x="${xx.toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, w / 3).toFixed(1)}" fill="${fill}" ${extra}/>`; const mid = xx + w / 2; x += dir * (w + gap); return mid; };
  put(pw * 0.5, H * 0.26, "#a1a1aa");
  for (const p of r.plates) { const w = pw * plW(p), h = H * 0.9 * plH(p), dark = p.c === "#1a1a1a";
    const mid = put(w, h, p.c, dark ? 'stroke="#4a4a52"' : "");
    if (lab && w >= pw * 0.6) s += `<text x="${mid.toFixed(1)}" y="${(cy + 4.5).toFixed(1)}" text-anchor="middle" font-size="${Math.round(pw * 0.48)}" font-weight="800" fill="${LIGHT.includes(p.c) ? "#0b0b0c" : "#fff"}">${fmtP(p.w)}</text>`; }
  if (r.col) { put(pw * 0.6, H * 0.34, "#d1d1d6"); }
  return s;
}
function barSVG(r, { w = 340, h = 150, both = false, lab = true } = {}) {
  const room = both ? w * 0.34 : w * 0.86, need = r.plates.reduce((a, p) => a + plW(p), 1.1), pw = Math.min(both ? w / 24 : Math.min(28, w / 12), (room - (r.plates.length + 2) * 2) / need), cy = h / 2;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block" aria-hidden="true"><rect x="0" y="${cy - 5}" width="${w}" height="10" rx="3" fill="#8a8a93"/><rect x="0" y="${cy - 5}" width="${w}" height="3" fill="#b5b5bd"/>`;
  if (both) { s += `<rect x="${w * 0.4}" y="${cy - 9}" width="${w * 0.2}" height="18" rx="4" fill="#6b6b73"/>`; s += sleeveSVG(r, w * 0.36, h, pw, -1, lab) + sleeveSVG(r, w * 0.64, h, pw, 1, lab); }
  else s += sleeveSVG(r, w * 0.12, h, pw, 1, lab);
  return s + "</svg>";
}
// The big one-sided bar on the Plate Math tab: plates numbered in loading order.
function bigBarSVG(r) {
  const H = 300, cy = 150, steel = `fill="url(#stl)"`; let x = 52, n = 0;
  const wide = r.plates.reduce((a, p) => a + 26 * plW(p) + 3, 0), k = Math.min(1, 232 / (wide || 1));
  let s = `<svg viewBox="0 0 340 ${H}" width="100%" style="display:block" role="img" aria-label="One side of the bar: ${esc(perSideText(r))}"><defs><linearGradient id="stl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4d4d8"/><stop offset=".45" stop-color="#a1a1aa"/><stop offset="1" stop-color="#63636b"/></linearGradient></defs>
    <rect x="0" y="${cy - 9}" width="26" height="18" ${steel}/><rect x="48" y="${cy - 14}" width="276" height="28" rx="4" ${steel}/><rect x="24" y="${cy - 21}" width="26" height="42" rx="4" ${steel}/><text x="37" y="${cy + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0b0b0c">${fmtP(r.bar)}</text>`;
  for (const p of r.plates) { const w = 26 * plW(p) * k, h = 284 * plH(p), ink = LIGHT.includes(p.c) ? "#0b0b0c" : "#fff", mid = (x + w / 2).toFixed(1), t = fmtP(p.w), fs = Math.min(14, w * 1.5 / Math.max(2, t.length)); n++;
    s += `<rect x="${x.toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, w / 3).toFixed(1)}" fill="${p.c}" stroke="${p.c === "#1a1a1a" ? "#55555e" : "rgba(255,255,255,.16)"}"/>`;
    if (w >= 9) s += `<text x="${mid}" y="${cy + 5}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="800" fill="${ink}">${t}</text><text x="${mid}" y="${(cy - h / 2 + 15).toFixed(1)}" text-anchor="middle" font-size="${Math.min(10, w * 0.6).toFixed(1)}" font-weight="800" fill="${ink}" opacity=".85">${n}</text>${r.sys === "mix" ? `<text x="${mid}" y="${(cy + h / 2 - 8).toFixed(1)}" text-anchor="middle" font-size="${Math.min(9, w * 0.5).toFixed(1)}" font-weight="700" fill="${ink}" opacity=".85">${p.u}</text>` : ""}`;
    x += w + 3 * k; }
  if (r.col) s += `<rect x="${x + 1}" y="${cy - 26}" width="20" height="52" rx="5" fill="#d1d1d6"/><rect x="${x + 23}" y="${cy - 26}" width="14" height="52" rx="5" fill="#a1a1aa"/><rect x="${x + 14}" y="${cy - 42}" width="6" height="17" rx="2" fill="#a1a1aa"/><rect x="${x + 2}" y="${cy - 45}" width="30" height="6" rx="3" fill="#d1d1d6"/>`;
  else if (r.plates.length) s += `<path d="M${x + 2} ${cy - 20}v40M${x + 7} ${cy - 20}v40M${x + 12} ${cy - 20}v40" stroke="#8a8a93" stroke-width="3" stroke-linecap="round"/>`;
  return s + "</svg>";
}
const perSideText = r => r.plates.length ? r.plates.map(p => plName(p, r.sys)).join(" · ") : "Just the bar";
const warnHTML = r => r.under ? `<p class="small warn" style="margin:8px 0 0">That's less than the bar${r.col ? " and collars" : ""} (${fmtP(r.made)} ${r.u}).</p>`
  : !r.off ? "" : r.sys === "mix" && Math.abs(r.off) <= 0.51 ? `<p class="small muted" style="margin:8px 0 0">With kg and lb plates together it comes to ${fmtP(r.made)} kg.</p>`
  : `<p class="small warn" style="margin:8px 0 0">You can't make ${fmtP(r.target)} ${r.u} with your gym's plates. The closest under it is ${fmtP(r.made)} ${r.u}.</p>`;
const sumText = r => `Bar ${fmtP(r.bar)}${r.barU !== r.u ? " " + r.barU : ""}${r.col ? " + collars " + fmtP(r.col * 2) : ""} + plates ${fmtP(Math.max(0, r.made - r.barW - r.col * 2))}`;
const barBtns = c => (c.sys === "mix" ? ["kg", "lb"] : [c.sys]).flatMap(u => c.bars[u].map(v => `<button type="button" class="pseg" data-act="pcBar" data-v="${v}" data-u="${u}" aria-pressed="${c.bar === v && c.barU === u}">Bar ${v} ${u}</button>`)).join("");
function plateBodyHTML(r) {
  if (!r) return `<p class="small muted">Type a weight up to ${MAX_KG} kg to see how to load it.</p>`;
  const c = barCfg();
  return `<div class="pbar">${barSVG(r)}</div>${warnHTML(r)}
    <div class="phd">Each side, inside to out</div>
    <div class="pchips">${r.plates.length ? groupP(r.plates).map(p => `<span class="pchip"><i style="${dotCSS(p.c)}"></i>${plName(p, r.sys)} × ${p.n}</span>`).join("") : `<span class="small muted">No plates. Just the bar.</span>`}${r.col ? `<span class="pchip"><i style="background:#d1d1d6"></i>Collar 2.5</span>` : ""}</div>
    <div class="phd">Setup</div>
    <div class="pchips">${barBtns(c)}
      ${c.sys === "kg" ? `<button type="button" class="pseg" data-act="pcCol" aria-pressed="${!!c.col}">Competition collars</button>` : ""}
      ${[["kg", "kg plates"], ["lb", "lb plates"], ["mix", "Mixed"]].map(([k, l]) => `<button type="button" class="pseg" data-act="pcSys" data-v="${k}" aria-pressed="${c.sys === k}">${l}</button>`).join("")}</div>
    <div class="row sp small" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><span class="muted">${sumText(r)}</span><b>= ${fmtP(r.made)} ${r.u}</b></div>`;
}
const miniPlateHTML = r => !r ? "" : `<button type="button" class="pmini" data-act="pcToggle"><span class="pmb">${barSVG(r, { w: 150, h: 40, lab: false })}</span><span style="flex:1;min-width:0;text-align:left"><b>${perSideText(r)}</b><br><span class="small muted">each side${r.off ? " · closest " + fmtP(r.made) + " " + r.u : ""}</span></span><span class="dim">${S.pcOpen ? "⌃" : "›"}</span></button>`;
function updateLogPlates() {
  const el = $("lPlate"); if (!el) return; const v = num($("lW")?.value), r = v == null ? null : loadBar(toKg(v));
  el.innerHTML = miniPlateHTML(r) + (S.pcOpen && r ? `<div class="pfull">${plateBodyHTML(r)}</div>` : "");
}

// The Plate Math tab. Weights are typed in lb with lb plates, kg with kg plates, and in the person's own unit with mixed plates.
const pmUnit = () => { const s = barCfg().sys; return s === "mix" ? unit() : s; };
const pmShow = v => v == null ? "" : pmUnit() === "lb" ? r1(v * LB) : fmtP(v);
const pmKg = v => v == null ? null : pmUnit() === "lb" ? v / LB : v;
const segHTML = (act, opts, cur, key = "v") => `<div class="seg" style="margin:0">${opts.map(([k, l]) => `<button type="button" data-act="${act}" data-${key}="${k}" aria-pressed="${k === cur}">${l}</button>`).join("")}</div>`;
function rPlates() {
  const c = barCfg(), mode = S.pmMode || "load", mx = S.mx = S.mx || { w: "", r: "", rpe: 8 };
  $("cv").innerHTML = `<div class="row sp"><h1 style="margin:4px 0 10px">Plate Math</h1><button class="tb" data-act="gymPlates">My gym's plates</button></div>
    ${segHTML("pmMode", [["load", "Load"], ["rev", "Reverse"], ["warm", "Warm-up"]], mode)}
    <div class="pbar" id="pmBar" style="margin-top:12px;padding:10px 0"></div>
    <div style="margin-top:12px">${segHTML("pcSys", [["kg", "kg"], ["lb", "lb"], ["mix", "Mixed"]], c.sys)}</div>
    ${c.sys === "kg" ? `<button type="button" class="swrow" role="switch" aria-checked="${!!c.col}" data-act="pcCol"><span><b>Competition collars</b><br><span class="small muted">${c.col ? "2.5 kg each side, counted in the total" : "Clips or nothing, counted as 0 kg"}</span></span><i class="swi"></i></button>` : ""}
    ${mode === "rev" ? "" : `<div class="pmin"><button type="button" class="stp" data-act="pmStep" data-d="-1" aria-label="Less weight">−</button><label class="pmbox" for="pmW" style="margin:0"><span class="pmline"><input id="pmW" inputmode="decimal" autocomplete="off" placeholder="0" value="${pmShow(S.pcKg)}" aria-label="Weight in ${pmUnit()}"><span>${pmUnit()}</span></span><span class="small muted" id="pmConv"></span></label><button type="button" class="stp" data-act="pmStep" data-d="1" aria-label="More weight">+</button></div>`}
    <div id="pmOut"></div>
    <div class="pchips" style="margin-top:12px">${barBtns(c)}</div>
    <h2>Max calculator</h2>
    <div class="card"><div class="grid2"><div><label for="mxW" style="margin-top:0">Weight (${unit()})</label><input id="mxW" inputmode="decimal" autocomplete="off" value="${esc(mx.w)}" placeholder="${unit() === "lb" ? "440" : "200"}"></div><div><label for="mxR" style="margin-top:0">Reps</label><input id="mxR" inputmode="numeric" autocomplete="off" value="${esc(mx.r)}" placeholder="5"></div></div>
      <label>RPE</label><div class="chips" id="mxRpe">${RPES.map(r => `<button type="button" class="chip" data-act="mxRpe" data-r="${r}" aria-pressed="${r === mx.rpe}">${r}</button>`).join("")}</div></div>
    <div id="mxOut"></div>`;
  drawPlates(); drawMax();
}
function drawPlates() {
  const el = $("pmOut"); if (!el) return; const c = barCfg(), mode = S.pmMode || "load";
  if (mode === "rev") return drawReverse(c);
  $("pmW").style.width = Math.max(1, Math.min(7, $("pmW").value.length)) + 0.4 + "ch"; // the box is as wide as the number
  const r = loadBar(S.pcKg, c), typed = S.pcKg != null && S.pcKg > 0;
  $("pmBar").innerHTML = bigBarSVG(r || { ...loadBar(0.01, c), plates: [], col: 0 });
  $("pmConv").textContent = !typed ? "Tap and type a weight" : pmUnit() === "lb" ? kg(S.pcKg) : lb(S.pcKg);
  if (!r) { el.innerHTML = typed ? `<p class="small warn">Type a weight up to ${MAX_KG} kg.</p>` : ""; return; }
  if (mode === "warm") { el.innerHTML = warmHTML(r, c); return; }
  el.innerHTML = `${warnHTML(r)}<div class="card" style="margin-top:14px"><b>Each side, in this order</b>
      ${r.plates.length ? groupP(r.plates).map((p, i) => ordRow(i + 1, p.c, `${fmtP(p.w)} ${p.u}`, p.n)).join("") : `<p class="small muted" style="margin:8px 0 0">No plates. Just the bar.</p>`}
      ${r.col ? ordRow(groupP(r.plates).length + 1, "#d1d1d6", "Collar 2.5 kg", 1) : ""}
      <div class="row sp small" style="border-top:1px solid var(--line);margin-top:6px;padding-top:10px"><span class="muted">${sumText(r)}</span><b>= ${fmtP(r.made)} ${r.u}</b></div></div>
    <button class="btn full" style="margin-top:12px" data-act="shareBar">📸 Share this bar</button>`;
}
const ordRow = (i, c, t, n) => `<div class="ord"><span class="n">${i}</span><i style="${dotCSS(c)}"></i><b style="flex:1">${t}</b><span class="cnt">× ${n}</span></div>`;
// Reverse: tap the plates that are on the bar, see the total
function revBar(c) {
  const u = c.sys === "lb" ? "lb" : "kg", col = c.sys === "kg" && c.col ? 2.5 : 0, barW = c.barU === u ? c.bar : inKg(c.bar, "lb"), plates = S.rev = (S.rev || []).filter(p => c.sys === "mix" || p.u === c.sys);
  const made = Math.round((barW + col * 2 + plates.reduce((a, p) => a + (p.u === u ? p.w : p.kg), 0) * 2) * 100) / 100;
  return { sys: c.sys, u, bar: c.bar, barU: c.barU, barW, col, plates, made, target: made, off: 0 };
}
function drawReverse(c) {
  const r = revBar(c), k = inKg(r.made, r.u); $("pmBar").innerHTML = bigBarSVG(r);
  $("pmOut").innerHTML = `<div class="hero" style="margin-top:12px;text-align:center;padding:16px"><div class="small muted" style="font-weight:600">On the bar</div><div class="big" style="font-size:56px;margin-top:4px">${fmtP(r.made)} <span style="font-size:22px">${r.u}</span></div><div class="muted small">${r.u === "lb" ? kg(k) : lb(k)}</div></div>
    <div class="phd">Tap the plates on one side, inside to out</div>
    <div class="pchips">${havePlates(c).map(p => `<button type="button" class="pchip" data-act="revAdd" data-w="${p.w}" data-u="${p.u}"><i style="${dotCSS(p.c)}"></i>${fmtP(p.w)} ${p.u}</button>`).join("")}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" data-act="revUndo" ${r.plates.length ? "" : "disabled"}>Undo last</button><button class="btn ghost" data-act="revClear" ${r.plates.length ? "" : "disabled"}>Clear</button></div>
    ${r.plates.length ? `<button class="btn full" style="margin-top:12px" data-act="shareBar">📸 Share this bar</button>` : ""}`;
}
function warmHTML(r, c) {
  const step = r.u === "lb" ? 5 : 2.5, rows = [], tot = r.made;
  for (const [f, reps] of [[0, 10], [0.4, 5], [0.55, 4], [0.7, 3], [0.8, 2], [0.88, 1], [0.94, 1]]) { const w = f ? Math.round(tot * f / step) * step : r.barW, x = loadBar(inKg(w, r.u), c.col && !f ? { ...c, col: false } : c); if (x && !x.under && x.made < tot && (!rows.length || x.made > rows.at(-1).x.made)) rows.push({ x, reps }); }
  return `<div class="card" style="margin-top:14px"><b>Warm-up to ${fmtP(r.made)} ${r.u}</b>${rows.concat([{ x: r, reps: 0 }]).map(({ x, reps }, i) => `<button type="button" class="ord" data-act="pmLoad" data-kg="${inKg(x.made, x.u)}"><span class="n">${i + 1}</span><span class="cnt" style="width:92px;text-align:left">${fmtP(x.made)} ${x.u}</span><span class="small muted" style="flex:1;text-align:left">${perSideText(x)}</span><span class="small" style="font-weight:700">${reps ? "× " + reps : "Top set"}</span></button>`).join("")}</div><p class="small dim">A starting point. Tap a weight to see it on the bar.</p>`;
}
function drawMax() {
  const el = $("mxOut"); if (!el) return; const m = S.mx, w = num(m.w), reps = parseInt(m.r, 10), k = w > 0 && reps > 0 ? e1rm(toKg(w), reps, m.rpe) : null, u = unit();
  if (!k) { el.innerHTML = w > 0 && reps > 0 ? `<p class="small warn">That's too many reps for a good estimate. Use a set closer to your max.</p>` : ""; return; }
  const step = u === "lb" ? 5 : 2.5, e = u === "lb" ? k * LB : k;
  el.innerHTML = `<div class="hero" style="margin-top:12px;text-align:center"><div class="small muted" style="font-weight:600">Estimated max</div><div class="big" style="margin-top:6px">${r1(e)} <span style="font-size:24px">${u}</span></div><div class="muted">${u === "lb" ? kg(k) : lb(k)}</div></div>
    <div class="phd">Tap one to load it on the bar</div><div class="grid3">${[95, 90, 85, 80, 75, 70].map(p => { const v = Math.round(e * p / 100 / step) * step; const k0 = inKg(v, u), sys = barCfg().sys, load = sys === "lb" ? Math.round(k0 * LB / 5) * 5 / LB : sys === "kg" ? Math.round(k0 / 2.5) * 2.5 : k0; return `<button type="button" class="stat" style="text-align:left" data-act="pmLoad" data-kg="${load}"><div class="l">${p}%</div><div class="v">${r1(v)} ${u}</div></button>`; }).join("")}</div>`;
}
// My gym's plates
function gymSheet(u = S.gymU || (barCfg().sys === "lb" ? "lb" : "kg")) {
  S.gymU = u; const c = barCfg(), top = $("sheet").hidden ? 0 : $("panel").scrollTop;
  open(`<h2 style="margin-top:4px">My gym's plates</h2><p class="small muted" style="margin:-4px 0 12px">Set how many pairs your gym has. Plate Math only uses these.</p>
    ${segHTML("gymU", [["kg", "kg plates"], ["lb", "lb plates"]], u, "u")}
    <div class="card" style="margin-top:12px;padding:4px 14px">${gymPlates(u, c).map(p => `<div class="ord" style="${p.n === 0 ? "opacity:.55" : ""}"><i style="${dotCSS(p.c)}"></i><b style="flex:1">${fmtP(p.w)} ${u}${p.own ? ` <button type="button" class="link small" style="min-height:0;padding:4px" data-act="gymDel" data-w="${p.w}">Remove</button>` : ""}</b><button type="button" class="stp s" data-act="gymN" data-w="${p.w}" data-d="-1" aria-label="Fewer ${fmtP(p.w)} ${u} plates" ${p.n === 0 ? "disabled" : ""}>−</button><span class="gn">${p.n == null ? "Plenty" : p.n ? p.n + (p.n > 1 ? " pairs" : " pair") : "None"}</span><button type="button" class="stp s" data-act="gymN" data-w="${p.w}" data-d="1" aria-label="More ${fmtP(p.w)} ${u} plates" ${p.n == null ? "disabled" : ""}>+</button></div>`).join("")}</div>
    <form id="gymAdd" class="row" style="gap:8px;margin-top:12px"><input id="gymW" inputmode="decimal" placeholder="Another size in ${u}" aria-label="Another plate size in ${u}"><button class="btn" style="flex:none">Add</button></form>
    <div class="phd">Bars at your gym</div><div class="pchips">${BARS[u].map(v => `<button type="button" class="pseg" data-act="gymBar" data-v="${v}" aria-pressed="${c.bars[u].includes(v)}">${v} ${u}</button>`).join("")}</div>
    <p class="small dim">Saved on this phone.</p><button class="btn full" data-act="closeSheet">Done</button>`);
  $("panel").scrollTop = top;
  $("gymAdd").onsubmit = e => { e.preventDefault(); const w = num($("gymW").value), k = barCfg(); if (!(w > 0 && w <= 100) || Math.abs(w * 20 - Math.round(w * 20)) > 1e-6) return toast("Enter a plate size, like 12.5"); if (gymPlates(u, k).some(p => p.w === w)) return toast("That size is already on the list"); if (k.extra[u].length >= 8) return toast("That's enough extra sizes");
    k.extra[u] = [...k.extra[u], w]; setBarCfg(k); gymSheet(u); redrawPlates(); };
}
const redrawPlates = () => { if ($("pmOut")) rPlates(); updateLogPlates(); };

// Pictures for socials, drawn on a 1080x1920 canvas
function storyCanvas() {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d");
  const bg = g.createRadialGradient(540, 340, 40, 540, 340, 1300); bg.addColorStop(0, "#2a2a33"); bg.addColorStop(0.45, "#121216"); bg.addColorStop(1, "#08080a"); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
  return { c, g };
}
const FNT = (wt, px) => `${wt} ${px}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
const svgImage = (svg, w, h) => new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif" `).replace('width="100%" style="display:block"', `width="${w}" height="${h}"`)); });
async function barCard(r) {
  try { await document.fonts?.ready; } catch (e) {}
  const { c, g } = storyCanvas(), rr = (x, y, w, h, k) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, k) : g.rect(x, y, w, h); };
  const ctr = (t, y, font, col = "#fafafa", ls = 0) => { g.font = font; g.fillStyle = col; g.textAlign = "center"; try { g.letterSpacing = ls + "px"; } catch (e) {} g.fillText(t, 540, y, 960); try { g.letterSpacing = "0px"; } catch (e) {} };
  ctr("LOADED ON THE BAR", 290, FNT(700, 32), "#a1a1aa", 10);
  const big = fmtP(r.made), k = inKg(r.made, r.u); let fs = 300; g.font = FNT(800, fs); while (g.measureText(big).width > 740) { fs -= 10; g.font = FNT(800, fs); }
  const bw = g.measureText(big).width; g.font = FNT(800, 96); const uw = g.measureText(r.u).width, x0 = 540 - (bw + 14 + uw) / 2;
  g.textAlign = "left"; g.fillStyle = "#fafafa"; g.font = FNT(800, fs); g.fillText(big, x0, 570); g.fillStyle = "#a1a1aa"; g.font = FNT(800, 96); g.fillText(r.u, x0 + bw + 14, 570);
  ctr(r.u === "lb" ? kg(k) : lb(k), 660, FNT(600, 48), "#a1a1aa");
  g.fillStyle = "rgba(255,255,255,.04)"; g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2; rr(90, 720, 900, 700, 48); g.fill(); g.stroke();
  const img = await svgImage(bigBarSVG(r), 748, 660); if (img) g.drawImage(img, 166, 740, 748, 660);
  ctr(`Each side: ${groupP(r.plates).map(p => `${p.n} × ${plName(p, r.sys)}`).join(", ") || "just the bar"}${r.col ? ", collar" : ""}`, 1494, FNT(700, 34), "#d4d4d8");
  ctr(S.me.full_name || "", 1610, FNT(800, 60)); const d = today();
  ctr([S.membership?.teams?.name || S.team?.name, fmtD(d) + " " + d.slice(0, 4)].filter(Boolean).join(" · "), 1670, FNT(400, 34), "#a1a1aa");
  footerLogo(g, rr); return new Promise(res => c.toBlob(res, "image/png"));
}
function footerLogo(g, rr) {
  const lw = 108, lx = 540 - (lw + 18 + 210) / 2; g.strokeStyle = "#3a3a42"; g.fillStyle = "#0b0b0c"; g.lineWidth = 2; rr(lx, 1770, lw, 40, 20); g.fill(); g.stroke(); g.fillStyle = "#fff"; for (const k of [0, 1, 2]) { g.beginPath(); g.arc(lx + 26 + k * 28, 1790, 10, 0, 7); g.fill(); }
  g.textAlign = "left"; g.font = FNT(800, 44); g.fillStyle = "#fafafa"; g.fillText("WhiteLight", lx + lw + 18, 1806);
}
async function shareImage(blob, name) {
  if (!blob) throw new Error("Couldn't make the picture"); const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const url = URL.createObjectURL(blob);
  open(`<h2 style="margin-top:4px">Your picture</h2><img src="${url}" alt="Picture to share" style="width:100%;border-radius:16px;border:1px solid var(--line)"><a class="btn full" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:12px" href="${url}" download="${esc(name)}">Save image</a><p class="small dim" style="text-align:center">On iPhone, press and hold the picture and choose Save to Photos.</p>`);
}
document.addEventListener("input", e => { const t = e.target; if (t.id === "pmW") { const v = num(t.value); S.pcKg = v == null || v < 0 ? null : pmKg(v); drawPlates(); } else if (t.id === "mxW" || t.id === "mxR") { S.mx[t.id === "mxW" ? "w" : "r"] = t.value; drawMax(); } });
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  try {
    if (a === "pmMode") { S.pmMode = b.dataset.v; rPlates(); }
    else if (a === "pmStep") { const st = pmUnit() === "lb" ? 5 : 2.5, d = +b.dataset.d, c = barCfg(), r0 = loadBar(0.01, c), cur = S.pcKg ? (pmUnit() === "lb" ? S.pcKg * LB : S.pcKg) : null;
      const v = cur == null ? (pmUnit() === "lb" ? inKg(r0.made, r0.u) * LB : inKg(r0.made, r0.u)) : d > 0 ? (Math.floor(cur / st + 1e-3) + 1) * st : (Math.ceil(cur / st - 1e-3) - 1) * st; S.pcKg = pmKg(Math.max(0, Math.min(v, pmUnit() === "lb" ? 2200 : MAX_KG))); $("pmW").value = pmShow(S.pcKg); drawPlates(); }
    else if (a === "pmLoad") { S.pcKg = +b.dataset.kg; S.pmMode = "load"; rPlates(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (a === "mxRpe") { S.mx.rpe = +b.dataset.r; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); drawMax(); }
    else if (a === "revAdd") { const c = barCfg(), p = havePlates(c).find(x => x.w === +b.dataset.w && x.u === b.dataset.u); if (!p) return; S.rev = S.rev || [];
      if (p.n != null && S.rev.filter(x => x.w === p.w && x.u === p.u).length >= p.n) return toast(`Your gym has ${p.n} ${p.n > 1 ? "pairs" : "pair"} of those`); if (S.rev.length >= 25) return toast("That's a full bar"); S.rev.push(p); drawPlates(); }
    else if (a === "revUndo") { S.rev?.pop(); drawPlates(); }
    else if (a === "revClear") { S.rev = []; drawPlates(); }
    else if (a === "gymPlates") gymSheet();
    else if (a === "gymU") gymSheet(b.dataset.u);
    else if (a === "gymN" || a === "gymDel" || a === "gymBar") { const c = barCfg(), u = S.gymU, w = +(b.dataset.w || b.dataset.v);
      if (a === "gymN") { const n = c.inv[u][w] ?? null, v = +b.dataset.d < 0 ? (n == null ? 5 : Math.max(0, n - 1)) : n == null ? null : n >= MAX_PAIRS ? null : n + 1; if (v == null) delete c.inv[u][w]; else c.inv[u][w] = v; }
      else if (a === "gymDel") { c.extra[u] = c.extra[u].filter(x => x !== w); delete c.inv[u][w]; }
      else { const on = c.bars[u].includes(w); if (on && c.bars[u].length === 1) return toast("Keep at least one bar"); c.bars[u] = on ? c.bars[u].filter(x => x !== w) : BARS[u].filter(x => x === w || c.bars[u].includes(x)); }
      setBarCfg(c); gymSheet(u); redrawPlates(); }
    else if (a === "shareBar") { b.disabled = true; const t = b.innerHTML; b.innerHTML = '<span class="spin"></span> Making picture…'; try { await shareBar(); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } } }
  } catch (er) { fail(er); }
});
async function shareBar() {
  const c = barCfg(), r = S.pmMode === "rev" ? revBar(c) : loadBar(S.pcKg, c); if (!r) return;
  await shareImage(await barCard(r), `WhiteLight-${fmtP(r.made)}${r.u}.png`);
}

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
  try { await document.fonts?.ready; } catch (e) {}
  const { c, g } = storyCanvas(), F = FNT;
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
  let r = loadBar(+s.weight_kg); if (r?.off) r = loadBar(+s.weight_kg, { ...barCfg(), inv: { kg: {}, lb: {} } }); // the card shows the real weight, even if this gym is short of plates
  g.fillStyle = "rgba(255,255,255,.04)"; g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2; const rr = (x, y, w, h, k) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, k) : g.rect(x, y, w, h); };
  rr(52, 920, 976, 400, 48); g.fill(); g.stroke();
  if (r) { const img = await svgImage(barSVG(r, { w: 976, h: 400, both: true }), 976, 400); if (img) g.drawImage(img, 52, 920, 976, 400);
    ctr(`Each side: ${perSideText(r)}${r.col ? " + collar" : ""}`, 1384, F(700, 34), "#d4d4d8"); }
  // pills
  const e = e1rm(+s.weight_kg, +s.reps, s.rpe), pills = [`${s.reps} rep${s.reps > 1 ? "s" : ""}`, s.rpe != null ? `RPE ${+s.rpe}` : null, e && s.reps > 1 ? `e1RM ${u === "lb" ? r1(e * LB) + " lb" : r1(e) + " kg"}` : null].filter(Boolean);
  g.font = F(600, 32); const pw = pills.map(p => g.measureText(p).width + 64), tot = pw.reduce((a, b) => a + b, 0) + (pills.length - 1) * 20; let px = 540 - tot / 2;
  pills.forEach((p, i) => { g.fillStyle = "rgba(255,255,255,.04)"; g.strokeStyle = "rgba(255,255,255,.16)"; rr(px, 1448, pw[i], 76, 38); g.fill(); g.stroke(); g.fillStyle = "#fafafa"; g.textAlign = "center"; g.fillText(p, px + pw[i] / 2, 1497); px += pw[i] + 20; });
  const team = S.membership?.teams?.name || S.team?.name || "";
  ctr(s.profiles?.full_name || S.me.full_name || "", 1630, F(800, 60));
  ctr([team, fmtD(s.performed_on) + " " + String(s.performed_on).slice(0, 4)].filter(Boolean).join(" · "), 1690, F(400, 34), "#a1a1aa");
  footerLogo(g, rr);
  ctr("Logged and reviewed on WhiteLight", 1866, F(500, 28), "#71717a");
  return new Promise(res => c.toBlob(res, "image/png"));
}
async function sharePR(id) {
  const s = await loadSet(id); await shareImage(await prCard(s), `WhiteLight-${(mainLift(s.lift) || "lift").toLowerCase()}-${s.performed_on}.png`);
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
    const off = offPlan();
    for (const m of S.members) { if (off.has(m.athlete_id)) continue; const n = m.profiles?.full_name || "Lifter", l = last[m.athlete_id], gap = l ? -daysTo(l) : null;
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
      if (a === "pcBar") { c.bar = +b.dataset.v; c.barU = b.dataset.u; } else if (a === "pcCol") c.col = !c.col; else c.sys = b.dataset.v;
      setBarCfg(c); redrawPlates(); }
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
    else if (a === "eye") { const i = $(b.dataset.for), on = i.type === "password"; i.type = on ? "text" : "password"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Hide password" : "Show password"); }
    else if (a === "forgot") { const email = $("aEmail").value.trim(); if (!email) { $("aErr").textContent = "Type your email above first."; return; }
      let captchaToken; try { captchaToken = await captcha(); } catch (e) { $("aErr").textContent = e.message; return; }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname, ...(captchaToken ? { captchaToken } : {}) }); captchaReset(); if (error) { $("aErr").textContent = authErr(error, "Couldn't send the link."); return; } $("aErr").textContent = ""; toast("Check your email for a reset link"); }
    else if (a === "setup2fa") render2FAEnroll();
    else if (a === "reload") boot(S.session);
    else if (a === "lifterLeave") open(`<h2 style="margin-top:4px">Leave this team?</h2><p class="muted">Your sets stay yours. You can join another coach with their team code. To come back to this team you'd need its code again.</p><div class="grid2"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" data-act="lifterLeaveYes">Leave</button></div>`);
    else if (a === "lifterLeaveYes") { const { error } = await sb.from("team_members").delete().eq("athlete_id", S.me.id); if (error) throw error; close(); await boot(S.session); }
    else if (a === "menu") open(`<h2 style="margin-top:4px">${esc(S.me.full_name)}</h2><p class="muted" style="margin-top:-4px">${esc(S.session.user.email)} · ${S.me.role === "coach" ? "Coach" : "Lifter"}</p>
      <label>Units for entering weights</label><div class="seg"><button data-act="setunit" data-u="kg" aria-pressed="${unit() === "kg"}">Kilograms (kg)</button><button data-act="setunit" data-u="lb" aria-pressed="${unit() === "lb"}">Pounds (lb)</button></div>
      <p class="small dim" style="margin:-6px 0 14px">Weights always show in both, kg first.</p>
      ${S.me.role === "athlete" ? `<label>Rest timer after logging a set</label><div class="seg">${[[0, "Off"], [120, "2:00"], [180, "3:00"], [300, "5:00"]].map(([v, l]) => `<button data-act="restLen" data-v="${v}" aria-pressed="${lsGet("wl-rest", 180) === v}">${l}</button>`).join("")}</div>` : ""}
      <button class="btn ghost full" style="margin-bottom:12px" data-act="exportCSV">⬇︎ Export sets (CSV)</button>
      <div class="list">${S.me.role === "coach" ? `<div class="small muted" style="text-align:center">🔐 Two-factor sign-in is on for your coach account</div>` : ""}${pushState() === "granted" ? `<div class="small muted" style="text-align:center">🔔 Notifications are on for this phone</div>` : `<button class="btn full" data-act="enablePush">🔔 Turn on notifications</button>`}<button class="btn ghost full" data-act="editprofile">Edit my details</button><button class="btn ghost full" data-act="refresh">Refresh</button>
      <button class="btn ghost full" data-act="signout">Sign out</button><button class="btn danger full" data-act="deleteAcct">Delete my account</button></div><p class="small dim" style="text-align:center;margin:14px 0 0"><a href="privacy.html" style="color:var(--ink)">Privacy policy</a> · <a href="licences.html" style="color:var(--ink)">Licences</a></p><p class="small dim" style="text-align:center;margin:6px 0 0">WhiteLight v${APP_VERSION}</p>`);
    else if (a === "editprofile") profileForm();
    else if (a === "setunit") { const u = b.dataset.u; const { error } = await sb.from("profiles").update({ unit: u }).eq("id", S.me.id); if (error) throw error;
      if (S.mx?.w && u !== unit()) { const k = toKg(num(S.mx.w)); S.me.unit = u; S.mx.w = k == null ? "" : fromKg(k); }
      S.me.unit = u; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); toast("You'll enter weights in " + (u === "kg" ? "kilograms" : "pounds")); render(); }
    else if (a === "refresh") { close(); await boot(S.session); toast("Up to date"); }
    else if (a === "signout") { close(); await dropPush(); await sb.auth.signOut(); }
    else if (a === "enablePush") { close(); await enablePush(); }
    else if (a === "plift") { S.plift = b.dataset.l; if (S.hist && $("prog")) $("prog").innerHTML = progressHTML(S.hist.sets, S.hist.who); }
    else if (a === "hideNbar") { try { localStorage.setItem("wl-nbar-hide", "1"); } catch (er) {} updateNotifBar(); }
    else if (a === "deleteAcct") open(`<h2 style="margin-top:4px">Delete your account?</h2><p class="muted">This permanently deletes your account, your sets, videos, comments, voice notes and drawings${S.me.role === "coach" ? ", and your team" : ""}. It can't be undone.</p>${S.isHead && S.team ? (paying() ? `<div class="card small" style="margin-bottom:12px;border-color:var(--bad)"><b>You still have a paid plan.</b> Deleting your account here does not stop Gumroad charging you. Cancel the plan first.${cancelBtn()}<label class="kchk" style="margin-top:10px"><input type="checkbox" id="delPaid"> I've cancelled my plan on Gumroad</label></div>` : `<p class="small muted">Ever paid for a plan? Check your <a href="https://app.gumroad.com/library" target="_blank" rel="noopener" style="color:var(--ink)">Gumroad library</a> too. Deleting your account here does not cancel a Gumroad membership.</p>`) : ""}<label for="delC">Type DELETE to confirm</label><input id="delC" autocapitalize="characters"><p class="err" id="delErr" aria-live="polite"></p><div class="grid2"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn danger" data-act="confirmDeleteAcct">Delete forever</button></div>`);
    else if (a === "confirmDeleteAcct") { if ($("delC").value.trim().toUpperCase() !== "DELETE") { $("delErr").textContent = "Type DELETE to confirm."; return; }
      if ($("delPaid") && !$("delPaid").checked) { $("delErr").textContent = "Cancel your plan on Gumroad first, then tick the box."; return; }
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      await deleteSetMedia(); await emptyFolder("media", S.me.id); await emptyFolder("clips", S.me.id);
      if (S.isHead && S.team) await emptyFolder("brand", S.team.id);
      const { error } = await sb.rpc("delete_my_account"); if (error) throw error;
      try { const reg = await navigator.serviceWorker?.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (er) {}
      try { Object.keys(localStorage).filter(k => k.startsWith("wl-") && k !== "wl-age").forEach(k => localStorage.removeItem(k)); } catch (er) {}
      close(); await sb.auth.signOut(); toast("Your account has been deleted"); }
    else if (a === "closeSheet") close();
    else if (a === "atab") { S.athTab = b.dataset.t; S.meetLift = null; rAthlete(); window.scrollTo(0, 0); }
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
    else if (a === "renameTeam") { open(`<h2 style="margin-top:4px">Rename team</h2><form id="rf"><input id="rN" value="${esc(S.team.name)}" maxlength="80" aria-label="Team name"><button class="btn full" style="margin-top:12px">Save</button></form>`);
      $("rf").onsubmit = async ev => { ev.preventDefault(); const name = $("rN").value.trim(); if (!name) return; const { error } = await sb.from("teams").update({ name }).eq("id", S.team.id); if (error) return fail(error); S.team.name = name; close(); rTeam(); }; }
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
    else if (a === "confirmDel") { const id = b.dataset.id; const { data: s } = await sb.from("sets").select("video_path, clips").eq("id", id).single();
      const paths = s ? clipsOf(s).map(c => c.path) : []; if (paths.length) { const { error: re } = await sb.storage.from("clips").remove(paths); if (re) throw re; }
      await deleteSetMedia(id);
      const { error } = await sb.from("sets").delete().eq("id", id); if (error) throw error; close(); render(); toast("Set deleted"); }
  } catch (er) { fail(er); b.disabled = false; }
});
document.addEventListener("submit", async e => {
  const f = e.target.closest("[data-cform]"); if (!f) return; e.preventDefault();
  const input = f.querySelector("textarea,input"), body = input.value.trim(); if (!body) return;
  const btn = f.querySelector("button"); btn.disabled = true;
  const { data: cm, error } = await sb.from("comments").insert({ set_id: f.dataset.cform, author_id: S.me.id, body, ...pinCols() }).select("id").single();
  btn.disabled = false; if (error) return fail(error);
  notify("comment", cm.id);
  input.value = ""; input.style.height = ""; S.pinT = null; pinChip(); S.dirty = true; S.threadN = -1; await refreshThread();
  const t = $("thread"); if (t) t.lastElementChild?.scrollIntoView({ block: "nearest" });
});
document.addEventListener("keydown", e => { const c = e.target.closest?.("[data-open]"); if (c && e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openSet(c.dataset.open); } });
document.addEventListener("input", e => { if (e.target.matches(".cform textarea")) { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px"; } });
$("fab").onclick = logSetForm;
document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible" || !S.me) return; if ($("mdBox")) return void meetSync(); if ($("pmOut")) return; if ($("sheet").hidden) render(); else if (S.openSet) refreshThread(); });

sb.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") { const min = session?.user?.user_metadata?.role === "coach" ? 8 : 12; open(`<h2 style="margin-top:4px">Set a new password</h2><form id="npf"><input type="email" name="username" autocomplete="username" value="${esc(session?.user?.email || "")}" readonly tabindex="-1" aria-hidden="true" class="sr">${pwField("npw", `minlength="${min}" autocomplete="new-password" aria-label="New password" placeholder="At least ${min} characters"`)}<p class="err" id="npErr" aria-live="polite"></p><button class="btn full">Save password</button></form>`);
    $("npf").onsubmit = async ev => { ev.preventDefault(); if ($("npw").value.length < min) { $("npErr").textContent = `Use at least ${min} characters.`; return; } const { error } = await sb.auth.updateUser({ password: $("npw").value }); if (error) { $("npErr").textContent = error.message; return; } close(); toast("Password updated"); }; return; }
  if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "INITIAL_SESSION") setTimeout(() => boot(session), 0);
});
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
