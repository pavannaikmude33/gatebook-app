"use strict";
/* ============================================================
   GateBook v2 — Smart Apartment Gate (fresh build)
   Person visible -> clear photo FIRST (no video recording)
   -> voice details -> mobile OTP (demo) -> flat-owner approval
   -> "Permission granted. Thank you, <name>." + entry pass.
   Outing: name + last 4 mobile digits must match inside record.
   Single-device localStorage demo DB (gatebook_v2_db).
   Production: backend DB + server auth + MSG91/Twilio SMS.
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DB_KEY = "gatebook_v2_db";
const DAY = 86400000;

/* ---------------- i18n ---------------- */
const I18N = {
  en: { tagline:"Smart Apartment Gate", navGate:"Gate", navInside:"Inside Now", navResident:"Resident", navAdmin:"Admin",
    heroEyebrow:"Photo first. Voice next. Permission always.", heroTitle:"Welcome to the gate",
    heroSub:"The moment a person is visible on camera, GateBook captures a clear photo. Then voice details, mobile OTP, flat-owner permission — then the entry pass.",
    stPhoto:"Photo", stDetails:"Details", stOtp:"Mobile OTP", stApproval:"Approval", stPass:"Entry Pass",
    hfTitle:"Hands-free voice gate", privacy:"Photo capture only — <b>no video recording</b>. Camera is only for person detection, photo and pass scan.",
    mVisitor:"Visitor", mVisitorSub:"Guest visiting a flat", mDelivery:"Delivery", mDeliverySub:"Parcel, food, courier",
    mService:"Service Staff", mServiceSub:"Repair, maid, plumber", mCab:"Cab / Vehicle", mCabSub:"Pickup or drop",
    mResident:"Flat Owner", mResidentSub:"I live here", mExit:"Outing / Exit", mExitSub:"Name + last 4 mobile digits",
    havePass:"Have a guest pass code?", havePassSub:"Enter the one-time code the flat owner sent you. That is owner pre-approval.",
    usePass:"Use pass", back:"Back", photoTitle:"Photo first — clear one", detailsTitle:"Your details",
    fName:"Full name", fFlat:"Which flat / room?", fPurpose:"Purpose — why have you come?",
    fCategory:"Category", fPhone:"Mobile number (10 digits)", fVehicle:"Vehicle number (if any)" },
  te: { tagline:"స్మార్ట్ అపార్ట్‌మెంట్ గేట్", navGate:"గేట్", navInside:"లోపల ఉన్నవారు", navResident:"నివాసి", navAdmin:"అడ్మిన్",
    heroEyebrow:"ముందు ఫోటో. తర్వాత వాయిస్. అనుమతి తప్పనిసరి.", heroTitle:"గేట్‌కు స్వాగతం",
    heroSub:"వ్యక్తి కెమెరాలో కనిపించగానే వెంటనే స్పష్టమైన ఫోటో తీస్తుంది. తర్వాత వాయిస్ వివరాలు, మొబైల్ OTP, ఫ్లాట్ యజమాని అనుమతి — అప్పుడు ఎంట్రీ పాస్.",
    stPhoto:"ఫోటో", stDetails:"వివరాలు", stOtp:"మొబైల్ OTP", stApproval:"అనుమతి", stPass:"ఎంట్రీ పాస్",
    hfTitle:"హ్యాండ్స్-ఫ్రీ వాయిస్ గేట్", privacy:"ఫోటో మాత్రమే — <b>వీడియో రికార్డింగ్ లేదు</b>. కెమెరా వ్యక్తి గుర్తింపు, ఫోటో, పాస్ స్కాన్ కోసమే.",
    mVisitor:"సందర్శకుడు", mVisitorSub:"ఫ్లాట్‌కు వచ్చిన అతిథి", mDelivery:"డెలివరీ", mDeliverySub:"పార్సెల్, ఆహారం, కొరియర్",
    mService:"సర్వీస్ సిబ్బంది", mServiceSub:"రిపేర్, పనిమనిషి, ప్లంబర్", mCab:"క్యాబ్ / వాహనం", mCabSub:"పికప్ లేదా డ్రాప్",
    mResident:"ఫ్లాట్ యజమాని", mResidentSub:"నేను ఇక్కడే ఉంటాను", mExit:"బయటకు / అవుటింగ్", mExitSub:"పేరు + మొబైల్ చివరి 4 అంకెలు",
    havePass:"గెస్ట్ పాస్ కోడ్ ఉందా?", havePassSub:"ఫ్లాట్ యజమాని పంపిన ఒకసారి వాడే కోడ్ ఇవ్వండి. అది యజమాని ముందస్తు అనుమతి.",
    usePass:"పాస్ వాడండి", back:"వెనుకకు", photoTitle:"ముందు ఫోటో — స్పష్టంగా", detailsTitle:"మీ వివరాలు",
    fName:"పూర్తి పేరు", fFlat:"ఏ ఫ్లాట్ / రూమ్‌కు?", fPurpose:"ఎందుకు వచ్చారు?",
    fCategory:"రకం", fPhone:"మొబైల్ నంబర్ (10 అంకెలు)", fVehicle:"వాహన నంబర్ (ఉంటే)" }
};
let lang = "en";
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
function applyLang() {
  $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $("#langBtn").textContent = lang === "en" ? "తెలుగు" : "English";
  document.documentElement.lang = lang === "te" ? "te" : "en";
}
function toggleLang() {
  lang = lang === "en" ? "te" : "en";
  db.settings.lang = lang; saveDB(); applyLang();
}

/* ---------------- database ---------------- */
function seedDB() {
  return {
    adminPinHash: null,
    flats: [
      { id: uid(), flat: "101", resident: "Sample Resident 101", phone: "", pinHash: null, dnd: false },
      { id: uid(), flat: "202", resident: "Sample Resident 202", phone: "", pinHash: null, dnd: false },
      { id: uid(), flat: "402", resident: "Sample Resident 402", phone: "", pinHash: null, dnd: false }
    ],
    visits: [], passes: [], blocked: [],
    settings: { approvalTimeout: 120, overstayHours: 8, sensitivity: "medium", lang: "en",
      otpRequired: true, adminCanApprove: false, idPhoto: false }
  };
}
let db;
function loadDB() {
  try { db = JSON.parse(localStorage.getItem(DB_KEY)) || seedDB(); }
  catch { db = seedDB(); }
  const d = seedDB();
  db.settings = { ...d.settings, ...(db.settings || {}) };
  db.flats = db.flats || d.flats; db.visits = db.visits || [];
  db.passes = db.passes || []; db.blocked = db.blocked || [];
  // privacy: strip photos older than 30 days
  const cutoff = Date.now() - 30 * DAY;
  db.visits.forEach((v) => { if (v.createdAt < cutoff) { v.photo = ""; v.idPhoto = ""; } });
  lang = db.settings.lang || "en";
  saveDB();
}
function saveDB() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  catch { toast("Storage full — Admin lo old records clear cheyandi."); }
}
function reloadDB() { try { db = JSON.parse(localStorage.getItem(DB_KEY)) || db; } catch {} }

/* ---------------- utils ---------------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) { return String(s ?? "").replace(/[&<>\"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function fmtTime(ts) { return ts ? new Date(ts).toLocaleString("en-IN", { day:"numeric", month:"short", hour:"numeric", minute:"2-digit" }) : "—"; }
function genPassCode() { return "GB-" + String(Math.floor(100000 + Math.random() * 900000)); }
let toastTimer;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 3600);
}
async function hashPin(pin, salt = "gatebook-v2") {
  const text = salt + ":" + pin;
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 0; for (const c of text) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  return "simple" + h;
}
async function pinMatches(pin, hash) { return !!hash && (await hashPin(pin)) === hash; }

/* PURE-LOGIC-START (unit-testable, no DOM) */
function fmtHMS(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
function humanDuration(ms, language = "en") {
  const mins = Math.max(0, Math.round((ms || 0) / 60000));
  const h = Math.floor(mins / 60), m = mins % 60;
  if (language === "te") return h ? `${h} గంటలు ${m} నిమిషాలు` : `${m} నిమిషాలు`;
  return h ? `${h} hour${h === 1 ? "" : "s"} ${m} minute${m === 1 ? "" : "s"}` : `${m} minute${m === 1 ? "" : "s"}`;
}
function insideDurationMs(v, now = Date.now()) {
  if (!v || !v.entryAt) return 0;
  return Math.max(0, (v.exitAt || now) - v.entryAt);
}
// Mandatory flat-owner approval. Non-residents are NEVER auto-allowed.
function approvalDecision(o = {}) {
  const category = o.category || "visitor";
  if (o.blocked) return { status: "denied", needsApproval: false, denyReason: "blocked" };
  if (category === "flat-owner") return { status: "inside", needsApproval: false, denyReason: "" };
  if (o.guestPass) return { status: "inside", needsApproval: false, denyReason: "" };
  if (o.dnd) return { status: "denied", needsApproval: false, denyReason: "owner-dnd" };
  return { status: "waiting", needsApproval: true, denyReason: "" };
}
function announcementFor(status, language = "en", denyReason = "", name = "") {
  const te = language === "te", who = String(name || "").trim();
  if (status === "inside" || status === "granted") {
    const headline = te
      ? `అనుమతి మంజూరు అయింది.${who ? " ధన్యవాదాలు, " + who + "." : ""} అంగీకరించబడింది. లోపలికి వెళ్ళండి.`
      : `Permission granted.${who ? " Thank you, " + who + "." : ""} Accepted. Please go inside.`;
    return { headline, sub: te ? "ఫ్లాట్ యజమాని అనుమతి ఇచ్చారు." : "The flat owner has given permission." };
  }
  if (status === "waiting") {
    const headline = te ? "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను."
                        : "Please wait. Asking flat owner permission.";
    return { headline, sub: "" };
  }
  const subs = {
    "owner-timeout": te ? "ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేయండి." : "The flat owner did not respond. Please call the owner.",
    "owner-dnd": te ? "ఫ్లాట్ యజమాని ఇప్పుడు సందర్శకులను అనుమతించడం లేదు." : "The flat owner is not accepting visitors right now.",
    "blocked": te ? "ఈ మొబైల్ నంబర్ బ్లాక్ చేయబడింది." : "This mobile number is blocked.",
    "otp-failed": te ? "మొబైల్ OTP ధృవీకరణ విఫలమైంది. ఎంట్రీ ఇవ్వలేదు." : "Mobile OTP verification failed. Entry is not granted.",
    "owner-denied": te ? "ఫ్లాట్ యజమాని అనుమతి ఇవ్వలేదు." : "The flat owner did not give permission."
  };
  return { headline: te ? "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది." : "Declined. Your permission is rejected.",
           sub: subs[denyReason] || subs["owner-denied"] };
}
/* Mobile OTP: 6-digit, 5-min expiry, 3 attempts, 30s resend cooldown.
   DEMO delivery only (labelled DEMO SMS box). Real SMS needs a server
   provider (MSG91/Twilio). OTP digits are never stored in history. */
const OTP_TTL_MS = 5 * 60 * 1000, OTP_MAX_ATTEMPTS = 3, OTP_RESEND_MS = 30 * 1000;
function otpCreate(phone, now = Date.now(), code = "") {
  const c = /^\d{6}$/.test(String(code)) ? String(code)
    : String(Math.floor(100000 + Math.random() * 900000));
  return { phone: String(phone || ""), code: c, createdAt: now,
    expiresAt: now + OTP_TTL_MS, attempts: 0, lastSentAt: now, verified: false, locked: false };
}
function otpCanResend(state, now = Date.now()) {
  if (!state) return { ok: true, waitMs: 0 };
  const waitMs = Math.max(0, OTP_RESEND_MS - (now - (state.lastSentAt || 0)));
  return { ok: waitMs === 0, waitMs };
}
function otpVerify(state, input, now = Date.now()) {
  if (!state) return { ok: false, reason: "no-otp", state };
  if (state.verified) return { ok: true, reason: "already-verified", state };
  if (state.locked || state.attempts >= OTP_MAX_ATTEMPTS)
    return { ok: false, reason: "locked", state: { ...state, locked: true } };
  if (now > state.expiresAt) return { ok: false, reason: "expired", state };
  const digits = String(input || "").replace(/\D/g, "");
  if (digits === state.code)
    return { ok: true, reason: "verified", state: { ...state, verified: true, verifiedAt: now } };
  const attempts = state.attempts + 1;
  return { ok: false, reason: attempts >= OTP_MAX_ATTEMPTS ? "locked" : "wrong-code",
    attemptsLeft: Math.max(0, OTP_MAX_ATTEMPTS - attempts),
    state: { ...state, attempts, locked: attempts >= OTP_MAX_ATTEMPTS } };
}
/* Outing: permission ONLY when name AND last-4 mobile digits match
   the SAME inside entry record. Otherwise denied + logged. */
function normalizeName(name) {
  return String(name || "").toLowerCase().normalize("NFKD")
    .replace(/[^a-z\u0C00-\u0C7F\s]/g, " ").replace(/\s+/g, " ").trim();
}
function editDistance(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function namesMatch(a, b) {
  const x = normalizeName(a), y = normalizeName(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const xt = x.split(" "), yt = y.split(" ");
  const firstOk = xt[0] === yt[0] ||
    (xt[0].length >= 4 && yt[0].length >= 4 && editDistance(xt[0], yt[0]) <= (xt[0].length >= 7 ? 2 : 1));
  if (!firstOk) return false;
  if (xt.length === 1 || yt.length === 1) return true;
  return xt.some((tok) => yt.includes(tok)) ||
    xt.some((tok) => yt.some((u) => tok.length >= 4 && u.length >= 4 && editDistance(tok, u) <= 1));
}
function matchExitCandidate(insideList, name, last4) {
  const digits = String(last4 || "").replace(/\D/g, "").slice(-4);
  const inside = (insideList || []).filter((v) => v && v.status === "inside");
  if (!normalizeName(name) || digits.length !== 4)
    return { ok: false, reason: "missing-name-or-last4", visit: null };
  const byLast4 = inside.filter((v) => String(v.phone || "").replace(/\D/g, "").slice(-4) === digits);
  if (!byLast4.length) return { ok: false, reason: "no-inside-match", visit: null };
  const visit = byLast4.find((v) => namesMatch(name, v.name));
  if (!visit) return { ok: false, reason: "name-mismatch", visit: null };
  return { ok: true, reason: "matched", visit };
}
function outingAnnouncement(name, language = "en", granted = true) {
  const te = language === "te", who = String(name || "").trim();
  if (granted) return te
    ? `బయటకు వెళ్ళడానికి అనుమతి మంజూరు అయింది. ధన్యవాదాలు${who ? ", " + who : ""}.`
    : `Permission granted for outing. Thank you${who ? ", " + who : ""}.`;
  return te
    ? "బయటకు వెళ్ళడానికి అనుమతి నిరాకరించబడింది. పేరు లేదా మొబైల్ నంబర్ సరిపోలలేదు."
    : "Permission denied for outing. Name or mobile number does not match.";
}
/* Clear-photo quality from a sampled frame. */
function frameQualityScore(m = {}) {
  const brightness = Number(m.brightness ?? 0), variance = Number(m.variance ?? 0),
        sharpness = Number(m.sharpness ?? 0);
  const brightPenalty = brightness < 45 ? (45 - brightness) * 1.5
    : brightness > 225 ? (brightness - 225) * 1.5 : 0;
  return Math.round((variance * 2 + sharpness * 9 - brightPenalty + (m.faceSeen ? 25 : 0)) * 10) / 10;
}
function isClearFrame(m = {}) {
  const b = Number(m.brightness ?? 0);
  return b >= 45 && b <= 225 && Number(m.variance ?? 0) >= 14 && Number(m.sharpness ?? 0) >= 4;
}
function pickBestFrame(frames = []) {
  if (!frames.length) return null;
  return frames.reduce((best, f) =>
    frameQualityScore(f.metrics || f) > frameQualityScore(best.metrics || best) ? f : best);
}
function captureQualityDecision(attempts = 0, metrics = {}) {
  if (isClearFrame(metrics)) return "accept";
  return attempts >= 3 ? "fallback" : "retake";
}
/* Sensor state machine: idle -> detected (photo ventane) -> present
   (500ms sustained max) -> cooldown -> idle. */
function frameDiffRatio(prev, cur, pixelThreshold = 28) {
  if (!prev || !cur || prev.length !== cur.length || !prev.length) return 0;
  let changed = 0;
  for (let i = 0; i < cur.length; i++)
    if (Math.abs(cur[i] - prev[i]) > pixelThreshold) changed++;
  return changed / cur.length;
}
function sensorNextState(state, ctx) {
  if (state === "idle") return ctx.person ? "detected" : "idle";
  if (state === "detected") {
    if (!ctx.person) return "idle";
    return ctx.sustainedMs >= 500 ? "present" : "detected";
  }
  if (state === "present")
    return (!ctx.person && ctx.absentMs >= ctx.stopMs) ? "cooldown" : "present";
  if (state === "cooldown") return ctx.cooldownMs >= 2000 ? "idle" : "cooldown";
  return "idle";
}
const SENSITIVITY = {
  low: { ratio: 0.09, pixel: 38 }, medium: { ratio: 0.045, pixel: 28 }, high: { ratio: 0.02, pixel: 20 }
};
function guestPassStatus(p, now = Date.now()) {
  if (!p) return "expired";
  if (p.used) return "used";
  return p.validUntil > now ? "active" : "expired";
}
function validMobile(phone) { return /^[6-9]\d{9}$/.test(String(phone || "")); }
/* PURE-LOGIC-END */

/* ---------------- speech ---------------- */
function speak(text) {
  return new Promise((resolve) => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "te" ? "te-IN" : "en-IN";
      u.rate = 0.98;
      let done = false;
      const finish = () => { if (!done) { done = true; setOrb(""); resolve(); } };
      u.onend = finish; u.onerror = finish;
      setOrb("speaking");
      speechSynthesis.speak(u);
      setTimeout(finish, Math.max(2500, text.length * 110));
    } catch { resolve(); }
  });
}
function setOrb(mode) {
  const orb = $("#hfOrb"); if (orb) orb.className = "orb" + (mode ? " " + mode : "");
}
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function listenOnce(timeoutMs = 9000) {
  return new Promise((resolve) => {
    if (!SpeechRec) { resolve(""); return; }
    let rec, settled = false;
    const finish = (txt) => {
      if (settled) return; settled = true; setOrb("");
      try { rec && rec.stop(); } catch {}
      resolve(txt || "");
    };
    try {
      rec = new SpeechRec();
      rec.lang = lang === "te" ? "te-IN" : "en-IN";
      rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = (e) => finish(e.results[0][0].transcript);
      rec.onerror = () => finish("");
      rec.onend = () => finish("");
      setOrb("listening");
      rec.start();
      setTimeout(() => finish(""), timeoutMs);
    } catch { finish(""); }
  });
}
const DIGIT_WORDS = { zero:"0", oh:"0", one:"1", two:"2", three:"3", four:"4", five:"5", six:"6",
  seven:"7", eight:"8", nine:"9", okati:"1", rendu:"2", moodu:"3", nalugu:"4", aidu:"5", aaru:"6",
  edu:"7", enimidi:"8", tommidi:"9", sunna:"0",
  "ఒకటి":"1","రెండు":"2","మూడు":"3","నాలుగు":"4","ఐదు":"5","ఆరు":"6","ఏడు":"7","ఎనిమిది":"8","తొమ్మిది":"9","సున్నా":"0" };
function spokenDigits(text) {
  let out = "";
  for (const tok of String(text || "").toLowerCase().split(/[^a-z0-9\u0C00-\u0C7F]+/)) {
    if (!tok) continue;
    if (/^\d+$/.test(tok)) out += tok;
    else if (DIGIT_WORDS[tok]) out += DIGIT_WORDS[tok];
  }
  return out;
}

/* ---------------- camera helpers ---------------- */
const CAMERA_CONSTRAINTS = { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } };
function captureFrame(video, maxW = 800) {
  if (!video || !video.videoWidth) throw new Error("no-frame");
  const scale = Math.min(1, maxW / video.videoWidth);
  const c = document.createElement("canvas");
  c.width = Math.round(video.videoWidth * scale);
  c.height = Math.round(video.videoHeight * scale);
  c.getContext("2d").drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}
function frameMetrics(video) {
  const w = 96, h = 72;
  const c = frameMetrics.canvas || (frameMetrics.canvas = document.createElement("canvas"));
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0, j = 0; i < img.length; i += 4, j++) {
    gray[j] = img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114;
    sum += gray[j];
  }
  const brightness = sum / gray.length;
  let varSum = 0, sharpSum = 0, sharpN = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = gray[y * w + x];
    varSum += (v - brightness) ** 2;
    if (x + 1 < w) { sharpSum += Math.abs(v - gray[y * w + x + 1]); sharpN++; }
  }
  const metrics = { brightness: Math.round(brightness),
    variance: Math.round(Math.sqrt(varSum / gray.length)),
    sharpness: Math.round((sharpSum / Math.max(1, sharpN)) * 10) / 10, faceSeen: false };
  metrics.score = frameQualityScore(metrics);
  return metrics;
}
function fileToPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/* ---------------- sensor: detection + photo ONLY ---------------- */
const sensor = { state: "idle", stream: null, cooldownAt: 0, personSince: 0, absentSince: 0,
  lastMotionRatio: 0, lastFaceAt: 0, prevFrame: null, timer: null, faceTimer: null,
  faceDetector: null, lastPhoto: "", lastPhotoAt: 0, externalPersonUntil: 0, enabled: false };
async function startSensor() {
  if (sensor.stream) return true;
  if (!navigator.mediaDevices?.getUserMedia) {
    $("#hfStatus").textContent = "Camera available ledu — HTTPS/localhost + camera permission kavali. Manual entry pani chestundi.";
    return false;
  }
  try {
    sensor.stream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
  } catch {
    $("#hfStatus").textContent = "Camera permission denied — sensor watch cheyyaledu. Manual entry pani chestundi.";
    return false;
  }
  const video = $("#sensorVideo");
  video.srcObject = sensor.stream;
  await video.play().catch(() => {});
  $("#sensorIdle").classList.add("hidden");
  sensor.state = "idle"; sensor.prevFrame = null;
  if ("FaceDetector" in window) {
    try { sensor.faceDetector = new FaceDetector({ fastMode: true, maxDetectedFaces: 3 }); }
    catch { sensor.faceDetector = null; }
  }
  clearInterval(sensor.timer); sensor.timer = setInterval(sensorTick, 200);
  clearInterval(sensor.faceTimer); sensor.faceTimer = setInterval(sensorFaceTick, 500);
  updateSensorUI();
  return true;
}
function stopSensor() {
  clearInterval(sensor.timer); clearInterval(sensor.faceTimer);
  if (sensor.stream) sensor.stream.getTracks().forEach((tr) => tr.stop());
  sensor.stream = null; sensor.state = "idle"; sensor.enabled = false;
  $("#sensorVideo").srcObject = null;
  $("#sensorIdle").classList.remove("hidden");
  $("#sensorPhoto").classList.add("hidden");
  $("#hfEnableBtn").classList.remove("hidden");
  $("#hfStopBtn").classList.add("hidden");
  updateSensorUI();
}
async function sensorFaceTick() {
  if (!sensor.stream || !sensor.faceDetector) return;
  const video = $("#sensorVideo");
  if (video.readyState < 2) return;
  try {
    const faces = await sensor.faceDetector.detect(video);
    if (faces.length) sensor.lastFaceAt = Date.now();
  } catch { sensor.faceDetector = null; }
}
function sensorTick() {
  if (!sensor.stream) return;
  const video = $("#sensorVideo"), now = Date.now();
  let motionPerson = false;
  if (video.readyState >= 2 && video.videoWidth) {
    const canvas = sensorTick.canvas || (sensorTick.canvas = document.createElement("canvas"));
    canvas.width = 96; canvas.height = 72;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, 96, 72);
    const img = ctx.getImageData(0, 0, 96, 72).data;
    const gray = new Uint8Array(96 * 72);
    for (let i = 0, j = 0; i < img.length; i += 4, j++)
      gray[j] = (img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114) | 0;
    const sens = SENSITIVITY[db.settings.sensitivity] || SENSITIVITY.medium;
    sensor.lastMotionRatio = frameDiffRatio(sensor.prevFrame, gray, sens.pixel);
    sensor.prevFrame = gray;
    motionPerson = sensor.lastMotionRatio >= sens.ratio;
  }
  const person = !!(motionPerson || now - sensor.lastFaceAt < 2500 || now < sensor.externalPersonUntil);
  if (person) { if (!sensor.personSince) sensor.personSince = now; sensor.absentSince = 0; }
  else { sensor.personSince = 0; if (!sensor.absentSince) sensor.absentSince = now; }
  const next = sensorNextState(sensor.state, { person,
    sustainedMs: sensor.personSince ? now - sensor.personSince : 0,
    absentMs: sensor.absentSince ? now - sensor.absentSince : 0,
    cooldownMs: sensor.state === "cooldown" ? now - sensor.cooldownAt : 0,
    stopMs: 10000 });
  if (next !== sensor.state) {
    if (next === "detected") {
      // Person kanipinchagane VENTANE first photo teesuko.
      try {
        sensor.lastPhoto = captureFrame(video);
        sensor.lastPhotoAt = now;
        const img = $("#sensorPhoto");
        img.src = sensor.lastPhoto; img.classList.remove("hidden");
        setTimeout(() => img.classList.add("hidden"), 4000);
      } catch {}
      $("#hfStatus").textContent = "🧍 Person kanipinchadu — photo teesanu. Clear photo confirm chestunna…";
    }
    if (next === "cooldown") sensor.cooldownAt = now;
    sensor.state = next;
  }
  hfSensorTick(person, now);
  updateSensorUI();
}
function updateSensorUI() {
  const badge = $("#sensorBadge"); if (!badge) return;
  const labels = { off:["Sensor off","off"], idle:["👁 Watching — photo only, no video","watch"],
    detected:["🧍 Person kanipinchadu…","detected"], present:["📷 Person present — photo capture","present"],
    cooldown:["Person vellipoyadu — re-arming…","off"] };
  const key = sensor.stream ? sensor.state : "off";
  badge.textContent = labels[key][0];
  badge.className = "badge " + labels[key][1];
  $("#motionFill").style.width = Math.min(100, Math.round(sensor.lastMotionRatio * 600)) + "%";
  $("#sensorMeta").textContent = sensor.stream
    ? `State: ${sensor.state} · motion ${(sensor.lastMotionRatio * 100).toFixed(1)}% · sensitivity ${db.settings.sensitivity}`
    : "";
}
/* Real PIR hardware bridge (ESP32 + HC-SR501 etc.) — detection only. */
window.GateBookSensor = {
  personDetected(source = "pir") {
    sensor.externalPersonUntil = Date.now() + 5000;
    if (!sensor.stream) startSensor();
    return `person signal accepted (${source})`;
  },
  setPersonPresent(present) {
    sensor.externalPersonUntil = present ? Date.now() + 60000 : 0;
    if (present && !sensor.stream) startSensor();
  },
  state: () => sensor.state
};

/* ---------------- views ---------------- */
let currentView = "gate";
function showView(name) {
  currentView = name;
  ["gate","entry","exit","inside","resident","admin"].forEach((v) =>
    $("#view-" + v).classList.toggle("hidden", v !== name));
  $$("[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
  if (name === "inside") renderInside();
  if (name === "resident") renderResident();
  if (name === "admin") renderAdminGate();
  updateInsideCount();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function setSteps(elId, stage) {
  const order = ["photo","details","otp","approval","pass"];
  const idx = order.indexOf(stage);
  $$(`#${elId} li`).forEach((li, i) => {
    li.classList.toggle("on", i === idx);
    li.classList.toggle("done", i < idx);
  });
}
function updateInsideCount() {
  $("#insideCount").textContent = db.visits.filter((v) => v.status === "inside").length;
}
function flatOptions(sel, selected = "") {
  sel.innerHTML = db.flats.map((f) =>
    `<option value="${esc(f.flat)}" ${f.flat === selected ? "selected" : ""}>Flat ${esc(f.flat)} — ${esc(f.resident)}</option>`).join("");
}
function findFlat(flat) {
  return db.flats.find((f) => String(f.flat).toUpperCase() === String(flat).toUpperCase());
}

/* ---------------- visits ---------------- */
function newVisit(data) {
  const v = { id: uid(), code: genPassCode(), createdAt: Date.now(), entryAt: null, exitAt: null,
    photo: "", idPhoto: "", name: "", flat: "", phone: "", purpose: "", category: "visitor",
    vehicle: "", direction: "in", status: "waiting", denyReason: "", approver: "",
    otpVerified: false, otpVerifiedAt: null, guestPass: false, handsFree: false,
    transcript: [], exitVerification: "", givenName: "", givenLast4: "", ...data };
  db.visits.unshift(v); saveDB(); updateInsideCount();
  return v;
}
function updateVisit(id, patch) {
  reloadDB();
  const v = db.visits.find((x) => x.id === id);
  if (v) { Object.assign(v, patch); saveDB(); }
  updateInsideCount();
  return v;
}
function demoSmsHtml(phone, code) {
  return `📩 <b>DEMO SMS</b> to ${esc(phone)}: GateBook OTP is <b>${esc(code)}</b> (5 min valid).<br>
    <small>Demo matrame — real SMS radu. Real SMS ki MSG91/Twilio server provider connect cheyyali.</small>`;
}
function passPattern(canvas, code) {
  // Locally drawn pass-code pattern (no CDN). Pass code text is the
  // reliable exit credential; pattern is a visual aid.
  const ctx = canvas.getContext("2d"), n = 21, cell = canvas.width / n;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  let seed = 0;
  for (const c of code) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
    if (rand() > 0.52) ctx.fillRect(x * cell, y * cell, cell, cell);
  const finder = (fx, fy) => {
    ctx.fillStyle = "#0f172a"; ctx.fillRect(fx * cell, fy * cell, cell * 7, cell * 7);
    ctx.fillStyle = "#fff"; ctx.fillRect((fx + 1) * cell, (fy + 1) * cell, cell * 5, cell * 5);
    ctx.fillStyle = "#0f172a"; ctx.fillRect((fx + 2) * cell, (fy + 2) * cell, cell * 3, cell * 3);
  };
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
}
function passHtml(v) {
  return `<div class="pass" id="entryPass">
    <h3>🎟️ GateBook Entry Pass</h3>
    ${v.photo ? `<img class="photo" src="${v.photo}" alt="Visitor photo">` : ""}
    <h3>${esc(v.name)}</h3>
    <p>Flat ${esc(v.flat)} · ${esc(v.category)}<br>Entry: ${fmtTime(v.entryAt || v.createdAt)}</p>
    <canvas class="pass-canvas" width="168" height="168" data-code="${esc(v.code)}"></canvas>
    <div class="code">${esc(v.code)}</div>
    <p class="tiny">Outing appudu ee pass code leda peru + mobile last 4 digits cheppandi.</p>
  </div>
  <div class="row center-row">
    <button class="btn primary" onclick="downloadPass('${v.id}')">⬇ Download pass</button>
    <button class="btn" onclick="window.print()">🖨 Print pass</button>
  </div>`;
}
function drawPassPatterns(root = document) {
  $$(".pass-canvas", root).forEach((c) => passPattern(c, c.dataset.code || ""));
}
function downloadPass(id) {
  const v = db.visits.find((x) => x.id === id); if (!v) return;
  const c = document.createElement("canvas"); c.width = 640; c.height = 860;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, 640, 860);
  ctx.fillStyle = "#0f172a"; ctx.textAlign = "center";
  ctx.font = "bold 40px sans-serif"; ctx.fillText("GateBook Entry Pass", 320, 70);
  const finish = () => {
    ctx.font = "bold 36px sans-serif"; ctx.fillText(v.name || "", 320, 470);
    ctx.font = "28px sans-serif";
    ctx.fillText(`Flat ${v.flat} · ${v.category}`, 320, 520);
    ctx.fillText(fmtTime(v.entryAt || v.createdAt), 320, 565);
    const pc = document.createElement("canvas"); pc.width = pc.height = 210;
    passPattern(pc, v.code);
    ctx.drawImage(pc, 215, 590);
    ctx.font = "bold 40px monospace"; ctx.fillText(v.code, 320, 845);
    const a = document.createElement("a");
    a.download = `gatebook-pass-${v.code}.png`;
    a.href = c.toDataURL("image/png"); a.click();
  };
  if (v.photo) {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 195, 110, 250, 250); finish(); };
    img.onerror = finish; img.src = v.photo;
  } else finish();
}
function resultHtml(v, granted) {
  const ann = announcementFor(granted ? "inside" : "denied", lang, v.denyReason, v.name);
  return `<div class="result-emoji">${granted ? "✅" : "⛔"}</div>
    <h2 class="${granted ? "granted" : "declined"}">${esc(ann.headline)}</h2>
    <p class="muted">${esc(ann.sub)}</p>
    <p>${esc(v.name)} · Flat ${esc(v.flat)}</p>
    ${granted ? passHtml(v) : ""}`;
}

/* ---------------- manual entry (photo-first) ---------------- */
let entry = null, entryStream = null, approvalPoll = null;
const MODE_TITLES = { visitor:"🧑 Visitor entry", delivery:"📦 Delivery entry", service:"🛠️ Service entry",
  cab:"🚕 Cab / Vehicle entry", "flat-owner":"🏠 Flat owner entry" };
function startManual(category, guest = null) {
  entry = { category, photo: sensor.lastPhoto && Date.now() - sensor.lastPhotoAt < 120000 ? sensor.lastPhoto : "",
    idPhoto: "", guestPass: !!guest, guestFlat: guest ? guest.flat : "", guestId: guest ? guest.id : "",
    otpState: null, visitId: null, handsFree: false, transcript: [] };
  showView("entry");
  $("#entryTitle").textContent = MODE_TITLES[category] || "Entry";
  ["photo","details","otp","approval","result"].forEach((p) =>
    $("#panel-" + p).classList.toggle("hidden", p !== "photo"));
  setSteps("entrySteps", "photo");
  const img = $("#entryPhoto"), video = $("#entryVideo");
  if (entry.photo) {
    img.src = entry.photo; img.classList.remove("hidden"); video.classList.add("hidden");
    $("#photoMsg").textContent = "✅ Photo captured clearly. Details ki vellandi.";
    $("#photoNextBtn").classList.remove("hidden");
  } else {
    img.classList.add("hidden"); video.classList.remove("hidden");
    $("#photoMsg").textContent = "";
    $("#photoNextBtn").classList.add("hidden");
    startEntryCamera();
  }
  flatOptions($("#fFlat"), entry.guestFlat);
  $("#fCategory").value = ["visitor","delivery","service","cab"].includes(category) ? category : "visitor";
  const owner = category === "flat-owner";
  $("#wrapPurpose").classList.toggle("hidden", owner);
  $("#wrapCategory").classList.toggle("hidden", owner);
  $("#wrapPhone").classList.toggle("hidden", owner);
  $("#wrapVehicle").classList.toggle("hidden", owner);
  $("#wrapPin").classList.toggle("hidden", !owner);
  $("#detailsMsg").textContent = ""; $("#otpMsg").textContent = "";
}
async function startEntryCamera() {
  const video = $("#entryVideo");
  video.classList.remove("hidden"); $("#entryPhoto").classList.add("hidden");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); return; }
  if (entryStream) { video.srcObject = entryStream; return; }
  try {
    entryStream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
    video.srcObject = entryStream; await video.play().catch(() => {});
  } catch { $("#photoMsg").textContent = "Camera permission ledu — photo upload cheyandi."; }
}
function captureEntryPhoto() {
  const video = $("#entryVideo");
  try {
    const metrics = frameMetrics(video);
    entry.photo = captureFrame(video);
    const img = $("#entryPhoto");
    img.src = entry.photo; img.classList.remove("hidden"); video.classList.add("hidden");
    $("#photoNextBtn").classList.remove("hidden");
    $("#photoMsg").textContent = isClearFrame(metrics)
      ? "✅ Photo captured clearly."
      : "⚠️ Photo konchem blurry/dark ga undi. Clear ga kavali ante malli teeyandi.";
    if (isClearFrame(metrics)) speak(lang === "te" ? "ఫోటో స్పష్టంగా తీశాను." : "Photo captured clearly.");
  } catch { $("#photoMsg").textContent = "Camera ready ledu — start camera leda upload cheyandi."; }
}
$("#photoUpload").addEventListener("change", async (e) => {
  const file = e.target.files[0]; if (!file || !entry) return;
  entry.photo = await fileToPhoto(file);
  const img = $("#entryPhoto");
  img.src = entry.photo; img.classList.remove("hidden"); $("#entryVideo").classList.add("hidden");
  $("#photoNextBtn").classList.remove("hidden");
  $("#photoMsg").textContent = "✅ Photo upload ayyindi.";
});
function entryToDetails() {
  if (!entry.photo) { $("#photoMsg").textContent = "Mundu photo teeyandi."; return; }
  $("#panel-photo").classList.add("hidden");
  $("#panel-details").classList.remove("hidden");
  setSteps("entrySteps", "details");
}
function readDetails() {
  return { name: $("#fName").value.trim(), flat: $("#fFlat").value,
    purpose: $("#fPurpose").value.trim(), category: $("#fCategory").value,
    phone: $("#fPhone").value.replace(/\D/g, "").slice(-10),
    vehicle: $("#fVehicle").value.trim(), pin: $("#fPin").value.trim() };
}
async function submitDetails() {
  const d = readDetails(), msg = $("#detailsMsg");
  if (!d.name) { msg.textContent = "Peru ivvandi."; return; }
  if (!d.flat) { msg.textContent = "Flat select cheyandi."; return; }
  if (entry.category === "flat-owner") {
    const flatObj = findFlat(d.flat);
    if (!flatObj?.pinHash) { msg.textContent = "Ee flat ki resident PIN set cheyyaledu. Admin ni adagandi."; return; }
    if (!(await pinMatches(d.pin, flatObj.pinHash))) { msg.textContent = "PIN tappu. Malli try cheyandi."; return; }
    const v = newVisit({ name: d.name, flat: d.flat, phone: flatObj.phone || "", purpose: "Flat owner entry",
      category: "flat-owner", photo: entry.photo, status: "inside", entryAt: Date.now(),
      approver: "flat-owner-self", direction: "in" });
    showManualResult(v, true);
    await speak(lang === "te" ? `ఇంటికి స్వాగతం, ${d.name}.` : `Welcome home, ${d.name}. Your entry is saved.`);
    return;
  }
  if (!d.purpose) { msg.textContent = "Purpose — enduku vacharo cheppandi."; return; }
  if (!validMobile(d.phone)) { msg.textContent = "10-digit mobile number ivvandi."; return; }
  entry.details = d;
  if (db.blocked.includes(d.phone)) {
    const v = newVisit({ ...d, purpose: d.purpose, photo: entry.photo, status: "denied", denyReason: "blocked" });
    showManualResult(v, false);
    await speak(announcementFor("denied", lang, "blocked").headline);
    return;
  }
  if (db.settings.otpRequired && !entry.guestPass) {
    entry.otpState = otpCreate(d.phone);
    $("#panel-details").classList.add("hidden");
    $("#panel-otp").classList.remove("hidden");
    setSteps("entrySteps", "otp");
    const box = $("#demoSms");
    box.innerHTML = demoSmsHtml(d.phone, entry.otpState.code);
    box.classList.remove("hidden");
    $("#otpInput").value = "";
    return;
  }
  entry.otpVerified = !db.settings.otpRequired;
  await submitForApproval();
}
function resendManualOtp() {
  if (!entry?.otpState) return;
  const can = otpCanResend(entry.otpState);
  if (!can.ok) { $("#otpMsg").textContent = `Resend ki ${Math.ceil(can.waitMs / 1000)}s wait cheyandi.`; return; }
  entry.otpState = otpCreate(entry.details.phone);
  $("#demoSms").innerHTML = demoSmsHtml(entry.details.phone, entry.otpState.code);
  $("#otpMsg").textContent = "Kotha OTP pampanu (demo).";
}
async function verifyManualOtp() {
  const result = otpVerify(entry.otpState, $("#otpInput").value);
  entry.otpState = result.state;
  if (result.ok) {
    entry.otpVerified = true; entry.otpVerifiedAt = Date.now();
    $("#otpMsg").textContent = "✅ Mobile OTP verified.";
    await submitForApproval();
    return;
  }
  if (result.reason === "expired") {
    entry.otpState = otpCreate(entry.details.phone);
    $("#demoSms").innerHTML = demoSmsHtml(entry.details.phone, entry.otpState.code);
    $("#otpMsg").textContent = "OTP expire ayyindi — kotha OTP pampanu (demo).";
    return;
  }
  if (result.reason === "locked") {
    const d = entry.details;
    const v = newVisit({ name: d.name, flat: d.flat, phone: d.phone, purpose: d.purpose,
      category: d.category, vehicle: d.vehicle, photo: entry.photo,
      status: "denied", denyReason: "otp-failed" });
    showManualResult(v, false);
    await speak(announcementFor("denied", lang, "otp-failed").headline);
    return;
  }
  $("#otpMsg").textContent = `OTP tappu. Inka ${result.attemptsLeft} attempts unnayi.`;
}
async function submitForApproval() {
  const d = entry.details;
  const flatObj = findFlat(d.flat);
  const decision = approvalDecision({ category: d.category, guestPass: entry.guestPass,
    blocked: db.blocked.includes(d.phone), dnd: !!flatObj?.dnd });
  const v = newVisit({ name: d.name, flat: d.flat, phone: d.phone, purpose: d.purpose,
    category: d.category, vehicle: d.vehicle, photo: entry.photo, status: decision.status,
    denyReason: decision.denyReason, guestPass: entry.guestPass,
    otpVerified: !!entry.otpVerified, otpVerifiedAt: entry.otpVerifiedAt || null,
    entryAt: decision.status === "inside" ? Date.now() : null,
    approver: entry.guestPass ? "guest-pass" : "" });
  entry.visitId = v.id;
  if (entry.guestPass && decision.status === "inside") {
    const pass = db.passes.find((p) => p.id === entry.guestId);
    if (pass) { pass.used = true; saveDB(); }
  }
  $("#panel-details").classList.add("hidden");
  $("#panel-otp").classList.add("hidden");
  if (decision.status === "inside") {
    showManualResult(v, true);
    await speak(announcementFor("inside", lang, "", v.name).headline);
  } else if (decision.status === "denied") {
    showManualResult(v, false);
    await speak(announcementFor("denied", lang, v.denyReason).headline);
  } else {
    $("#panel-approval").classList.remove("hidden");
    setSteps("entrySteps", "approval");
    await speak(announcementFor("waiting", lang).headline);
    waitForApproval(v.id, (final) => showManualResult(final, final.status === "inside"));
  }
}
function waitForApproval(visitId, onDone) {
  clearInterval(approvalPoll);
  const started = Date.now();
  const timeoutMs = (db.settings.approvalTimeout || 120) * 1000;
  approvalPoll = setInterval(async () => {
    reloadDB();
    const v = db.visits.find((x) => x.id === visitId);
    if (!v) { clearInterval(approvalPoll); return; }
    const left = Math.max(0, Math.ceil((timeoutMs - (Date.now() - started)) / 1000));
    const timerEl = $("#approvalTimer");
    if (timerEl && currentView === "entry") timerEl.textContent = `Owner response kosam ${left}s wait…`;
    if (v.status === "inside" || v.status === "denied") {
      clearInterval(approvalPoll);
      onDone(v);
      await speak(announcementFor(v.status, lang, v.denyReason, v.name).headline);
    } else if (Date.now() - started >= timeoutMs) {
      clearInterval(approvalPoll);
      const final = updateVisit(visitId, { status: "denied", denyReason: "owner-timeout" });
      onDone(final);
      await speak(announcementFor("denied", lang, "owner-timeout").headline);
    }
  }, 1000);
}
function showManualResult(v, granted) {
  ["photo","details","otp","approval"].forEach((p) => $("#panel-" + p).classList.add("hidden"));
  const panel = $("#panel-result");
  panel.innerHTML = resultHtml(v, granted) +
    `<div class="row center-row"><button class="btn primary big" onclick="showView('gate')">Gate ki vellandi</button></div>`;
  panel.classList.remove("hidden");
  setSteps("entrySteps", "pass");
  drawPassPatterns(panel);
  showView("entry");
}
function cancelManual() {
  clearInterval(approvalPoll);
  if (entry?.visitId) updateVisit(entry.visitId, { status: "abandoned", denyReason: "cancelled" });
  showView("gate");
}
function useGuestPass() {
  const code = $("#guestCode").value.trim();
  reloadDB();
  const pass = db.passes.find((p) => p.code === code);
  if (!pass || guestPassStatus(pass) !== "active") {
    $("#guestMsg").textContent = "Ee code valid kadu / expire ayyindi. Flat owner ni adagandi.";
    return;
  }
  $("#guestMsg").textContent = "";
  startManual("visitor", pass);
  toast(`Guest pass valid — Flat ${pass.flat}. Photo + details ivvandi.`);
}

/* ---------------- outing ---------------- */
let exitStream = null, exitPhotoData = "";
async function startExitCamera() {
  const video = $("#exitVideo");
  video.classList.remove("hidden"); $("#exitPhoto").classList.add("hidden");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  else if (!exitStream) {
    try {
      exitStream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
      video.srcObject = exitStream; await video.play().catch(() => {});
    } catch { toast("Camera permission ledu — photo lekunda kuda outing check pani chestundi."); return; }
  }
  setTimeout(() => {
    try {
      exitPhotoData = captureFrame(video);
      const img = $("#exitPhoto");
      img.src = exitPhotoData; img.classList.remove("hidden"); video.classList.add("hidden");
    } catch {}
  }, 700);
}
function logDeniedOuting({ name = "", last4 = "", photo = "", transcript = [] } = {}) {
  return newVisit({ name: name || "Unknown (outing denied)", flat: "", phone: "", purpose: "Outing denied — name/mobile match kaledu",
    category: "visitor", direction: "out", status: "exit-denied", denyReason: "outing-mismatch",
    photo, transcript, givenName: name, givenLast4: last4, exitVerification: "name-last4" });
}
function performOuting(name, last4, photo = "", transcript = []) {
  reloadDB();
  const result = matchExitCandidate(db.visits, name, last4);
  if (result.ok) {
    const v = updateVisit(result.visit.id, { status: "exited", exitAt: Date.now(),
      exitVerification: "name-last4", givenName: name, givenLast4: last4 });
    return { ok: true, visit: v, durationMs: insideDurationMs(v) };
  }
  // Flat owner outing: name + last4 must match resident record.
  const digits = String(last4 || "").replace(/\D/g, "").slice(-4);
  const flatObj = db.flats.find((f) => f.phone && f.phone.slice(-4) === digits && namesMatch(name, f.resident));
  if (flatObj) {
    const insideOwner = db.visits.find((v) => v.status === "inside" && v.category === "flat-owner" &&
      String(v.flat) === String(flatObj.flat) && namesMatch(name, v.name));
    if (insideOwner) {
      const v = updateVisit(insideOwner.id, { status: "exited", exitAt: Date.now(),
        exitVerification: "owner-name-last4", givenName: name, givenLast4: last4 });
      return { ok: true, visit: v, durationMs: insideDurationMs(v) };
    }
    const v = newVisit({ name, flat: flatObj.flat, phone: flatObj.phone, purpose: "Flat owner outing",
      category: "flat-owner", direction: "out", status: "exited", exitAt: Date.now(), photo, transcript,
      exitVerification: "owner-name-last4", givenName: name, givenLast4: last4 });
    return { ok: true, visit: v, durationMs: 0 };
  }
  const denied = logDeniedOuting({ name, last4, photo, transcript });
  return { ok: false, visit: denied, durationMs: 0 };
}
async function submitExit() {
  const name = $("#exitName").value.trim();
  const last4 = $("#exitLast4").value.replace(/\D/g, "").slice(-4);
  const box = $("#exitResult");
  if (!name || last4.length !== 4) {
    box.innerHTML = `<p class="msg">Peru + mobile last 4 digits rendu ivvandi.</p>`;
    box.classList.remove("hidden"); return;
  }
  const res = performOuting(name, last4, exitPhotoData);
  box.classList.remove("hidden");
  if (res.ok) {
    box.innerHTML = `<div class="result-emoji">👋</div>
      <h2 class="granted">${esc(outingAnnouncement(res.visit.name, lang, true))}</h2>
      <p class="muted">Inside duration: <b>${humanDuration(res.durationMs, lang)}</b> (${fmtHMS(res.durationMs)})</p>`;
    await speak(outingAnnouncement(res.visit.name, lang, true));
  } else {
    box.innerHTML = `<div class="result-emoji">⛔</div>
      <h2 class="declined">${esc(outingAnnouncement(name, lang, false))}</h2>
      <p class="muted">Peru + last 4 digits entry record tho match kaledu. Ee attempt admin history lo save ayyindi.</p>`;
    await speak(outingAnnouncement(name, lang, false));
  }
  updateInsideCount();
}
async function submitExitByCode() {
  const code = $("#exitCode").value.trim().toUpperCase();
  reloadDB();
  const v = db.visits.find((x) => x.status === "inside" && x.code.toUpperCase() === code);
  const box = $("#exitResult"); box.classList.remove("hidden");
  if (!v) {
    logDeniedOuting({ name: "Pass code not matched", last4: "", photo: exitPhotoData });
    box.innerHTML = `<div class="result-emoji">⛔</div><h2 class="declined">${esc(outingAnnouncement("", lang, false))}</h2>
      <p class="muted">Ee pass code tho lopala evaru leru. Code check cheyandi leda peru + last 4 digits vadandi.</p>`;
    await speak(outingAnnouncement("", lang, false));
    return;
  }
  const final = updateVisit(v.id, { status: "exited", exitAt: Date.now(), exitVerification: "pass-code" });
  box.innerHTML = `<div class="result-emoji">👋</div>
    <h2 class="granted">${esc(outingAnnouncement(final.name, lang, true))}</h2>
    <p class="muted">Inside duration: <b>${humanDuration(insideDurationMs(final), lang)}</b></p>`;
  await speak(outingAnnouncement(final.name, lang, true));
  updateInsideCount();
}
async function scanPassCode() {
  if (!("BarcodeDetector" in window)) { toast("Ee browser lo scan support ledu — pass code type cheyandi."); return; }
  await startExitCamera();
  const video = $("#exitVideo");
  video.classList.remove("hidden"); $("#exitPhoto").classList.add("hidden");
  const detector = new BarcodeDetector({ formats: ["qr_code"] });
  const started = Date.now();
  const timer = setInterval(async () => {
    if (Date.now() - started > 20000) { clearInterval(timer); toast("Scan timeout — code type cheyandi."); return; }
    try {
      const codes = await detector.detect(video);
      if (codes.length) {
        clearInterval(timer);
        $("#exitCode").value = codes[0].rawValue || "";
        submitExitByCode();
      }
    } catch { clearInterval(timer); toast("Scan pani cheyyaledu — code type cheyandi."); }
  }, 500);
}

/* ---------------- inside now ---------------- */
function visitItemHtml(v, actions = "") {
  const dur = insideDurationMs(v);
  const overstay = v.status === "inside" && dur > (db.settings.overstayHours || 8) * 3600000;
  return `<div class="item ${overstay ? "overstay" : ""}">
    ${v.photo ? `<img class="thumb" src="${v.photo}" alt="Photo">` : `<div class="no-photo">🧑</div>`}
    <div class="grow">
      <h4>${esc(v.name)} <span class="badge ${esc(v.status)}">${esc(v.status)}</span>
        ${v.otpVerified ? `<span class="badge watch">📱 OTP verified</span>` : ""}</h4>
      <p>Flat ${esc(v.flat || "—")} · ${esc(v.category)} · ${esc(v.purpose || "")}</p>
      <p>📱 ${esc(v.phone || "—")} ${v.vehicle ? "· 🚗 " + esc(v.vehicle) : ""} · Pass ${esc(v.code)}</p>
      <p>Entry: ${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " · Exit: " + fmtTime(v.exitAt) : ""}
        ${v.entryAt ? ` · <span class="duration" data-duration-for="${v.id}">${fmtHMS(dur)}</span> (${humanDuration(dur, lang)})` : ""}
        ${overstay ? " · ⚠️ Overstay" : ""}</p>
      ${v.status === "exit-denied" ? `<p>Given name: ${esc(v.givenName || "—")} · Given last4: ${esc(v.givenLast4 || "—")}</p>` : ""}
      ${v.approver ? `<p>Approver: ${esc(v.approver)}</p>` : ""}
      ${actions}
    </div></div>`;
}
function renderInside() {
  reloadDB();
  const inside = db.visits.filter((v) => v.status === "inside");
  $("#insideList").innerHTML = inside.length
    ? inside.map((v) => visitItemHtml(v)).join("")
    : `<div class="card center"><h3>🎉 Lopala evaru leru</h3><p class="muted">Nobody is inside right now.</p></div>`;
  updateInsideCount();
}
setInterval(() => {
  if (currentView !== "inside") return;
  $$("[data-duration-for]").forEach((el) => {
    const v = db.visits.find((x) => x.id === el.dataset.durationFor);
    if (v) el.textContent = fmtHMS(insideDurationMs(v));
  });
}, 1000);

/* ---------------- resident ---------------- */
let residentFlat = null;
function renderResident() {
  reloadDB();
  flatOptions($("#resFlat"), residentFlat || "");
  $("#residentLogin").classList.toggle("hidden", !!residentFlat);
  $("#residentHome").classList.toggle("hidden", !residentFlat);
  if (!residentFlat) return;
  const flatObj = findFlat(residentFlat);
  $("#resTitle").textContent = `🏠 Flat ${residentFlat} — ${flatObj ? flatObj.resident : ""}`;
  $("#resDnd").checked = !!flatObj?.dnd;
  const waiting = db.visits.filter((v) => v.status === "waiting" && String(v.flat) === String(residentFlat));
  $("#resWaitCount").textContent = waiting.length;
  $("#resApprovals").innerHTML = waiting.length ? waiting.map((v) => visitItemHtml(v, `
    <div class="row" style="margin-top:.6rem">
      <button class="btn primary" onclick="decideVisit('${v.id}',true,'resident')">✅ Approve — lopala ki ranivvu</button>
      <button class="btn danger" onclick="decideVisit('${v.id}',false,'resident')">⛔ Decline</button>
    </div>`)).join("")
    : `<div class="card"><p class="muted">Approval kosam evaru wait cheyyatledu.</p></div>`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todays = db.visits.filter((v) => String(v.flat) === String(residentFlat) && v.createdAt >= today.getTime());
  $("#resToday").innerHTML = todays.length ? todays.map((v) => visitItemHtml(v)).join("")
    : `<div class="card"><p class="muted">Ee roju mee flat ki visitors leru.</p></div>`;
}
async function residentLogin() {
  const flat = $("#resFlat").value, pin = $("#resPin").value.trim();
  const flatObj = findFlat(flat);
  if (!flatObj?.pinHash) { $("#resMsg").textContent = "Ee flat ki PIN set cheyyaledu. Admin ni adagandi."; return; }
  if (!(await pinMatches(pin, flatObj.pinHash))) { $("#resMsg").textContent = "PIN tappu."; return; }
  residentFlat = flat; $("#resPin").value = ""; $("#resMsg").textContent = "";
  renderResident();
}
function residentLogout() { residentFlat = null; renderResident(); }
function decideVisit(id, approve, by) {
  reloadDB();
  const v = db.visits.find((x) => x.id === id);
  if (!v || v.status !== "waiting") { toast("Ee request already decide ayyindi."); return; }
  if (approve) updateVisit(id, { status: "inside", entryAt: Date.now(), approver: by === "admin" ? "admin" : `flat-${v.flat}-owner` });
  else updateVisit(id, { status: "denied", denyReason: "owner-denied", approver: by === "admin" ? "admin" : `flat-${v.flat}-owner` });
  toast(approve ? `✅ ${v.name} approved` : `⛔ ${v.name} declined`);
  renderResident(); if (currentView === "admin") renderAdmin();
}
function createGuestPass() {
  const hours = Number($("#guestHours").value || 2);
  const pass = { id: uid(), code: String(Math.floor(100000 + Math.random() * 900000)),
    flat: residentFlat, createdAt: Date.now(), validUntil: Date.now() + hours * 3600000, used: false };
  db.passes.unshift(pass); saveDB();
  $("#guestPassOut").innerHTML = `<div class="demo-sms">🎟️ Guest pass code: <b>${pass.code}</b><br>
    <small>Flat ${esc(pass.flat)} · ${fmtTime(pass.validUntil)} varaku valid · one-time use</small></div>`;
}
function toggleDnd() {
  const flatObj = findFlat(residentFlat);
  if (flatObj) { flatObj.dnd = $("#resDnd").checked; saveDB(); toast(flatObj.dnd ? "🔕 DND on" : "🔔 DND off"); }
}

/* ---------------- admin ---------------- */
let adminLoggedIn = false;
function renderAdminGate() {
  reloadDB();
  $("#adminSetup").classList.toggle("hidden", !!db.adminPinHash || adminLoggedIn);
  $("#adminLogin").classList.toggle("hidden", !db.adminPinHash || adminLoggedIn);
  $("#adminHome").classList.toggle("hidden", !adminLoggedIn);
  if (adminLoggedIn) renderAdmin();
}
async function adminSetupPin() {
  const pin = $("#adminPinNew").value.trim(), confirm = $("#adminPinConfirm").value.trim();
  if (!/^\d{4,8}$/.test(pin)) { $("#adminSetupMsg").textContent = "PIN 4-8 digits undali."; return; }
  if (pin !== confirm) { $("#adminSetupMsg").textContent = "PIN rendu match kaledu."; return; }
  db.adminPinHash = await hashPin(pin); saveDB();
  adminLoggedIn = true; renderAdminGate();
  toast("✅ Admin PIN set ayyindi");
}
async function adminLogin() {
  if (await pinMatches($("#adminPin").value.trim(), db.adminPinHash)) {
    adminLoggedIn = true; $("#adminPin").value = ""; renderAdminGate();
  } else $("#adminMsg").textContent = "PIN tappu.";
}
function adminLogout() { adminLoggedIn = false; renderAdminGate(); }
async function changeAdminPin() {
  if (!(await pinMatches($("#adminPinCurrent").value.trim(), db.adminPinHash))) {
    $("#adminPinMsg").textContent = "Current PIN tappu."; return;
  }
  const pin = $("#adminPinChange").value.trim();
  if (!/^\d{4,8}$/.test(pin)) { $("#adminPinMsg").textContent = "New PIN 4-8 digits undali."; return; }
  db.adminPinHash = await hashPin(pin); saveDB();
  $("#adminPinMsg").textContent = "✅ Admin PIN marchanu.";
}
function renderAdmin() {
  if (!adminLoggedIn) return;
  reloadDB();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todays = db.visits.filter((v) => v.createdAt >= today.getTime());
  const stats = [
    [todays.filter((v) => v.entryAt).length, "Today entries"],
    [db.visits.filter((v) => v.status === "inside").length, "Inside now"],
    [todays.filter((v) => v.status === "denied").length, "Denied today"],
    [todays.filter((v) => v.status === "exit-denied").length, "Outing denied today"]
  ];
  $("#adminStats").innerHTML = stats.map(([n, label]) =>
    `<div class="stat"><b>${n}</b><span>${label}</span></div>`).join("");
  const waiting = db.visits.filter((v) => v.status === "waiting");
  $("#adminWaiting").innerHTML = waiting.length ? waiting.map((v) => visitItemHtml(v,
    db.settings.adminCanApprove ? `<div class="row" style="margin-top:.6rem">
      <button class="btn primary" onclick="decideVisit('${v.id}',true,'admin')">✅ Approve</button>
      <button class="btn danger" onclick="decideVisit('${v.id}',false,'admin')">⛔ Decline</button></div>`
    : `<p class="tiny muted">Flat owner approval kosam wait chestundi (admin approve setting off).</p>`)).join("")
    : `<p class="muted">Waiting approvals levu.</p>`;
  $("#flatList").innerHTML = db.flats.map((f) => `<div class="item"><div class="grow">
    <h4>Flat ${esc(f.flat)} — ${esc(f.resident)}</h4>
    <p>📱 ${esc(f.phone || "—")} · PIN ${f.pinHash ? "set ✓" : "not set"} ${f.dnd ? "· 🔕 DND" : ""}</p>
    <div class="row wrap">
      <input id="pin-${f.id}" inputmode="numeric" maxlength="8" placeholder="New resident PIN" style="max-width:180px">
      <button class="btn" onclick="setResidentPin('${f.id}')">Set PIN</button>
      <button class="btn danger-ghost" onclick="removeFlat('${f.id}')">Remove flat</button>
    </div></div></div>`).join("");
  $("#blockedList").innerHTML = db.blocked.length ? db.blocked.map((p) =>
    `<div class="item"><div class="grow"><h4>🚫 ${esc(p)}</h4></div>
     <button class="btn ghost" onclick="removeBlocked('${esc(p)}')">Unblock</button></div>`).join("")
    : `<p class="muted">Blocked numbers levu.</p>`;
  // settings form (only fill when not being edited)
  if (document.activeElement?.id !== "setTimeout") {
    $("#setTimeout").value = db.settings.approvalTimeout;
    $("#setOverstay").value = db.settings.overstayHours;
    $("#setSensitivity").value = db.settings.sensitivity;
    $("#setLang").value = db.settings.lang;
    $("#setOtp").checked = !!db.settings.otpRequired;
    $("#setAdminApprove").checked = !!db.settings.adminCanApprove;
    $("#setIdPhoto").checked = !!db.settings.idPhoto;
  }
  const histFlat = $("#histFlat");
  const currentFlatFilter = histFlat.value;
  histFlat.innerHTML = `<option value="">All flats</option>` +
    db.flats.map((f) => `<option value="${esc(f.flat)}">Flat ${esc(f.flat)}</option>`).join("");
  histFlat.value = currentFlatFilter;
  const q = ($("#histSearch").value || "").toLowerCase();
  const status = $("#histStatus").value, date = $("#histDate").value, flatF = histFlat.value;
  const rows = db.visits.filter((v) => {
    if (status && v.status !== status) return false;
    if (flatF && String(v.flat) !== flatF) return false;
    if (date) {
      const d = new Date(v.createdAt);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (iso !== date) return false;
    }
    if (q && !`${v.name} ${v.flat} ${v.phone} ${v.purpose}`.toLowerCase().includes(q)) return false;
    return true;
  });
  $("#historyList").innerHTML = rows.length ? rows.slice(0, 100).map((v) => visitItemHtml(v,
    v.transcript?.length ? `<details class="transcript"><summary>Voice transcript</summary>${
      v.transcript.map((line) => `<div>${esc(line)}</div>`).join("")}</details>` : "")).join("")
    : `<p class="muted">Records levu.</p>`;
  updateInsideCount();
}
async function addFlat() {
  const flat = $("#newFlat").value.trim(), resident = $("#newResident").value.trim();
  const phone = $("#newResPhone").value.replace(/\D/g, "").slice(-10);
  const pin = $("#newResPin").value.trim();
  if (!flat || !resident) { $("#flatMsg").textContent = "Flat + resident peru ivvandi."; return; }
  if (findFlat(flat)) { $("#flatMsg").textContent = "Ee flat already undi."; return; }
  if (pin && !/^\d{4,8}$/.test(pin)) { $("#flatMsg").textContent = "Resident PIN 4-8 digits undali."; return; }
  db.flats.push({ id: uid(), flat, resident, phone, pinHash: pin ? await hashPin(pin) : null, dnd: false });
  saveDB();
  ["newFlat","newResident","newResPhone","newResPin"].forEach((id) => $("#" + id).value = "");
  $("#flatMsg").textContent = `✅ Flat ${flat} add chesanu.`;
  renderAdmin();
}
async function setResidentPin(id) {
  const pin = $("#pin-" + id).value.trim();
  if (!/^\d{4,8}$/.test(pin)) { toast("PIN 4-8 digits undali."); return; }
  const f = db.flats.find((x) => x.id === id);
  if (f) { f.pinHash = await hashPin(pin); saveDB(); toast(`✅ Flat ${f.flat} PIN set ayyindi`); renderAdmin(); }
}
function removeFlat(id) {
  const f = db.flats.find((x) => x.id === id);
  if (!confirm(`Flat ${f ? f.flat : ""} remove cheyyala?`)) return;
  db.flats = db.flats.filter((x) => x.id !== id); saveDB(); renderAdmin();
}
function addBlocked() {
  const phone = $("#blockPhone").value.replace(/\D/g, "").slice(-10);
  if (!validMobile(phone)) { toast("10-digit mobile ivvandi."); return; }
  if (!db.blocked.includes(phone)) db.blocked.push(phone);
  saveDB(); $("#blockPhone").value = ""; renderAdmin();
}
function removeBlocked(phone) {
  db.blocked = db.blocked.filter((p) => p !== phone); saveDB(); renderAdmin();
}
function saveSettings() {
  db.settings.approvalTimeout = Math.min(600, Math.max(30, Number($("#setTimeout").value) || 120));
  db.settings.overstayHours = Math.min(48, Math.max(1, Number($("#setOverstay").value) || 8));
  db.settings.sensitivity = $("#setSensitivity").value;
  db.settings.lang = $("#setLang").value;
  db.settings.otpRequired = $("#setOtp").checked;
  db.settings.adminCanApprove = $("#setAdminApprove").checked;
  db.settings.idPhoto = $("#setIdPhoto").checked;
  lang = db.settings.lang;
  saveDB(); applyLang();
  $("#settingsMsg").textContent = "✅ Settings save ayyayi.";
}
function exportCsv() {
  const head = ["Name","Flat","Mobile","Category","Purpose","Status","Entry","Exit","DurationMin","Approver","PassCode","OTPVerified","ExitVerification","GivenName","GivenLast4"];
  const rows = db.visits.map((v) => [v.name, v.flat, v.phone, v.category, v.purpose, v.status,
    v.entryAt ? new Date(v.entryAt).toISOString() : "", v.exitAt ? new Date(v.exitAt).toISOString() : "",
    v.entryAt ? Math.round(insideDurationMs(v) / 60000) : "", v.approver, v.code,
    v.otpVerified ? "yes" : "no", v.exitVerification, v.givenName, v.givenLast4]);
  const csv = [head, ...rows].map((r) =>
    r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "gatebook-visits.csv"; a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------------- hands-free voice flow ---------------- */
const HF_TEXT = {
  en: {
    ready: "Hands-free gate is ready. When a person comes, I will capture the photo and ask by voice.",
    photoCaptured: "Photo captured clearly.",
    lookCamera: "Please look at the camera and stay still.",
    dark: "The photo is too dark. Please face the light and look at the camera.",
    uploadPhoto: "I could not capture a photo. Please upload a photo using the Photo upload button.",
    direction: "Come in? Flat owner? Outing?",
    directionAgain: "Sorry, I did not understand. Please say: come in, flat owner, or outing. You can also tap an option.",
    name: "What is your full name?",
    flat: "Which flat or room number are you going to?",
    purpose: "Why have you come? Please tell me the purpose of your visit.",
    mobile: "Please say your ten digit mobile number, slowly, one digit at a time.",
    mobileWrong: "That mobile number is not correct. Please say ten digits.",
    flatWrong: (f) => `Flat ${f} is not in the list. Please say the correct flat number.`,
    otpAsk: "I have sent an OTP to your mobile. Please say the six digit OTP, slowly, one digit at a time.",
    otpWrong: "That OTP is not correct. Please say the OTP again.",
    otpExpired: "That OTP has expired. I am sending a new OTP. Please say the new six digit OTP.",
    otpVerified: "Mobile OTP verified. Asking flat owner permission.",
    ownerName: "Welcome home. Please say your name.",
    ownerFlat: "What is your flat number?",
    pinAsk: "Please say or type your resident PIN.",
    pinWrong: "That PIN is not correct.",
    pinNotSet: "No PIN is set for this flat. Please ask the admin to set your resident PIN.",
    welcomeHome: (name, flat) => `Welcome home, ${name}, flat ${flat}. Your entry is saved.`,
    exitName: "For outing permission, please say your full name.",
    exitLast4: "Please say the last four digits of your mobile number.",
    idPhoto: "Please hold your ID card in front of the camera."
  },
  te: {
    ready: "హ్యాండ్స్-ఫ్రీ గేట్ సిద్ధంగా ఉంది. వ్యక్తి రాగానే ఫోటో తీసి వాయిస్‌తో అడుగుతాను.",
    photoCaptured: "ఫోటో స్పష్టంగా తీశాను.",
    lookCamera: "దయచేసి కెమెరా వైపు చూసి స్థిరంగా నిలబడండి.",
    dark: "ఫోటో చీకటిగా ఉంది. దయచేసి వెలుగు వైపు చూసి కెమెరా వైపు చూడండి.",
    uploadPhoto: "ఫోటో తీయలేకపోయాను. దయచేసి Photo upload బటన్‌తో ఫోటో అప్‌లోడ్ చేయండి.",
    direction: "లోపలికి వస్తున్నారా? ఫ్లాట్ యజమానా? బయటకు వెళ్తున్నారా?",
    directionAgain: "క్షమించండి, నాకు అర్థం కాలేదు. లోపలికి, ఫ్లాట్ యజమాని, లేదా బయటకు అని చెప్పండి.",
    name: "మీ పూర్తి పేరు ఏమిటి?",
    flat: "మీరు ఏ ఫ్లాట్ లేదా రూమ్ నంబర్‌కు వెళ్తున్నారు?",
    purpose: "మీరు ఎందుకు వచ్చారు? దయచేసి కారణం చెప్పండి.",
    mobile: "దయచేసి మీ పది అంకెల మొబైల్ నంబర్ నెమ్మదిగా, ఒక్కో అంకె చెప్పండి.",
    mobileWrong: "ఆ మొబైల్ నంబర్ సరైనది కాదు. పది అంకెలు చెప్పండి.",
    flatWrong: (f) => `ఫ్లాట్ ${f} జాబితాలో లేదు. దయచేసి సరైన ఫ్లాట్ నంబర్ చెప్పండి.`,
    otpAsk: "మీ మొబైల్‌కు OTP పంపాను. దయచేసి ఆరు అంకెల OTP నెమ్మదిగా చెప్పండి.",
    otpWrong: "ఆ OTP సరైనది కాదు. దయచేసి OTP మళ్ళీ చెప్పండి.",
    otpExpired: "ఆ OTP గడువు ముగిసింది. కొత్త OTP పంపుతున్నాను.",
    otpVerified: "మొబైల్ OTP ధృవీకరించబడింది. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను.",
    ownerName: "ఇంటికి స్వాగతం. దయచేసి మీ పేరు చెప్పండి.",
    ownerFlat: "మీ ఫ్లాట్ నంబర్ ఏమిటి?",
    pinAsk: "దయచేసి మీ నివాసి PIN చెప్పండి లేదా టైప్ చేయండి.",
    pinWrong: "ఆ PIN సరైనది కాదు.",
    pinNotSet: "ఈ ఫ్లాట్‌కు PIN లేదు. అడ్మిన్‌ను PIN పెట్టమని అడగండి.",
    welcomeHome: (name, flat) => `ఇంటికి స్వాగతం, ${name}, ఫ్లాట్ ${flat}. మీ ఎంట్రీ సేవ్ అయింది.`,
    exitName: "బయటకు వెళ్ళడానికి అనుమతి కోసం, దయచేసి మీ పూర్తి పేరు చెప్పండి.",
    exitLast4: "దయచేసి మీ మొబైల్ నంబర్ చివరి నాలుగు అంకెలు చెప్పండి.",
    idPhoto: "దయచేసి మీ ID కార్డును కెమెరా ముందు పట్టుకోండి."
  }
};
const hfT = () => HF_TEXT[lang] || HF_TEXT.en;
const hf = { active: false, session: 0, askId: 0, details: {}, transcript: [], resolver: null,
  uploadResolver: null, needLeave: false, cooldownUntil: 0, visitId: null };
async function enableHandsFree() {
  sensor.enabled = true;
  const ok = await startSensor();
  try {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    mic.getTracks().forEach((tr) => tr.stop());
  } catch { /* voice input may still work via tap/type */ }
  $("#hfEnableBtn").classList.add("hidden");
  $("#hfStopBtn").classList.remove("hidden");
  $("#hfStatus").textContent = ok
    ? "✅ Hands-free ON. Person kanipinchagane photo + voice flow automatic. Gate screen open ga unchandi."
    : "Camera ledu — manual entry vadandi.";
  if (ok) await speak(hfT().ready);
}
function disableHandsFree() {
  if (hf.active) cancelHandsFree();
  stopSensor();
  $("#hfStatus").textContent = "Sensor off. Enable hands-free gate tap cheyandi.";
}
function hfSensorTick(person, now) {
  if (person) {
    if (hf.needLeave && hf.cooldownUntil < now) hf.needLeave = false;
  } else if (hf.needLeave && sensor.absentSince && now - sensor.absentSince >= 2000) {
    hf.needLeave = false;
  }
  if (!sensor.enabled || hf.active || currentView !== "gate") return;
  if (hf.needLeave || now < hf.cooldownUntil) return;
  if (person && sensor.personSince && now - sensor.personSince >= 500 &&
      (sensor.state === "detected" || sensor.state === "present")) {
    startHandsFree();
  }
}
function hfLog(line) {
  hf.transcript.push(line);
  $("#hfTranscript").innerHTML = hf.transcript.map((l) => `<div>${esc(l)}</div>`).join("");
}
function hfChecklist() {
  const d = hf.details;
  const rows = [["Photo", entry?.photo ? "Captured ✓" : ""],
    ["Name", d.name || ""], ["Flat", d.flat || ""], ["Purpose", d.purpose || ""],
    ["Mobile", d.phone ? "••••••" + d.phone.slice(-4) : ""],
    ["OTP", entry?.otpVerified ? "Verified ✓" : ""]];
  $("#hfChecklist").innerHTML = rows.map(([k, v]) =>
    `<div><b>${k}</b>${esc(v || "—")}</div>`).join("");
}
function hfResolveInput(value) {
  if (hf.resolver) { const r = hf.resolver; hf.resolver = null; r(value); }
}
function submitHfTyped() {
  const val = $("#hfTyped").value.trim();
  if (!val) return;
  $("#hfTyped").value = "";
  hfResolveInput(val);
}
$("#hfTyped").addEventListener("keydown", (e) => { if (e.key === "Enter") submitHfTyped(); });
$("#hfUpload").addEventListener("change", async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const photo = await fileToPhoto(file);
  if (entry) entry.photo = photo;
  if (hf.uploadResolver) { const r = hf.uploadResolver; hf.uploadResolver = null; r(photo); }
});
async function hfAsk(question, { options = [], sensitive = false } = {}) {
  $("#hfQuestion").textContent = question;
  $("#hfHeard").textContent = "";
  hfLog("GateBook: " + question);
  const optBox = $("#hfOptions");
  optBox.innerHTML = "";
  const answerPromise = new Promise((resolve) => { hf.resolver = resolve; });
  options.forEach((opt) => {
    const b = document.createElement("button");
    b.innerHTML = `${esc(opt.label)}${opt.sub ? `<small>${esc(opt.sub)}</small>` : ""}`;
    b.onclick = () => hfResolveInput(opt.value);
    optBox.appendChild(b);
  });
  await speak(question);
  if (!hf.active) return { cancelled: true };
  const askId = ++hf.askId;
  listenOnce(9000).then((txt) => {
    // Ignore late speech results if tap/type already answered this question.
    if (txt && askId === hf.askId && hf.resolver) {
      $("#hfHeard").textContent = "🎧 " + (sensitive ? "••••••" : txt);
      hfResolveInput(txt);
    }
  });
  const answer = await answerPromise;
  optBox.innerHTML = "";
  if (answer && typeof answer === "object" && answer.cancelled) return answer;
  hfLog("Person: " + (sensitive ? "••••••" : answer));
  return String(answer || "");
}
function parseGateIntent(text) {
  const s = String(text || "").toLowerCase();
  if (/going out|outing|exit|bayataki|bayataku|veltu|బయటకు|వెళ్తు/.test(s)) return { branch: "out", category: "", direction: "out" };
  if (/flat owner|owner|resident|naa flat|na flat|ikkade untanu|యజమాని|ఓనర్|నివాసి|నా ఫ్లాట్/.test(s))
    return { branch: "owner", category: "flat-owner", direction: "in" };
  if (/delivery|parcel|courier|food|డెలివరీ|పార్సెల్/.test(s)) return { branch: "in", category: "delivery", direction: "in" };
  if (/service|repair|plumber|maid|సర్వీస్/.test(s)) return { branch: "in", category: "service", direction: "in" };
  if (/cab|taxi|vehicle|driver|క్యాబ్/.test(s)) return { branch: "in", category: "cab", direction: "in" };
  if (/come in|coming in|visitor|guest|lopala|lopaliki|vastunna|లోపలికి|వస్తున్నా|సందర్శకుడు/.test(s))
    return { branch: "in", category: "visitor", direction: "in" };
  return { branch: "unknown", category: "", direction: "" };
}
function cleanName(text) {
  return String(text || "")
    .replace(/^(my name is|i am|i'm|this is|name is|naa peru|na peru|నా పేరు)\s+/i, "")
    .replace(/[.,]$/, "").trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
async function hfCaptureFirst(session) {
  setSteps("hfSteps", "photo");
  const video = $("#hfVideo");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  let bestOverall = null;
  for (let attempt = 1; attempt <= 3 && !entry.photo; attempt++) {
    const candidates = [];
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 150));
      if (session !== hf.session) throw { cancelled: true };
      const src = $("#sensorVideo").videoWidth ? $("#sensorVideo") : video;
      if (!src.videoWidth) continue;
      const metrics = frameMetrics(src);
      if (sensor.faceDetector && src.readyState >= 2) {
        try { metrics.faceSeen = (await sensor.faceDetector.detect(src)).length > 0; } catch {}
        metrics.score = frameQualityScore(metrics);
      }
      candidates.push({ metrics, img: captureFrame(src) });
      if (isClearFrame(metrics)) break; // clear frame kanipinchagane ventane teesuko
    }
    const best = pickBestFrame(candidates);
    if (best && (!bestOverall || frameQualityScore(best.metrics) > frameQualityScore(bestOverall.metrics)))
      bestOverall = best;
    if (best && captureQualityDecision(attempt, best.metrics) === "accept") {
      entry.photo = best.img;
      break;
    }
    if (attempt < 3 && candidates.length) {
      const dark = best && best.metrics.brightness < 45;
      $("#hfQuestion").textContent = dark ? hfT().dark : hfT().lookCamera;
      await speak(dark ? hfT().dark : hfT().lookCamera);
    }
    if (!candidates.length) break;
  }
  if (!entry.photo && bestOverall) entry.photo = bestOverall.img; // keep best frame after retakes
  if (!entry.photo) {
    $("#hfQuestion").textContent = hfT().uploadPhoto;
    await speak(hfT().uploadPhoto);
    const uploaded = await new Promise((resolve) => { hf.uploadResolver = resolve; });
    if (!uploaded || session !== hf.session) throw { cancelled: true };
    entry.photo = uploaded;
  }
  const img = $("#hfPhoto");
  img.src = entry.photo; img.classList.remove("hidden"); video.classList.add("hidden");
  $("#hfQuestion").textContent = "✅ " + hfT().photoCaptured;
  hfChecklist();
  await speak(hfT().photoCaptured);
}
async function hfAskName(question) {
  for (let i = 0; i < 3; i++) {
    const answer = await hfAsk(question);
    if (answer?.cancelled) throw { cancelled: true };
    const name = cleanName(answer);
    if (name) return name;
  }
  return "Voice Visitor";
}
async function hfAskFlat(question) {
  for (let i = 0; i < 3; i++) {
    const answer = await hfAsk(question);
    if (answer?.cancelled) throw { cancelled: true };
    const raw = (String(answer).match(/[A-Za-z]?\d+[A-Za-z]?/) || [spokenDigits(answer)])[0] || "";
    const match = findFlat(raw);
    if (match) return match.flat;
    await speak(hfT().flatWrong(raw || answer));
  }
  return db.flats[0]?.flat || "";
}
async function hfOtpStep(session) {
  if (!db.settings.otpRequired) { entry.otpVerified = true; return true; }
  setSteps("hfSteps", "otp");
  entry.otpState = otpCreate(hf.details.phone);
  const box = $("#hfDemoSms");
  box.innerHTML = demoSmsHtml(hf.details.phone, entry.otpState.code);
  box.classList.remove("hidden");
  let question = hfT().otpAsk;
  while (true) {
    const answer = await hfAsk(question, { sensitive: true });
    if (answer?.cancelled) throw { cancelled: true };
    if (/resend|malli pampu|మళ్ళీ పంపు/i.test(answer)) {
      const can = otpCanResend(entry.otpState);
      if (can.ok) {
        entry.otpState = otpCreate(hf.details.phone);
        box.innerHTML = demoSmsHtml(hf.details.phone, entry.otpState.code);
        question = hfT().otpAsk;
      } else question = hfT().otpWrong;
      continue;
    }
    const result = otpVerify(entry.otpState, spokenDigits(answer));
    entry.otpState = result.state;
    if (result.ok) {
      entry.otpVerified = true; entry.otpVerifiedAt = Date.now();
      box.classList.add("hidden");
      hfChecklist();
      await speak(hfT().otpVerified);
      return true;
    }
    if (result.reason === "expired") {
      entry.otpState = otpCreate(hf.details.phone);
      box.innerHTML = demoSmsHtml(hf.details.phone, entry.otpState.code);
      question = hfT().otpExpired;
      continue;
    }
    if (result.reason === "locked") {
      box.classList.add("hidden");
      const d = hf.details;
      const v = newVisit({ name: d.name, flat: d.flat, phone: d.phone, purpose: d.purpose,
        category: d.category, photo: entry.photo, status: "denied", denyReason: "otp-failed",
        handsFree: true, transcript: hf.transcript.slice() });
      hfShowResult(v, false);
      await speak(announcementFor("denied", lang, "otp-failed").headline);
      return false;
    }
    question = hfT().otpWrong;
  }
}
function hfShowResult(v, granted) {
  $("#hfOverlay").classList.remove("hidden");
  $("#hfResidentBtn").classList.add("hidden");
  $("#hfOptions").innerHTML = "";
  $("#hfQuestion").textContent = granted
    ? announcementFor("inside", lang, "", v.name).headline
    : announcementFor("denied", lang, v.denyReason).headline;
  const box = $("#hfResult");
  box.innerHTML = resultHtml(v, granted);
  box.classList.remove("hidden");
  $("#hfDoneBtn").classList.remove("hidden");
  setSteps("hfSteps", "pass");
  drawPassPatterns(box);
}
function hfOpenResident() {
  $("#hfOverlay").classList.add("hidden");
  showView("resident");
}
async function hfVisitorFlow(session) {
  const d = hf.details;
  setSteps("hfSteps", "details");
  d.name = await hfAskName(hfT().name); hfChecklist();
  d.flat = await hfAskFlat(hfT().flat); hfChecklist();
  const purposeAnswer = await hfAsk(hfT().purpose);
  if (purposeAnswer?.cancelled) throw { cancelled: true };
  d.purpose = String(purposeAnswer).replace(/[.,]$/, "").trim() || "Visit";
  hfChecklist();
  for (let i = 0; i < 3; i++) {
    const answer = await hfAsk(i === 0 ? hfT().mobile : hfT().mobileWrong);
    if (answer?.cancelled) throw { cancelled: true };
    const digits = spokenDigits(answer);
    d.phone = digits.length > 10 ? digits.slice(-10) : digits;
    if (validMobile(d.phone)) break;
    if (i === 2) d.phone = d.phone || "";
  }
  hfChecklist();
  if (db.blocked.includes(d.phone)) {
    const v = newVisit({ name: d.name, flat: d.flat, phone: d.phone, purpose: d.purpose,
      category: d.category, photo: entry.photo, status: "denied", denyReason: "blocked",
      handsFree: true, transcript: hf.transcript.slice() });
    hfShowResult(v, false);
    await speak(announcementFor("denied", lang, "blocked").headline);
    return;
  }
  if (!(await hfOtpStep(session))) return;
  if (db.settings.idPhoto && sensor.stream) {
    $("#hfQuestion").textContent = hfT().idPhoto;
    await speak(hfT().idPhoto);
    await new Promise((r) => setTimeout(r, 2000));
    try { entry.idPhoto = captureFrame($("#sensorVideo"), 1024); } catch {}
  }
  const flatObj = findFlat(d.flat);
  const decision = approvalDecision({ category: d.category, dnd: !!flatObj?.dnd,
    blocked: db.blocked.includes(d.phone) });
  const v = newVisit({ name: d.name, flat: d.flat, phone: d.phone, purpose: d.purpose,
    category: d.category, photo: entry.photo, idPhoto: entry.idPhoto || "",
    status: decision.status, denyReason: decision.denyReason,
    otpVerified: !!entry.otpVerified, otpVerifiedAt: entry.otpVerifiedAt || null,
    handsFree: true, transcript: hf.transcript.slice(),
    entryAt: decision.status === "inside" ? Date.now() : null });
  hf.visitId = v.id;
  if (decision.status === "denied") {
    hfShowResult(v, false);
    await speak(announcementFor("denied", lang, v.denyReason).headline);
    return;
  }
  setSteps("hfSteps", "approval");
  $("#hfQuestion").textContent = announcementFor("waiting", lang).headline;
  $("#hfResidentBtn").classList.remove("hidden");
  await speak(announcementFor("waiting", lang).headline);
  await new Promise((resolve) => {
    waitForApproval(v.id, (final) => { hfShowResult(final, final.status === "inside"); resolve(); });
  });
}
async function hfOwnerFlow(session) {
  setSteps("hfSteps", "details");
  const name = await hfAskName(hfT().ownerName);
  hf.details.name = name; hfChecklist();
  const flat = await hfAskFlat(hfT().ownerFlat);
  hf.details.flat = flat; hfChecklist();
  const flatObj = findFlat(flat);
  if (!flatObj?.pinHash) {
    $("#hfQuestion").textContent = hfT().pinNotSet;
    await speak(hfT().pinNotSet);
    $("#hfDoneBtn").classList.remove("hidden");
    return;
  }
  for (let i = 0; i < 3; i++) {
    const answer = await hfAsk(hfT().pinAsk, { sensitive: true });
    if (answer?.cancelled) throw { cancelled: true };
    const pin = spokenDigits(answer);
    if (await pinMatches(pin, flatObj.pinHash)) {
      const v = newVisit({ name, flat, phone: flatObj.phone || "", purpose: "Flat owner entry",
        category: "flat-owner", photo: entry.photo, status: "inside", entryAt: Date.now(),
        approver: "flat-owner-self", handsFree: true, transcript: hf.transcript.slice() });
      hfShowResult(v, true);
      await speak(hfT().welcomeHome(name, flat));
      return;
    }
    await speak(hfT().pinWrong);
  }
  $("#hfDoneBtn").classList.remove("hidden");
}
async function hfOutFlow(session) {
  setSteps("hfSteps", "details");
  const name = await hfAskName(hfT().exitName);
  hf.details.name = name; hfChecklist();
  let last4 = "";
  for (let i = 0; i < 3; i++) {
    const answer = await hfAsk(hfT().exitLast4, { sensitive: true });
    if (answer?.cancelled) throw { cancelled: true };
    last4 = spokenDigits(answer).slice(-4);
    if (last4.length === 4) break;
  }
  const res = performOuting(name, last4, entry.photo, hf.transcript.slice());
  $("#hfOverlay").classList.remove("hidden");
  $("#hfOptions").innerHTML = "";
  const box = $("#hfResult");
  if (res.ok) {
    $("#hfQuestion").textContent = outingAnnouncement(res.visit.name, lang, true);
    box.innerHTML = `<div class="result-emoji">👋</div>
      <h2 class="granted">${esc(outingAnnouncement(res.visit.name, lang, true))}</h2>
      <p class="muted">Inside duration: <b>${humanDuration(res.durationMs, lang)}</b> (${fmtHMS(res.durationMs)})</p>`;
    box.classList.remove("hidden");
    $("#hfDoneBtn").classList.remove("hidden");
    setSteps("hfSteps", "pass");
    await speak(outingAnnouncement(res.visit.name, lang, true));
  } else {
    $("#hfQuestion").textContent = outingAnnouncement(name, lang, false);
    box.innerHTML = `<div class="result-emoji">⛔</div>
      <h2 class="declined">${esc(outingAnnouncement(name, lang, false))}</h2>
      <p class="muted">Attempt admin history lo save ayyindi.</p>`;
    box.classList.remove("hidden");
    $("#hfDoneBtn").classList.remove("hidden");
    await speak(outingAnnouncement(name, lang, false));
  }
  updateInsideCount();
}
async function startHandsFree() {
  if (hf.active) return;
  hf.active = true;
  hf.session++;
  const session = hf.session;
  hf.details = { name: "", flat: "", phone: "", purpose: "", category: "visitor", direction: "in" };
  hf.transcript = []; hf.visitId = null;
  entry = { category: "visitor", photo: "", idPhoto: "", guestPass: false,
    otpState: null, otpVerified: false, otpVerifiedAt: null, handsFree: true, transcript: hf.transcript };
  $("#hfOverlay").classList.remove("hidden");
  $("#hfResult").classList.add("hidden"); $("#hfResult").innerHTML = "";
  $("#hfDoneBtn").classList.add("hidden");
  $("#hfResidentBtn").classList.add("hidden");
  $("#hfDemoSms").classList.add("hidden");
  $("#hfPhoto").classList.add("hidden");
  $("#hfVideo").classList.remove("hidden");
  $("#hfHeard").textContent = ""; $("#hfTyped").value = "";
  $("#hfTranscript").innerHTML = "";
  hfChecklist();
  try {
    await hfCaptureFirst(session);
    if (session !== hf.session) return;
    let intent = { branch: "unknown" };
    for (let i = 0; i < 2 && intent.branch === "unknown"; i++) {
      const answer = await hfAsk(i === 0 ? hfT().direction : hfT().directionAgain, {
        options: [
          { value: "come in visitor", label: "🧑 Come in", sub: "లోపలికి వస్తున్నాను" },
          { value: "flat owner", label: "🏠 Flat owner", sub: "నేను ఫ్లాట్ యజమానిని" },
          { value: "outing going out", label: "🚪 Outing", sub: "బయటకు వెళ్తున్నాను" },
          { value: "delivery", label: "📦 Delivery", sub: "డెలివరీ / పార్సెల్" },
          { value: "service", label: "🛠️ Service", sub: "సర్వీస్ / రిపేర్" },
          { value: "cab", label: "🚕 Cab", sub: "క్యాబ్ / వాహనం" }
        ]
      });
      if (answer?.cancelled) throw { cancelled: true };
      intent = parseGateIntent(answer);
    }
    if (intent.branch === "unknown") intent = { branch: "in", category: "visitor", direction: "in" };
    hf.details.category = intent.category || "visitor";
    hf.details.direction = intent.direction;
    entry.category = hf.details.category;
    if (intent.branch === "owner") await hfOwnerFlow(session);
    else if (intent.branch === "out") await hfOutFlow(session);
    else await hfVisitorFlow(session);
  } catch (e) {
    if (session !== hf.session) return;
    if (!e?.cancelled) console.warn("hands-free error", e);
  } finally {
    if (session === hf.session) {
      hf.needLeave = true;
      hf.cooldownUntil = Date.now() + 20000;
      setOrb("");
    }
  }
}
function closeHandsFree() {
  hf.session++;
  hf.active = false;
  hfResolveInput({ cancelled: true });
  if (hf.uploadResolver) { hf.uploadResolver(null); hf.uploadResolver = null; }
  try { speechSynthesis.cancel(); } catch {}
  $("#hfOverlay").classList.add("hidden");
  showView("gate");
}
function cancelHandsFree() {
  clearInterval(approvalPoll);
  if (hf.visitId) {
    reloadDB();
    const v = db.visits.find((x) => x.id === hf.visitId);
    if (v && v.status === "waiting") updateVisit(v.id, { status: "abandoned", denyReason: "cancelled" });
  }
  closeHandsFree();
}

/* ---------------- init ---------------- */
loadDB();
applyLang();
flatOptions($("#fFlat"));
flatOptions($("#resFlat"));
showView("gate");
updateSensorUI();
window.addEventListener("storage", (e) => {
  if (e.key !== DB_KEY) return;
  reloadDB(); updateInsideCount();
  if (currentView === "inside") renderInside();
  if (currentView === "resident" && residentFlat) renderResident();
  if (currentView === "admin" && adminLoggedIn) renderAdmin();
});
