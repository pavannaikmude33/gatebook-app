"use strict";
/* GateBook — Smart Apartment Gate (entry pass system)
   Person arrives -> clear photo capture (no video recording) -> details
   -> mobile OTP -> flat-owner approval -> permission granted + entry pass.
   Outing needs name + last 4 mobile digits matching the inside record.
   voice direction + details -> automatic submit -> flat-owner permission
   -> QR entry pass issued. Phone is for record / blocked checks only.
   Single-device demo database in localStorage; see README. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DB_KEY = "gatebook_db_v1";
const OLD_DB_KEY = "dwaram_gate_db_v1"; // pre-rename storage, migrated on load
const DAY = 86400000;

/* ---------- i18n (gate screens) ---------- */
const I18N = {
  en: { tagline:"Smart Apartment Gate", navGate:"Gate", navInside:"Inside Now", navResident:"Resident", navAdmin:"Admin",
    heroEyebrow:"One sentence. One photo. One QR pass.", heroTitle:"Welcome to the gate",
    heroSub:"Clear photo first, then details and mobile OTP — the flat owner approves and you get a QR entry pass to go inside.",
    mVisitor:"Visitor", mVisitorSub:"Guest visiting a flat", mDelivery:"Delivery", mDeliverySub:"Parcel, food, courier",
    mCab:"Cab / Vehicle", mCabSub:"Pickup or drop", mService:"Service Staff", mServiceSub:"Repair, maid, plumber",
    mResident:"Resident In / Out", mResidentSub:"I live here", mExit:"Outing / Exit", mExitSub:"Name + last 4 mobile digits",
    havePass:"Have a guest pass code?", havePassSub:"Enter the 6-digit code the flat owner sent you. No waiting for approval.",
    usePass:"Use pass", privacyNote:"🔒 Your photo is taken for gate security. No video is recorded. ID-card photos are visible only to the admin and are deleted after 30 days.",
    back:"Back", stSpeak:"Speak", stPhoto:"Photo", stApproval:"Approval", stPass:"Entry Pass",
    speakTitle:"say it in one sentence", speakHint:"Example: “My name is Ravi, going to flat 402, phone 9876543210, came to deliver a parcel.”",
    sentenceLabel:"Your sentence (speak or type)", fillDetails:"Fill my details", hearPrompt:"Hear prompt",
    checkDetails:"Check your details", fName:"Full name", fFlat:"Flat / room number", fPhone:"Mobile number (10 digits)",
    fVehicle:"Vehicle number (if any)", fReason:"Reason for visit", continuePhoto:"Continue to photo",
    photoTitle:"Photo time", facePhoto:"Your photo", startCamera:"Start camera", takePhoto:"Take photo", retake:"Retake",
    uploadPhoto:"Upload instead", idPhoto:"ID card photo",
    idHint:"Hold your ID card in front of the camera. If it is Aadhaar, cover the first 8 digits with your fingers.",
    idGuideText:"Hold ID card inside this box", captureId:"Capture ID card", uploadId:"Upload ID",
    requestEntry:"Request entry", waitingTitle:"Waiting for flat owner approval…",
    waitingHint:"Please wait at the gate. This screen updates automatically.", cancelWait:"Cancel and go back",
    exitTitle:"Outing / Exit — name + last 4 mobile digits", scanQr:"Scan QR with camera", stop:"Stop", orTypeCode:"Or type your pass code",
    exitHint:"Name and last 4 mobile digits must match your entry record. QR pass scan is an alternative.",
    passCode:"Pass code (alternative)", markExit:"Mark my exit",
    insideTitle:"Inside now", insideEmpty:"Nobody is inside right now. 🎉",
    residentTitle:"Resident", residentHint:"Choose your flat and enter your resident PIN (given by the admin).",
    resPin:"Resident PIN", login:"Login", logout:"Logout", waitingApprovals:"Waiting for your approval",
    guestPass:"Guest pass", guestPassHint:"Expecting someone? Make a one-time code and send it to them.",
    validFor:"Valid for", createPass:"Create pass code", todayVisitors:"Today's visitors to your flat",
    footerNote:"Photos auto-delete after 30 days. No video recording.",
    sensorTitle:"Gate sensor camera" },
  te: { tagline:"స్మార్ట్ అపార్ట్‌మెంట్ గేట్", navGate:"గేట్", navInside:"లోపల ఉన్నవారు", navResident:"నివాసి", navAdmin:"అడ్మిన్",
    heroEyebrow:"ఒక వాక్యం. ఒక ఫోటో. ఒక QR పాస్.", heroTitle:"గేట్‌కు స్వాగతం",
    heroSub:"మీరు ఎవరో నొక్కండి, ఒక వాక్యం చెప్పండి, ఫోటో తీయండి — ఫ్లాట్ యజమాని ఒప్పుకుంటే బయటకు వెళ్ళడానికి QR పాస్ వస్తుంది.",
    mVisitor:"సందర్శకుడు", mVisitorSub:"ఫ్లాట్‌కు వచ్చిన అతిథి", mDelivery:"డెలివరీ", mDeliverySub:"పార్సెల్, ఆహారం, కొరియర్",
    mCab:"క్యాబ్ / వాహనం", mCabSub:"పికప్ లేదా డ్రాప్", mService:"సర్వీస్ సిబ్బంది", mServiceSub:"రిపేర్, పనిమనిషి, ప్లంబర్",
    mResident:"నివాసి లోపలికి / బయటకు", mResidentSub:"నేను ఇక్కడే ఉంటాను", mExit:"బయటకు / ఎగ్జిట్", mExitSub:"పేరు + మొబైల్ చివరి 4 అంకెలు",
    havePass:"గెస్ట్ పాస్ కోడ్ ఉందా?", havePassSub:"ఫ్లాట్ యజమాని పంపిన 6 అంకెల కోడ్ ఇవ్వండి. ఆమోదం కోసం వేచి ఉండక్కర్లేదు.",
    usePass:"పాస్ వాడండి", privacyNote:"🔒 మీ ఫోటో గేట్ భద్రత కోసం తీస్తారు. వీడియో రికార్డ్ కాదు. ID కార్డు ఫోటోలు అడ్మిన్ మాత్రమే చూస్తారు, 30 రోజుల తర్వాత తొలగిస్తారు.",
    back:"వెనుకకు", stSpeak:"చెప్పండి", stPhoto:"ఫోటో", stApproval:"ఆమోదం", stPass:"ఎంట్రీ పాస్",
    speakTitle:"ఒక వాక్యంలో చెప్పండి", speakHint:"ఉదాహరణ: “నా పేరు రవి, 402 ఫ్లాట్‌కు వచ్చాను, ఫోన్ 9876543210, పార్సెల్ ఇవ్వడానికి.”",
    sentenceLabel:"మీ వాక్యం (మాట్లాడండి లేదా టైప్ చేయండి)", fillDetails:"నా వివరాలు నింపండి", hearPrompt:"వినండి",
    checkDetails:"మీ వివరాలు సరిచూడండి", fName:"పూర్తి పేరు", fFlat:"ఫ్లాట్ నంబర్", fPhone:"ఫోన్ (10 అంకెలు)",
    fVehicle:"వాహన నంబర్ (ఉంటే)", fReason:"వచ్చిన కారణం", continuePhoto:"ఫోటోకు వెళ్ళండి",
    photoTitle:"ఫోటో సమయం", facePhoto:"మీ ఫోటో", startCamera:"కెమెరా మొదలుపెట్టండి", takePhoto:"ఫోటో తీయండి", retake:"మళ్ళీ తీయండి",
    uploadPhoto:"అప్‌లోడ్ చేయండి", idPhoto:"ID కార్డు ఫోటో",
    idHint:"ID కార్డును కెమెరా ముందు పట్టుకోండి. ఆధార్ అయితే మొదటి 8 అంకెలను వేళ్ళతో కప్పండి.",
    idGuideText:"ID కార్డును ఈ బాక్స్‌లో పట్టుకోండి", captureId:"ID కార్డు ఫోటో తీయండి", uploadId:"ID అప్‌లోడ్",
    requestEntry:"ఎంట్రీ అడగండి", waitingTitle:"ఫ్లాట్ యజమాని ఆమోదం కోసం వేచి ఉంది…",
    waitingHint:"గేట్ దగ్గర వేచి ఉండండి. ఈ స్క్రీన్ ఆటోమేటిక్‌గా మారుతుంది.", cancelWait:"రద్దు చేసి వెనుకకు",
    exitTitle:"బయటకు — పేరు + మొబైల్ చివరి 4 అంకెలు", scanQr:"కెమెరాతో QR స్కాన్ చేయండి", stop:"ఆపండి", orTypeCode:"లేదా పాస్ కోడ్ టైప్ చేయండి",
    exitHint:"పేరు మరియు మొబైల్ చివరి 4 అంకెలు మీ ఎంట్రీ రికార్డుతో సరిపోవాలి. QR పాస్ ప్రత్యామ్నాయం.",
    passCode:"పాస్ కోడ్ / ఫోన్ చివరి 4 అంకెలు", markExit:"నా ఎగ్జిట్ నమోదు చేయండి",
    insideTitle:"ఇప్పుడు లోపల ఉన్నవారు", insideEmpty:"ఇప్పుడు లోపల ఎవరూ లేరు. 🎉",
    residentTitle:"నివాసి", residentHint:"మీ ఫ్లాట్ ఎంచుకుని, అడ్మిన్ ఇచ్చిన PIN ఇవ్వండి.",
    resPin:"నివాసి PIN", login:"లాగిన్", logout:"లాగౌట్", waitingApprovals:"మీ ఆమోదం కోసం వేచి ఉన్నవారు",
    guestPass:"గెస్ట్ పాస్", guestPassHint:"ఎవరైనా వస్తున్నారా? ఒకసారి వాడే కోడ్ చేసి వారికి పంపండి.",
    validFor:"చెల్లుబాటు", createPass:"పాస్ కోడ్ చేయండి", todayVisitors:"ఈరోజు మీ ఫ్లాట్‌కు వచ్చినవారు",
    footerNote:"ఫోటోలు 30 రోజుల తర్వాత తొలగుతాయి. వీడియో రికార్డ్ కాదు.",
    sensorTitle:"గేట్ సెన్సార్ కెమెరా" }
};
let lang = "en";
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
function applyLang() {
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $("#langBtn").textContent = lang === "en" ? "తెలుగు" : "English";
  document.documentElement.lang = lang === "te" ? "te" : "en";
}

/* ---------- database ---------- */
function seedDB() {
  return {
    adminPinHash: null,
    flats: [
      { id: uid(), flat: "101", resident: "Sample Resident 101", phone: "", pinHash: null },
      { id: uid(), flat: "202", resident: "Sample Resident 202", phone: "", pinHash: null },
      { id: uid(), flat: "402", resident: "Sample Resident 402", phone: "", pinHash: null }
    ],
    visits: [], passes: [], blocked: [],
    settings: { approval: true, idVisitor: true, idDelivery: false, overstay: 8, lang: "en",
      approvalTimeout: 120, timeoutAction: "deny", adminCanApprove: false, otpRequired: true,
      sensor: true, sensitivity: "medium", stopSeconds: 10,
      autoVoice: true, handsFreeEnabled: false, hfTimeout: 8, greetingText: "" }
  };
}
let db;
function loadDB() {
  try {
    let raw = localStorage.getItem(DB_KEY);
    if (!raw) { // migrate pre-rename storage once
      const old = localStorage.getItem(OLD_DB_KEY);
      if (old) { raw = old; localStorage.setItem(DB_KEY, old); localStorage.removeItem(OLD_DB_KEY); }
    }
    db = JSON.parse(raw) || seedDB();
  } catch { db = seedDB(); }
  // normalize older saves
  const defaults = seedDB();
  db.settings = { ...defaults.settings, ...(db.settings || {}) };
  // Mandatory flat-owner approval: these can never be switched off.
  db.settings.approval = true;
  db.settings.timeoutAction = "deny";
  if (db.settings.otpRequired === undefined) db.settings.otpRequired = true; // mobile OTP default ON
  db.visits.forEach((v) => { if (!v.passStatus) v.passStatus = passStatusFor(v); });
  // Video recording removed: delete legacy clip metadata/settings/audio.
  delete db.clips;
  ["audio","maxClip","recordMode","clipRetention"].forEach((k) => delete db.settings[k]);
  db.visits.forEach((v) => { delete v.clipIds; delete v.audio; });
  try { indexedDB.deleteDatabase("gatebook_clips_v1"); } catch {}
  db.flats.forEach((f) => { f.prefs = { dnd: false, ...(f.prefs || {}) }; f.prefs.autoDelivery = false; });
  // privacy: strip ID photos older than 30 days
  const cutoff = Date.now() - 30 * DAY;
  db.visits.forEach((v) => { if (v.createdAt < cutoff) { v.idPhoto = ""; } });
  lang = db.settings.lang || "en";
  saveDB();
}
function saveDB() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  catch (e) { toast("Storage full — old records may need clearing in Admin."); }
}
function reloadDB() { try { db = JSON.parse(localStorage.getItem(DB_KEY)) || db; } catch {} }

/* ---------- utils ---------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function fmtTime(ts) { return ts ? new Date(ts).toLocaleString("en-IN", { day:"numeric", month:"short", hour:"numeric", minute:"2-digit" }) : "—"; }
function duration(ms) {
  if (!ms || ms < 0) return "—";
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
}
/* APPROVAL-LOGIC-START (pure, unit-testable) */
function fmtHMS(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}
function humanDuration(ms, language = "en") {
  const totalMin = Math.max(0, Math.round((ms || 0) / 60000));
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  if (language === "te") return h ? `${h} గంటలు ${m} నిమిషాలు` : `${m} నిమిషాలు`;
  return h ? `${h} hour${h === 1 ? "" : "s"} ${m} minute${m === 1 ? "" : "s"}`
           : `${m} minute${m === 1 ? "" : "s"}`;
}
function insideDurationMs(v, now = Date.now()) {
  if (!v || !v.entryAt) return 0;
  return Math.max(0, (v.exitAt || now) - v.entryAt);
}
function durationMinutes(ms) { return Math.round((ms || 0) / 60000); }
// Mandatory approval gate. Non-residents can NEVER be granted without
// flat-owner approval (or an owner-created guest pass = pre-approval).
function approvalDecision(o = {}) {
  const category = o.category || "visitor";
  if (o.blocked) return { status: "denied", needsApproval: false, approver: "", denyReason: "blocked", preApproved: false };
  if (category === "flat-owner" || o.mode === "Resident")
    return { status: "inside", needsApproval: false, approver: "flat-owner-self", denyReason: "", preApproved: false };
  if (o.guestPass)
    return { status: "inside", needsApproval: false, approver: "guest-pass", denyReason: "", preApproved: true };
  if (o.dnd) return { status: "denied", needsApproval: false, approver: "", denyReason: "owner-dnd", preApproved: false };
  return { status: "waiting", needsApproval: true, approver: "", denyReason: "", preApproved: false };
}
// Entry-pass status. A pass is issued only on flat-owner approval
// (or owner-created guest pass); exit closes it as used/exited.
function passStatusFor(v, now = Date.now()) {
  if (!v) return "not-issued";
  if (v.status === "inside") return "active";
  if (v.status === "exited") return "exited";
  if (v.status === "waiting") return "pending-approval";
  if (v.status === "denied") return "rejected";
  return "expired"; // incomplete / abandoned: no usable pass
}
function guestPassStatus(p, now = Date.now()) {
  if (!p) return "expired";
  if (p.used) return "used";
  return p.validUntil > now ? "active" : "expired";
}
function entryPassPayload(v) {
  return JSON.stringify({ app: "gatebook", type: "entry-pass", code: v.code,
    name: v.name, flat: v.flat, entryAt: v.entryAt || v.createdAt });
}
function announcementFor(status, language = "en", denyReason = "", name = "") {
  const te = language === "te";
  if (status === "inside" || status === "granted") {
    const who = String(name || "").trim();
    const headline = te
      ? `అనుమతి మంజూరు అయింది.${who ? " ధన్యవాదాలు, " + who + "." : ""} అంగీకరించబడింది. లోపలికి వెళ్ళండి.`
      : `Permission granted.${who ? " Thank you, " + who + "." : ""} Accepted. Please go inside.`;
    return { headline, spoken: headline,
      sub: te ? "ఫ్లాట్ యజమాని అనుమతి ఇచ్చారు." : "The flat owner has given permission." };
  }
  if (status === "waiting") return {
    headline: te ? "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను." : "Please wait. Asking flat owner permission.",
    spoken: te ? "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను." : "Please wait. Asking flat owner permission.",
    sub: "" };
  const subs = {
    "owner-timeout": te ? "ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేయండి." : "The flat owner did not respond. Please call the owner.",
    "owner-dnd": te ? "ఫ్లాట్ యజమాని ఇప్పుడు సందర్శకులను అనుమతించడం లేదు." : "The flat owner is not accepting visitors right now.",
    "blocked": te ? "ఈ ఫోన్ నంబర్ బ్లాక్ చేయబడింది." : "This phone number is blocked.",
    "otp-failed": te ? "మొబైల్ OTP ధృవీకరణ విఫలమైంది. ఎంట్రీ ఇవ్వలేదు." : "Mobile OTP verification failed. Entry is not granted.",
    "owner-denied": te ? "ఫ్లాట్ యజమాని అనుమతి ఇవ్వలేదు." : "The flat owner did not give permission."
  };
  return {
    headline: te ? "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది." : "Declined. Your permission is rejected.",
    spoken: te ? "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది." : "Declined. Your permission is rejected.",
    sub: subs[denyReason] || subs["owner-denied"] };
}
// Capture-first flow order: details may only be asked after photo capture
// (or after the manual/upload fallback is resolved).
function nextCaptureAction(o = {}) {
  if (o.captured || o.fallbackResolved) return "ask-details";
  if (!o.personPresent && o.attempts > 0) return "abandoned";
  if ((o.attempts || 0) >= 3) return "fallback";
  return "capture";
}
function canAskDetails(o = {}) { return nextCaptureAction(o) === "ask-details"; }

// ---- Mobile OTP (pure, unit-testable) ----
// 6-digit code, 5-minute expiry, max 3 attempts, 30s resend cooldown.
// DEMO delivery only in this static build (labelled DEMO SMS inbox);
// real SMS needs a server provider (MSG91/Twilio). Never claim real SMS.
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
// ---- Outing / exit verification (pure, unit-testable) ----
// Exit permission ONLY when the spoken/typed name matches (case-insensitive,
// reasonable fuzzy/partial) AND the last 4 mobile digits match the SAME
// inside entry record. Otherwise permission is denied and logged.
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
  // first-name match (exact or 1-2 edits) + no conflicting extra token
  const firstOk = xt[0] === yt[0] ||
    (xt[0].length >= 4 && yt[0].length >= 4 && editDistance(xt[0], yt[0]) <= (xt[0].length >= 7 ? 2 : 1));
  if (!firstOk) return false;
  if (xt.length === 1 || yt.length === 1) return true;
  return xt.some((t) => yt.includes(t)) ||
    xt.some((t) => yt.some((u) => t.length >= 4 && u.length >= 4 && editDistance(t, u) <= 1));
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
// ---- Clear photo capture quality (pure, unit-testable) ----
// Metrics from a sampled frame: brightness 0-255, variance (contrast std),
// sharpness (mean adjacent-pixel difference). Blurry/dark frames retake.
function frameQualityScore(m = {}) {
  const brightness = Number(m.brightness ?? 0), variance = Number(m.variance ?? 0),
        sharpness = Number(m.sharpness ?? 0);
  const brightPenalty = brightness < 45 ? (45 - brightness) * 1.5
    : brightness > 225 ? (brightness - 225) * 1.5 : 0;
  return Math.round((variance * 2 + sharpness * 9 - brightPenalty + (m.faceSeen ? 25 : 0)) * 10) / 10;
}
function isClearFrame(m = {}) {
  return Number(m.brightness ?? 0) >= 45 && Number(m.brightness ?? 0) <= 225 &&
    Number(m.variance ?? 0) >= 14 && Number(m.sharpness ?? 0) >= 4;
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
/* APPROVAL-LOGIC-END */
function todayStart() { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); }
async function hashPin(pin, salt = "gatebook") {
  const text = salt + ":" + pin;
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 0; for (const c of text) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  return "simple" + h;
}
async function pinMatches(pin, hash) {
  if (!hash) return false;
  if (await hashPin(pin) === hash) return true;
  return await hashPin(pin, "dwaram") === hash; // PINs created before the rename
}
let toastTimer;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 3600);
}
function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "te" ? "te-IN" : "en-IN"; u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch {}
}
function genPassCode() {
  let code;
  do { code = "GB-" + Math.floor(100000 + Math.random() * 900000); }
  while (db.visits.some((v) => v.code === code && v.status === "inside"));
  return code;
}
function genPin() { return String(Math.floor(1000 + Math.random() * 9000)); }
function categoryForMode(mode) {
  return { Visitor: "visitor", Delivery: "delivery", Service: "service", Cab: "cab", Resident: "flat-owner" }[mode] || "visitor";
}
function visitCategory(v) { return v.category || categoryForMode(v.mode); }
function visitDirection(v) { return v.direction || "in"; }

/* ---------- navigation ---------- */
let currentView = "gate";
function show(view) {
  currentView = view;
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  $$(".topnav [data-nav]").forEach((b) => b.classList.toggle("on", b.dataset.nav === view));
  if (view !== "entry") stopCamera();
  if (view !== "exit") stopScan();
  if (view === "inside") renderInside();
  if (view === "resident") renderResident();
  if (view === "admin") renderAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
  updateInsideCount();
}
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-nav]");
  if (nav) show(nav.dataset.nav);
});
$("#langBtn").addEventListener("click", () => {
  lang = lang === "en" ? "te" : "en";
  db.settings.lang = lang; saveDB(); applyLang();
});
function tickClock() {
  const now = new Date();
  $("#clockTime").textContent = now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  $("#clockDate").textContent = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
}
setInterval(tickClock, 20000);
function updateInsideCount() {
  $("#insideCount").textContent = db.visits.filter((v) => v.status === "inside").length;
}
window.addEventListener("storage", (e) => { if (e.key === DB_KEY) { reloadDB(); refreshLive(); } });
function refreshLive() {
  updateInsideCount();
  if (currentView === "inside") renderInside();
  if (currentView === "resident" && residentFlat) renderResidentHome();
  if (currentView === "admin" && adminLoggedIn) renderAdminHome();
}
setInterval(refreshLive, 15000);
// Inside-time ticker: durations are always computed from saved entryAt
// timestamps (survive reload), ticking every second on screen.
setInterval(() => {
  const now = Date.now();
  $$("[data-inside-since]").forEach((el) => {
    const since = Number(el.dataset.insideSince);
    if (since) el.textContent = fmtHMS(now - since);
  });
  $$("[data-overstay-since]").forEach((el) => {
    const since = Number(el.dataset.overstaySince);
    if (since && now - since > db.settings.overstay * 3600000) el.classList.add("over");
  });
}, 1000);

/* ---------- one-sentence parsing ---------- */
const REASON_RULES = [
  [/parcel|delivery|deliver|courier|food|order|package|పార్సెల్|డెలివరీ/i, "Parcel delivery"],
  [/cab|taxi|pickup|pick up|drop|uber|ola|క్యాబ్/i, "Cab pickup/drop"],
  [/repair|service|plumber|electrician|ac |technician|fix|రిపేర్|సర్వీస్/i, "Repair / service"],
  [/maid|cook|clean|househelp|పనిమనిషి/i, "Maid / house help"],
  [/friend|visit|guest|relative|brother|sister|uncle|aunt|స్నేహితు|చూడడానికి|కలవడానికి/i, "Visiting"],
  [/rent|broker|house hunt|flat chud|అద్దె/i, "House / rent enquiry"],
  [/school|tuition|class|ట్యూషన్/i, "Tuition / class"]
];
function parseSentence(text) {
  const s = " " + text.replace(/\s+/g, " ").trim() + " ";
  const out = { name: "", flat: "", phone: "", vehicle: "", reason: "" };
  const phone = s.replace(/[\s-]/g, "").match(/(?:\+?91)?([6-9]\d{9})/);
  if (phone) out.phone = phone[1];
  const flatM = s.match(/flat\s*(?:no\.?|number)?\s*([A-Za-z]?\d{1,4})/i)
    || s.match(/(\d{1,4})\s*(?:flat|ఫ్లాట్)/i)
    || s.match(/going to\s+([A-Za-z]?\d{2,4})/i)
    || s.match(/room\s*(?:no\.?)?\s*(\d{1,4})/i);
  if (flatM) out.flat = flatM[1].toUpperCase();
  const veh = s.toUpperCase().replace(/[\s-]/g, "").match(/([A-Z]{2}\d{1,2}[A-Z]{1,2}\d{4})/);
  if (veh) out.vehicle = veh[1];
  const nameM = s.match(/(?:my name is|i am|i'm|this is|name is|nenu|naa peru|na peru|నా పేరు)\s+([A-Za-zఀ-౿]+(?:\s+[A-Za-zఀ-౿]+)?)/i);
  if (nameM) {
    out.name = nameM[1].replace(/\b(going|coming|from|flat|phone|to|ki|కు|వచ్చాను)\b.*$/i, "").trim();
    out.name = out.name.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  for (const [re, label] of REASON_RULES) if (re.test(s)) { out.reason = label; break; }
  if (!out.reason) {
    const why = s.match(/(?:came to|come to|here to|for|kosam|కోసం)\s+(.{3,60})/i);
    if (why) out.reason = why[1].replace(/[.,]$/, "").trim();
  }
  return out;
}


/* ---------- entry flow state ---------- */
let entry = null; // {mode, photo, idPhoto, guestPass}
let camStream = null, camTarget = "face", waitTimer = null;

function fillFlatSelects() {
  const opts = db.flats.slice().sort((a, b) => a.flat.localeCompare(b.flat, undefined, { numeric: true }))
    .map((f) => `<option value="${esc(f.flat)}">${esc(f.flat)} — ${esc(f.resident)}</option>`).join("");
  $("#fFlat").innerHTML = opts || `<option value="">No flats yet — ask admin</option>`;
  $("#resFlat").innerHTML = opts;
  const cur = $("#histFlat").value;
  $("#histFlat").innerHTML = `<option value="">All flats</option>` + db.flats.map((f) => `<option value="${esc(f.flat)}">${esc(f.flat)}</option>`).join("");
  $("#histFlat").value = cur;
}
function idRequiredFor(mode) {
  if (mode === "Resident") return false;
  return (mode === "Visitor" || mode === "Service") ? db.settings.idVisitor : db.settings.idDelivery;
}
function setTimeline(step) {
  const order = ["photo", "speak", "otp", "approval", "pass"]; // clear photo -> details -> mobile OTP -> approval -> entry pass
  $$("#timeline li").forEach((li) => {
    const i = order.indexOf(li.dataset.step), cur = order.indexOf(step);
    li.classList.toggle("on", i === cur);
    li.classList.toggle("done", i < cur);
  });
}
function entryStep(name) {
  ["Speak", "Photo", "Otp", "Wait", "Result"].forEach((n) => $("#entryStep" + n)?.classList.toggle("hidden", n !== name));
  setTimeline({ Speak: "speak", Photo: "photo", Otp: "otp", Wait: "approval", Result: "pass" }[name]);
}
function saveManualDraft(status = "incomplete") {
  if (!entry || !entry.draftVisitId) return;
  const draft = {
    id: entry.draftVisitId, code: entry.draftCode, mode: entry.mode,
    category: entry.category || categoryForMode(entry.mode), direction: entry.direction || "in",
    name: $("#fName")?.value.trim() || "Gate visitor", flat: $("#fFlat")?.value || (entry.guestPass?.flat || ""),
    phone: $("#fPhone")?.value || "", vehicle: $("#fVehicle")?.value.trim().toUpperCase() || "",
    reason: $("#fReason")?.value.trim() || "",
    photo: entry.photo || "", photoCapturedAt: entry.photoCapturedAt || null,
    idPhoto: entry.idPhoto || "",
    status, denyReason: status === "abandoned" ? (entry.abandonReason || "person-left") : "",
    guestPass: !!entry.guestPass, passStatus: status === "denied" ? "rejected" : status === "abandoned" ? "expired" : "pending", handsFree: false,
    otpVerified: !!entry.otpVerified, otpPhone: entry.otpVerified ? ($("#fPhone")?.value || "") : "",
    otpVerifiedAt: entry.otpVerifiedAt || null,
    transcript: [],
    approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: null, exitAt: null
  };
  db.visits = [draft, ...db.visits.filter((v) => v.id !== draft.id)];
  saveDB();
}
function startEntry(mode, guestPass = null) {
  entry = { mode, photo: "", idPhoto: "", guestPass,
    detailsDone: false, photoFallback: false, photoCapturedAt: null,
    otpState: null, otpVerified: false, otpVerifiedAt: null,
    draftVisitId: uid(), draftCode: genPassCode(), draftCreatedAt: Date.now() };
  $("#entryModeTitle").textContent = t("m" + mode) || mode;
  $("#sentenceInput").value = ""; $("#micStatus").textContent = "";
  ["fName", "fPhone", "fVehicle", "fReason", "fResidentPin"].forEach((id) => $("#" + id).value = "");
  entry.category = categoryForMode(mode); entry.direction = "in";
  $("#fCategory").value = entry.category;
  $("#residentPinBox").classList.toggle("hidden", mode !== "Resident");
  $("#detailsError").textContent = ""; $("#photoError").textContent = ""; $("#otpError").textContent = ""; $("#demoSms").classList.add("hidden");
  if (guestPass) $("#fFlat").value = guestPass.flat;
  // CAPTURE FIRST: photo is taken before any detail question is asked.
  entryStep("Photo");
  show("entry");
  preparePhotoStep();
  speak(lang === "te" ? "దయచేసి కెమెరా వైపు చూడండి. ముందు మీ ఫోటో తీస్తాను, తర్వాత వివరాలు అడుగుతాను."
                      : "Please look at the camera. I will capture your photo first, then ask your details.");
  manualAutoCapture();
}
$$(".tile[data-mode]").forEach((tile) => tile.addEventListener("click", () => startEntry(tile.dataset.mode)));
$("#exitTile").addEventListener("click", () => { $("#exitResult").innerHTML = ""; show("exit"); });

$("#guestPassForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = $("#guestPassCode").value.trim();
  const pass = db.passes.find((p) => p.code === code && !p.used && p.validUntil > Date.now());
  if (!pass) { toast(lang === "te" ? "ఈ పాస్ కోడ్ చెల్లదు లేదా గడువు ముగిసింది." : "That pass code is invalid, used, or expired."); return; }
  $("#guestPassCode").value = "";
  startEntry("Visitor", pass);
  toast(lang === "te" ? `పాస్ సరైనది — ఫ్లాట్ ${pass.flat}. ఫోటో, ఫోన్ మాత్రమే కావాలి.` : `Pass accepted for flat ${pass.flat}. Just photo and phone now.`);
});

$("#parseBtn").addEventListener("click", () => {
  const parsed = parseSentence($("#sentenceInput").value);
  if (parsed.name) $("#fName").value = parsed.name;
  if (parsed.phone) $("#fPhone").value = parsed.phone;
  if (parsed.vehicle) $("#fVehicle").value = parsed.vehicle;
  if (parsed.reason) $("#fReason").value = parsed.reason;
  const hintedCat = parseCategory($("#sentenceInput").value, "");
  if (hintedCat && entry.mode !== "Resident") $("#fCategory").value = hintedCat;
  if (parsed.flat) {
    const match = db.flats.find((f) => f.flat.toUpperCase() === parsed.flat);
    if (match) $("#fFlat").value = match.flat;
    else $("#detailsError").textContent = `Flat ${parsed.flat} is not in the list — please choose the correct flat below.`;
  }
  toast(lang === "te" ? "వివరాలు నింపాను — సరిచూడండి." : "Details filled — please check them.");
});
$("#speakPromptBtn").addEventListener("click", () =>
  speak(lang === "te" ? "మీ పేరు, ఏ రూమ్ లేదా ఫ్లాట్‌కు వెళ్తున్నారు, ఎందుకు వచ్చారు, మీరు సందర్శకులా డెలివరీ పార్ట్‌నరా, మీ మొబైల్ నంబర్ చెప్పండి."
                      : "Say your name, which room or flat you are going to, why you came, whether you are a visitor or delivery partner, and your mobile number."));

/* speech recognition */
let recognizer = null;
$("#micBtn").addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $("#micStatus").textContent = "Voice typing is not supported in this browser — please type the sentence."; return; }
  if (recognizer) { recognizer.stop(); return; }
  recognizer = new SR();
  recognizer.lang = lang === "te" ? "te-IN" : "en-IN";
  recognizer.interimResults = true;
  const btn = $("#micBtn");
  recognizer.onstart = () => { btn.classList.add("listening"); $("#micStatus").textContent = lang === "te" ? "వింటున్నాను… మాట్లాడండి" : "Listening… speak now"; };
  recognizer.onresult = (ev) => {
    let text = "";
    for (const r of ev.results) text += r[0].transcript;
    $("#sentenceInput").value = text;
  };
  recognizer.onerror = (ev) => { $("#micStatus").textContent = "Mic error (" + ev.error + ") — please type instead."; };
  recognizer.onend = () => {
    btn.classList.remove("listening"); recognizer = null;
    $("#micStatus").textContent = "";
    if ($("#sentenceInput").value.trim()) $("#parseBtn").click();
  };
  recognizer.start();
});

$("#fCategory").addEventListener("change", () => {
  $("#residentPinBox").classList.toggle("hidden", $("#fCategory").value !== "flat-owner");
});
function otpRequiredForEntry() {
  return !!db.settings.otpRequired && entry.mode !== "Resident" &&
    $("#fCategory")?.value !== "flat-owner" && !!$("#fPhone")?.value;
}
function startManualOtp() {
  const phone = $("#fPhone").value;
  entry.otpState = otpCreate(phone);
  entry.otpVerified = false; entry.otpVerifiedAt = null;
  showDemoSms(phone, entry.otpState.code, "#demoSms");
  $("#otpInput").value = ""; $("#otpError").textContent = "";
  $("#otpPhoneLabel").textContent = phone;
  entryStep("Otp");
  speak(lang === "te"
    ? "మీ మొబైల్‌కు OTP పంపాను. దయచేసి ఆరు అంకెల OTP నమోదు చేయండి."
    : "I have sent an OTP to your mobile. Please enter the six digit OTP.");
}
function showDemoSms(phone, code, selector) {
  const el = $(selector); if (!el) return;
  el.innerHTML = `📩 <strong>DEMO SMS</strong> (no real SMS is sent in this demo build) — ` +
    `GateBook OTP for ${esc(phone)}: <strong class="demo-otp-code">${esc(code)}</strong> · valid 5 minutes. ` +
    `Real SMS needs a server provider (MSG91/Twilio).`;
  el.classList.remove("hidden");
}
function maybeAutoSubmitManual() {
  if (!entry?.detailsDone) return false;
  if (otpRequiredForEntry() && !entry.otpVerified) { startManualOtp(); return true; }
  if (idRequiredFor(entry.mode) && !entry.idPhoto) return false;
  speak(lang === "te" ? "వివరాలు ఆటోమేటిక్‌గా సబ్మిట్ అయ్యాయి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను."
                      : "Details submitted automatically. Asking flat owner permission.");
  $("#submitEntryBtn").click();
  return true;
}
$("#detailsForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  let phone = $("#fPhone").value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (!$("#fFlat").value) { $("#detailsError").textContent = "Choose a flat number."; return; }
  if (entry.mode === "Resident" || $("#fCategory").value === "flat-owner") {
    entry.mode = "Resident";
    // Flat-owner entry: name + flat + resident PIN (phone optional, record only)
    const flatObj = db.flats.find((f) => f.flat === $("#fFlat").value);
    if (!flatObj?.pinHash) { $("#detailsError").textContent = "No resident PIN set for this flat — ask the admin to set it."; return; }
    if (!(await pinMatches($("#fResidentPin").value, flatObj.pinHash))) {
      $("#detailsError").textContent = "Wrong resident PIN. Try again."; return;
    }
    if (!phone && flatObj.phone) phone = String(flatObj.phone).replace(/\D/g, "").slice(-10);
  }
  if (phone && !/^[6-9]\d{9}$/.test(phone)) { $("#detailsError").textContent = "Enter a valid 10-digit phone number."; return; }
  if (!phone && entry.mode !== "Resident" && $("#fCategory").value !== "flat-owner") { $("#detailsError").textContent = "Enter a valid 10-digit phone number."; return; }
  $("#fPhone").value = phone; // mobile is for record/contact + blocked check only
  entry.category = $("#fCategory").value;
  if (entry.category !== "flat-owner")
    entry.mode = { visitor: "Visitor", delivery: "Delivery", service: "Service", cab: "Cab" }[entry.category] || entry.mode;
  entry.detailsDone = true;
  if (entry.otpState && entry.otpState.phone !== phone) { entry.otpVerified = false; entry.otpState = null; }
  saveManualDraft();
  // AUTOMATIC flow: mobile OTP verification first (when enabled), then
  // ID-card photo if required, then automatic submit for owner approval.
  if (!maybeAutoSubmitManual()) {
    entryStep("Photo");
    preparePhotoStep();
    speak(lang === "te" ? "ID కార్డు ఫోటో తీయండి. తర్వాత వివరాలు ఆటోమేటిక్‌గా సబ్మిట్ అవుతాయి."
                        : "Please capture the ID card photo. Then your details will submit automatically.");
    startCamera($("#camVideo"), $("#camStatus")).then((ok) => {
      $("#captureBtn").disabled = !ok; $("#captureIdBtn").disabled = !ok;
    });
  }
});
$("#otpForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const result = otpVerify(entry.otpState, $("#otpInput").value);
  entry.otpState = result.state;
  if (result.ok) {
    entry.otpVerified = true; entry.otpVerifiedAt = Date.now();
    $("#demoSms").classList.add("hidden");
    saveManualDraft();
    toast(lang === "te" ? "OTP ధృవీకరించబడింది ✓" : "Mobile OTP verified ✓");
    speak(lang === "te" ? "OTP ధృవీకరించబడింది. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను."
                        : "OTP verified. Asking flat owner permission.");
    if (!maybeAutoSubmitManual()) {
      entryStep("Photo"); preparePhotoStep();
      speak(lang === "te" ? "ID కార్డు ఫోటో తీయండి." : "Please capture the ID card photo.");
      startCamera($("#camVideo"), $("#camStatus")).then((ok) => {
        $("#captureBtn").disabled = !ok; $("#captureIdBtn").disabled = !ok;
      });
    }
    return;
  }
  const msgs = {
    "wrong-code": `Wrong OTP. ${result.attemptsLeft} attempt(s) left.`,
    "expired": "OTP expired. Tap Resend OTP for a new code.",
    "locked": "Too many wrong OTP attempts. Entry is not granted. Please ask security/admin for help.",
    "no-otp": "Tap Resend OTP to get a code."
  };
  $("#otpError").textContent = msgs[result.reason] || "OTP verification failed.";
  speak(result.reason === "locked"
    ? "Declined. Your permission is rejected. Mobile OTP verification failed."
    : "That OTP is not correct. Please try again.");
  if (result.reason === "locked") {
    saveManualDraft("denied");
    const v = db.visits.find((x) => x.id === entry.draftVisitId);
    if (v) { v.denyReason = "otp-failed"; v.otpVerified = false; saveDB(); showResult(v); }
  }
});
$("#otpResendBtn").addEventListener("click", () => {
  const check = otpCanResend(entry.otpState);
  if (!check.ok) {
    $("#otpError").textContent = `Please wait ${Math.ceil(check.waitMs / 1000)}s before resending OTP.`;
    return;
  }
  startManualOtp();
  toast("New OTP sent (DEMO SMS inbox below).");
});
$("#backToSpeak").addEventListener("click", () => entryStep("Speak"));

/* ---------- camera ---------- */
function updateCaptureFirstUI() {
  const ready = canAskDetails({ captured: !!entry?.photo, fallbackResolved: !!entry?.photoFallback, attempts: entry?.captureAttempts || 0, personPresent: true });
  $("#photoContinueBtn").classList.toggle("hidden", !(!entry.detailsDone && ready));
  $("#submitEntryBtn").classList.toggle("hidden", !entry.detailsDone);
  $("#backToSpeak").classList.toggle("hidden", !entry.detailsDone);
  $("#idCardBox").classList.toggle("hidden", !entry.detailsDone || !idRequiredFor(entry.mode));
  if (entry.photo) $("#captureFirstStatus").textContent =
    (lang === "te" ? "✅ ఫోటో స్పష్టంగా తీశాను. ఇప్పుడు మీ వివరాలు అడుగుతాను." : "✅ Photo captured clearly. Now I will ask your details.");
}
function frameMetrics(videoEl) {
  // Sampled frame quality: brightness, contrast variance, sharpness.
  try {
    const W = 96, H = 72;
    const c = frameMetrics.canvas || (frameMetrics.canvas = document.createElement("canvas"));
    c.width = W; c.height = H;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(videoEl, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    const gray = new Float32Array(W * H);
    let sum = 0;
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      gray[j] = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += gray[j];
    }
    const brightness = sum / gray.length;
    let varSum = 0, sharpSum = 0, sharpN = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const g = gray[y * W + x];
      varSum += (g - brightness) ** 2;
      if (x + 1 < W) { sharpSum += Math.abs(g - gray[y * W + x + 1]); sharpN++; }
      if (y + 1 < H) { sharpSum += Math.abs(g - gray[(y + 1) * W + x]); sharpN++; }
    }
    const metrics = { brightness: Math.round(brightness * 10) / 10,
      variance: Math.round(Math.sqrt(varSum / gray.length) * 10) / 10,
      sharpness: Math.round((sharpSum / Math.max(1, sharpN)) * 100) / 100 };
    metrics.score = frameQualityScore(metrics);
    metrics.clear = isClearFrame(metrics);
    return metrics;
  } catch { return { brightness: 0, variance: 0, sharpness: 0, score: 0, clear: false }; }
}
function frameVariance(videoEl) { return frameMetrics(videoEl).variance; }
const CAMERA_CONSTRAINTS = { facingMode: "user",
  width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
async function manualAutoCapture() {
  if (!entry || entry.photo || entry.detailsDone) { updateCaptureFirstUI(); return; }
  entry.captureAttempts = 0;
  // Sensor may already have captured the person on arrival.
  if (typeof sensor !== "undefined" && sensor.lastPhoto && Date.now() - (sensor.lastPhotoAt || 0) < 120000) {
    entry.photo = sensor.lastPhoto; entry.photoCapturedAt = Date.now();
    $("#facePreview").src = entry.photo; $("#facePreview").classList.remove("hidden");
    $("#camVideo").classList.add("hidden"); $("#retakeBtn").classList.remove("hidden");
    saveManualDraft(); updateCaptureFirstUI();
    speak(lang === "te" ? "ఫోటో స్పష్టంగా తీశాను. ఇప్పుడు మీ వివరాలు చెప్పండి." : "Photo captured clearly. Now please tell me your details.");
    return;
  }
  const ok = await startCamera($("#camVideo"), $("#camStatus"));
  $("#captureBtn").disabled = !ok; $("#captureIdBtn").disabled = !ok;
  if (!ok) { $("#photoFallbackBtn").classList.remove("hidden"); return; }
  while (entry && !entry.photo && !entry.detailsDone && entry.captureAttempts < 3) {
    entry.captureAttempts++;
    // Sample frames, keep the sharpest/brightest candidate; retake if blurry/dark.
    const candidates = [];
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 150));
      if (!entry || entry.photo) return;
      const video = $("#camVideo");
      if (!video.videoWidth) continue;
      const metrics = frameMetrics(video);
      candidates.push({ metrics, img: captureFrame(video) });
      if (isClearFrame(metrics)) break; // clear frame kanipinchagane ventane teesuko
    }
    const best = pickBestFrame(candidates);
    if (best && captureQualityDecision(entry.captureAttempts, best.metrics) === "accept") {
      entry.photo = best.img; entry.photoQuality = best.metrics;
      entry.photoCapturedAt = Date.now();
      $("#facePreview").src = entry.photo; $("#facePreview").classList.remove("hidden");
      $("#camVideo").classList.add("hidden"); $("#retakeBtn").classList.remove("hidden");
      saveManualDraft(); updateCaptureFirstUI();
      speak(lang === "te" ? "ఫోటో స్పష్టంగా తీశాను. ఇప్పుడు మీ వివరాలు చెప్పండి." : "Photo captured clearly. Now please tell me your details.");
      return;
    }
    if (entry.captureAttempts < 3) {
      const dark = best && best.metrics.brightness < 45;
      $("#captureFirstStatus").textContent = dark
        ? "Photo is too dark — please face the light and look at the camera…"
        : "Photo is not clear — please look at the camera and stay still…";
      speak(lang === "te" ? "ఫోటో స్పష్టంగా లేదు. దయచేసి కెమెరా వైపు చూసి స్థిరంగా నిలబడండి."
                          : "The photo is not clear. Please look at the camera and stay still.");
    }
  }
  if (entry && !entry.photo) {
    $("#captureFirstStatus").textContent = "Could not auto-capture a clear photo. Take it manually, upload one, or continue without photo.";
    $("#photoFallbackBtn").classList.remove("hidden");
  }
}
function preparePhotoStep() {
  if (!entry.photo) { $("#facePreview").classList.add("hidden"); $("#camVideo").classList.remove("hidden"); $("#retakeBtn").classList.add("hidden"); }
  else { $("#facePreview").src = entry.photo; $("#facePreview").classList.remove("hidden"); $("#camVideo").classList.add("hidden"); $("#retakeBtn").classList.remove("hidden"); }
  if (!entry.idPhoto) $("#idPreview").classList.add("hidden");
  $("#idGuide").classList.add("hidden");
  camTarget = "face";
  updateCaptureFirstUI();
}
async function startCamera(videoEl, statusEl) {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) { statusEl.textContent = "Camera not available here — use Upload instead. (Camera needs HTTPS or localhost.)"; return false; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
    videoEl.srcObject = camStream;
    await videoEl.play();
    statusEl.textContent = "";
    return true;
  } catch {
    statusEl.textContent = "Camera permission denied — use Upload instead.";
    return false;
  }
}
function stopCamera() {
  if (camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; }
}
function captureFrame(videoEl, maxW = 960) {
  const scale = Math.min(1, maxW / (videoEl.videoWidth || maxW));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((videoEl.videoWidth || maxW) * scale);
  canvas.height = Math.round((videoEl.videoHeight || maxW * 0.75) * scale);
  canvas.getContext("2d").drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.86);
}
function fileToDataUrl(file, maxW = 960) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
$("#photoContinueBtn").addEventListener("click", () => {
  if (!canAskDetails({ captured: !!entry.photo, fallbackResolved: !!entry.photoFallback, attempts: entry.captureAttempts || 0, personPresent: true })) return;
  stopCamera();
  entryStep("Speak");
  speak(lang === "te" ? "ఇప్పుడు మీ పేరు, ఏ రూమ్ లేదా ఫ్లాట్‌కు వెళ్తున్నారు, ఎందుకు వచ్చారు, సందర్శకులా డెలివరీ పార్ట్‌నరా, మొబైల్ నంబర్ చెప్పండి."
                      : "Now please say your name, which room or flat you are going to, why you came, whether you are a visitor or delivery partner, and your mobile number.");
});
$("#photoFallbackBtn").addEventListener("click", () => {
  entry.photoFallback = true; entry.captureAttempts = 3;
  saveManualDraft(); updateCaptureFirstUI();
  $("#photoContinueBtn").click();
});
$("#startCamBtn").addEventListener("click", async () => {
  const ok = await startCamera($("#camVideo"), $("#camStatus"));
  $("#captureBtn").disabled = !ok;
  $("#captureIdBtn").disabled = !ok;
});
$("#captureBtn").addEventListener("click", () => {
  const cd = $("#camCountdown");
  cd.classList.remove("hidden");
  let n = 3; cd.textContent = n;
  const iv = setInterval(() => {
    n--;
    if (n > 0) { cd.textContent = n; return; }
    clearInterval(iv); cd.classList.add("hidden");
    entry.photo = captureFrame($("#camVideo"));
    entry.photoCapturedAt = Date.now(); saveManualDraft(); updateCaptureFirstUI();
    $("#facePreview").src = entry.photo;
    $("#facePreview").classList.remove("hidden");
    $("#camVideo").classList.add("hidden");
    $("#retakeBtn").classList.remove("hidden");
    toast(lang === "te" ? "ఫోటో తీశాను." : "Photo taken.");
  }, 700);
});
$("#retakeBtn").addEventListener("click", () => {
  entry.photo = "";
  $("#facePreview").classList.add("hidden");
  $("#camVideo").classList.remove("hidden");
  $("#retakeBtn").classList.add("hidden");
  if (!camStream) $("#startCamBtn").click();
});
$("#faceUpload").addEventListener("change", async (e) => {
  if (!e.target.files[0]) return;
  entry.photo = await fileToDataUrl(e.target.files[0]);
  entry.photoCapturedAt = Date.now(); saveManualDraft(); updateCaptureFirstUI();
  $("#facePreview").src = entry.photo;
  $("#facePreview").classList.remove("hidden");
  $("#camVideo").classList.add("hidden");
  $("#retakeBtn").classList.remove("hidden");
});
$("#captureIdBtn").addEventListener("click", async () => {
  if ($("#camVideo").classList.contains("hidden")) { // face already captured; reopen live view for ID
    $("#camVideo").classList.remove("hidden");
    $("#facePreview").classList.add("hidden");
    if (!camStream) await startCamera($("#camVideo"), $("#camStatus"));
  }
  $("#idGuide").classList.remove("hidden");
  $("#camStatus").textContent = lang === "te" ? "ID కార్డు బాక్స్‌లో పట్టుకుని, మళ్ళీ Capture నొక్కండి." : "Hold the ID card in the box, then press Capture ID card again.";
  if (camTarget === "id") {
    entry.idPhoto = captureFrame($("#camVideo"), 1024);
    $("#idPreview").src = entry.idPhoto;
    $("#idPreview").classList.remove("hidden");
    $("#idGuide").classList.add("hidden");
    $("#camStatus").textContent = "";
    if (entry.photo) { $("#facePreview").classList.remove("hidden"); $("#camVideo").classList.add("hidden"); }
    camTarget = "face";
    toast(lang === "te" ? "ID కార్డు ఫోటో తీశాను." : "ID card captured.");
    maybeAutoSubmitManual();
  } else camTarget = "id";
});
$("#idUpload").addEventListener("change", async (e) => {
  if (!e.target.files[0]) return;
  entry.idPhoto = await fileToDataUrl(e.target.files[0], 1024);
  $("#idPreview").src = entry.idPhoto;
  $("#idPreview").classList.remove("hidden");
  maybeAutoSubmitManual();
});

/* ---------- submit entry ---------- */
$("#submitEntryBtn").addEventListener("click", () => {
  if (otpRequiredForEntry() && !entry.otpVerified) { startManualOtp(); return; }
  if (!entry.photo && !entry.photoFallback) { $("#photoError").textContent = lang === "te" ? "ముందు మీ ఫోటో తీయండి." : "Please take your photo first."; return; }
  if (idRequiredFor(entry.mode) && !entry.idPhoto) {
    $("#photoError").textContent = lang === "te" ? "ఈ ఎంట్రీకి ID కార్డు ఫోటో కావాలి." : "An ID card photo is required for this entry.";
    return;
  }
  $("#photoError").textContent = "";
  stopCamera();
  const phone = $("#fPhone").value;
  const blocked = db.blocked.some((b) => b.phone === phone);
  const flatObj = db.flats.find((f) => f.flat === $("#fFlat").value);
  const prefs = flatObj?.prefs || { dnd: false };
  // Mandatory flat-owner approval for every non-resident. No bypasses:
  // approval setting, delivery auto-approve and timeout auto-allow are gone.
  // Only an owner-created guest pass (pre-approval) or the flat owner
  // entering their own flat (resident PIN) can enter without waiting.
  const decision = approvalDecision({
    category: entry.category || $("#fCategory")?.value || categoryForMode(entry.mode), mode: entry.mode,
    guestPass: !!entry.guestPass, blocked, dnd: !!prefs.dnd });
  const needsApproval = decision.needsApproval;
  const visit = {
    id: entry.draftVisitId || uid(), code: genPassCode(), mode: entry.mode,
    name: $("#fName").value.trim(), flat: $("#fFlat").value, phone,
    vehicle: $("#fVehicle").value.trim().toUpperCase(), reason: $("#fReason").value.trim(),
    photo: entry.photo, idPhoto: entry.idPhoto,
    status: decision.status,
    denyReason: decision.denyReason,
    approver: decision.approver, approvedAt: decision.status === "inside" ? Date.now() : null,
    approvalType: decision.preApproved ? "owner-pre-approved-guest-pass" : decision.approver === "flat-owner-self" ? "flat-owner-self" : "",
    photoCapturedAt: entry.photoCapturedAt || null,
    guestPass: !!entry.guestPass,
    passStatus: decision.status === "inside" ? "active"
      : decision.status === "waiting" ? "pending-approval" : "rejected",
    passIssuedAt: decision.status === "inside" ? Date.now() : null, passUsedAt: null,
    handsFree: !!entry.handsFree,
    otpVerified: !!entry.otpVerified, otpPhone: entry.otpVerified ? phone : "",
    otpVerifiedAt: entry.otpVerifiedAt || null, exitVerification: "",
    category: entry.category || $("#fCategory")?.value || categoryForMode(entry.mode),
    direction: entry.direction || "in",
    transcript: entry.transcript || [],
    approvalDeadline: needsApproval ? Date.now() + db.settings.approvalTimeout * 1000 : null,
    createdAt: Date.now(), entryAt: decision.status === "inside" ? Date.now() : null, exitAt: null
  };
  if (entry.guestPass && decision.status === "inside") {
    const pass = db.passes.find((p) => p.id === entry.guestPass.id);
    if (pass) pass.used = true;
  }
  db.visits = db.visits.filter((v) => v.id !== visit.id); // replace hands-free draft, if any
  db.visits.unshift(visit);
  saveDB(); updateInsideCount();
  if (visit.status === "waiting") {
    entryStep("Wait");
    $("#waitingText").textContent = `${visit.name} → Flat ${visit.flat}. ${lang === "te" ? "ఫ్లాట్ యజమాని అనుమతి ఇవ్వాలి." : "The flat owner must give permission from the Resident screen."}`;
    $("#waitingSummary").innerHTML = `<div class="visit-row" style="text-align:left">
      ${visit.photo ? `<img src="${visit.photo}" alt="">` : "<img alt=''>"}
      <div class="meta"><h4>${esc(visit.name)} <span class="badge wait">${esc(visit.mode)}</span>
</h4>
      <p>Flat ${esc(visit.flat)} · ${esc(visit.reason)} · 📞 ${esc(visit.phone)}</p>
      <p>Arrived ${fmtTime(visit.createdAt)}</p></div></div>`;
    if (!globalThis.__gatebookHandsFreeActive) speak(announcementFor("waiting", lang).spoken);
    clearInterval(waitTimer);
    const waitTick = () => {
      reloadDB();
      const v = db.visits.find((x) => x.id === visit.id);
      if (!v) { clearInterval(waitTimer); return; }
      if (v.status !== "waiting") { clearInterval(waitTimer); showResult(v); return; }
      const left = Math.max(0, Math.ceil(((v.approvalDeadline || Date.now()) - Date.now()) / 1000));
      $("#waitingCountdown").textContent =
        `⏳ Owner response time left: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
      if (left <= 0) {
        clearInterval(waitTimer);
        // Timeout always declines — no auto-allow, ever.
        v.status = "denied"; v.denyReason = "owner-timeout"; v.approver = ""; v.passStatus = "rejected";
        saveDB(); updateInsideCount(); showResult(v);
      }
    };
    waitTick();
    waitTimer = setInterval(waitTick, 700);
  } else showResult(visit);
});


/* ---------- entry pass card (downloadable / printable) ---------- */
function entryPassCardHtml(visit, qrId) {
  const status = passStatusFor(visit);
  return `<div class="entry-pass-card" data-entry-pass-card="${visit.id}">
    <div class="entry-pass-head"><span>🎟️ GATEBOOK ENTRY PASS</span>
      <span class="badge ${status === "active" ? "inside" : "exited"}">${esc(status.toUpperCase())}</span></div>
    ${visit.photo ? `<img class="pass-photo" src="${visit.photo}" alt="Visitor photo">` : ""}
    <h3>${esc(visit.name)}</h3>
    <p><strong>Flat ${esc(visit.flat)}</strong> · ${esc(visit.mode)}${visit.reason ? " · " + esc(visit.reason) : ""}</p>
    <p class="muted">📞 ${esc(visit.phone || "—")}${visit.vehicle ? " · 🚗 " + esc(visit.vehicle) : ""}</p>
    ${visit.otpVerified ? `<p><span class="badge inside">📱 Mobile OTP verified</span></p>` : ""}
    <p class="muted">${visit.guestPass ? "Owner pre-approved via guest pass"
      : visit.approver === "flat-owner-self" ? "Flat owner entry (resident PIN)"
      : "Approved by flat owner"}</p>
    <div class="qr-box" id="${qrId}"></div>
    <div class="pass-code">${esc(visit.code)}</div>
    <p class="muted">Entry time: <strong>${fmtTime(visit.entryAt || visit.createdAt)}</strong><br>
    Valid for this entry only · Show this pass at exit</p>
    <div class="row gap wrap-row" style="justify-content:center">
      <button class="btn btn-teal" type="button" data-pass-download="${visit.id}">⬇ Download pass</button>
      <button class="btn btn-ghost" type="button" data-pass-print="${visit.id}">🖨 Print pass</button>
    </div>
  </div>`;
}
function renderPassQr(el, visit) {
  if (!el) return;
  el.innerHTML = "";
  if (window.QRCode) new QRCode(el, { text: entryPassPayload(visit), width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
  else el.innerHTML = `<div style="padding:1.2rem;font-weight:800">${esc(visit.code)}</div>`;
}
function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => resolve(null);
    img.src = src;
  });
}
async function downloadEntryPass(visit) {
  const W = 900, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#07332f"; x.fillRect(0, 0, W, 150);
  x.fillStyle = "#f2a93b"; x.fillRect(0, 150, W, 14);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "900 52px system-ui, sans-serif";
  x.fillText("GateBook ENTRY PASS", W / 2, 82);
  x.font = "700 34px system-ui, sans-serif";
  x.fillText(passStatusFor(visit).toUpperCase() + " · Valid for this entry only", W / 2, 128);
  let y = 205;
  const photo = await loadImg(visit.photo);
  if (photo) {
    x.save();
    x.beginPath(); x.arc(W / 2, y + 130, 130, 0, Math.PI * 2); x.clip();
    x.drawImage(photo, W / 2 - 130, y, 260, 260); x.restore();
    x.strokeStyle = "#f2a93b"; x.lineWidth = 10;
    x.beginPath(); x.arc(W / 2, y + 130, 130, 0, Math.PI * 2); x.stroke();
    y += 300;
  }
  x.fillStyle = "#12312d";
  x.font = "900 58px system-ui, sans-serif"; x.fillText(visit.name || "Visitor", W / 2, y); y += 58;
  x.font = "700 40px system-ui, sans-serif";
  x.fillText(`Flat ${visit.flat} · ${visit.mode || ""}`, W / 2, y); y += 52;
  x.font = "400 34px system-ui, sans-serif"; x.fillStyle = "#47635d";
  if (visit.reason) { x.fillText(visit.reason, W / 2, y); y += 48; }
  x.fillText(`Phone ${visit.phone || "—"}`, W / 2, y); y += 48;
  x.fillText(`Entry: ${fmtTime(visit.entryAt || visit.createdAt)}`, W / 2, y); y += 30;
  // QR rendered off-screen, then drawn onto the pass image
  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-9999px;top:0";
  document.body.appendChild(holder);
  let qrImg = null;
  if (window.QRCode) {
    new QRCode(holder, { text: entryPassPayload(visit), width: 330, height: 330, correctLevel: QRCode.CorrectLevel.M });
    await new Promise((r) => setTimeout(r, 120));
    qrImg = holder.querySelector("canvas") || holder.querySelector("img");
    if (qrImg && qrImg.tagName === "IMG" && !qrImg.complete) await loadImg(qrImg.src);
  }
  if (qrImg) x.drawImage(qrImg, W / 2 - 165, y, 330, 330);
  else { x.strokeStyle = "#07332f"; x.lineWidth = 4; x.strokeRect(W / 2 - 165, y, 330, 330); }
  holder.remove();
  y += 385;
  x.fillStyle = "#07332f"; x.font = "900 64px system-ui, sans-serif";
  x.fillText(visit.code, W / 2, y); y += 56;
  x.font = "400 32px system-ui, sans-serif"; x.fillStyle = "#47635d";
  x.fillText("Show this pass at exit", W / 2, y);
  c.toBlob((blob) => {
    if (!blob) { toast("Could not create pass image — use Print pass instead."); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gatebook-entry-pass-${visit.code}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/png");
}
document.addEventListener("click", (e) => {
  const dl = e.target.closest("[data-pass-download]");
  const pr = e.target.closest("[data-pass-print]");
  if (!dl && !pr) return;
  reloadDB();
  const visit = db.visits.find((v) => v.id === (dl || pr).dataset[dl ? "passDownload" : "passPrint"]);
  if (!visit) { toast("Entry pass not found."); return; }
  if (dl) { downloadEntryPass(visit); return; }
  const card = document.querySelector(`[data-entry-pass-card="${visit.id}"]`);
  if (!card) { toast("Open the entry pass first, then print."); return; }
  card.classList.add("print-target");
  document.body.classList.add("printing-pass");
  const cleanup = () => { document.body.classList.remove("printing-pass"); card.classList.remove("print-target"); };
  window.addEventListener("afterprint", cleanup, { once: true });
  setTimeout(cleanup, 3000);
  window.print();
});

function showResult(visit) {
  entryStep("Result");
  const box = $("#entryStepResult");
  const ann = announcementFor(visit.status, lang, visit.denyReason, visit.name);
  if (visit.status === "denied") {
    box.innerHTML = `<div class="card result-card denied">
      <div class="result-emoji">⛔</div>
      <h2>${ann.headline}</h2>
      ${visit.photo ? `<img class="pass-photo" src="${visit.photo}" alt="Visitor photo">` : ""}
      <p class="muted">${esc(visit.name)} · Flat ${esc(visit.flat)}</p>
      <p>${ann.sub}</p>
      <button class="btn btn-teal big" data-nav="gate">${t("back")}</button></div>`;
    if (!globalThis.__gatebookHandsFreeActive) speak(ann.spoken);
    return;
  }
  box.innerHTML = `<div class="card result-card granted">
    <div class="result-emoji">✅</div>
    <h2>${ann.headline}</h2>
    <p class="muted">${visit.guestPass
      ? (lang === "te" ? "ఫ్లాట్ యజమాని గెస్ట్ పాస్‌తో ముందే అనుమతి ఇచ్చారు." : "Owner pre-approved via guest pass.")
      : ann.sub}</p>
    ${entryPassCardHtml(visit, "qrBox")}
    <button class="btn btn-amber big" data-nav="gate">${lang === "te" ? "పూర్తయింది" : "Done"}</button></div>`;
  renderPassQr($("#qrBox"), visit);
  if (!globalThis.__gatebookHandsFreeActive) speak(ann.spoken);
  updateInsideCount();
}


/* ---------- gate sensor: person detection + photo capture ONLY ----------
   Virtual PIR: camera watches with motion detection (canvas frame
   differencing) plus FaceDetector when available. NO video recording:
   the camera is used only to detect a person, capture their photo,
   capture ID photo, and scan QR passes. State machine:
   idle -> detected -> present -> cooldown -> idle.
   Real PIR hardware can drive the same machine via window.GateBookSensor. */
/* SENSOR-LOGIC-START (pure, unit-testable) */
function frameDiffRatio(prev, cur, pixelThreshold = 28) {
  if (!prev || !cur || prev.length !== cur.length || !prev.length) return 0;
  let changed = 0;
  for (let i = 0; i < cur.length; i++) {
    if (Math.abs(cur[i] - prev[i]) > pixelThreshold) changed++;
  }
  return changed / cur.length;
}
function sensorNextState(state, ctx) {
  // ctx: {person, sustainedMs, absentMs, cooldownMs, stopMs}
  if (state === "idle") return ctx.person ? "detected" : "idle";
  if (state === "detected") {
    if (!ctx.person) return "idle";
    return ctx.sustainedMs >= 500 ? "present" : "detected"; // person kanipinchagane ventane capture
  }
  if (state === "present") {
    return (!ctx.person && ctx.absentMs >= ctx.stopMs) ? "cooldown" : "present";
  }
  if (state === "cooldown") return ctx.cooldownMs >= 2000 ? "idle" : "cooldown";
  return "idle";
}
const SENSITIVITY = {
  low:    { ratio: 0.09, pixel: 38 },
  medium: { ratio: 0.045, pixel: 28 },
  high:   { ratio: 0.02, pixel: 20 }
};
/* SENSOR-LOGIC-END */

const sensor = {
  state: "idle", stream: null, cooldownAt: 0,
  personSince: 0, absentSince: 0, lastMotionRatio: 0, lastFaceAt: 0,
  prevFrame: null, timer: null, faceTimer: null, faceDetector: null,
  lastPhoto: "", lastPhotoAt: 0, externalPersonUntil: 0
};
function updateSensorUI() {
  const badge = $("#sensorStateBadge");
  if (!badge) return;
  const labels = {
    off: ["Sensor off", "exited"],
    idle: ["👁 Watching — photo capture only, no video recording", "inside"],
    detected: ["🧍 Person detected…", "wait"],
    present: ["📷 Person present — photo capture only", "wait"],
    cooldown: ["Person left — re-arming…", "exited"]
  };
  const key = sensor.stream ? sensor.state : "off";
  badge.textContent = (labels[key] || labels.idle)[0];
  badge.className = "badge " + (labels[key] || labels.idle)[1];
  const idleMsg = $("#sensorIdleMsg");
  idleMsg.textContent = !sensor.stream
    ? "Sensor is off — tap Start sensor"
    : sensor.state === "present"
      ? "Person present — capturing photo, no video recording"
      : sensor.state === "detected"
        ? "Person detected…"
        : "Sensor watching — photo capture only, no video recording";
  idleMsg.classList.remove("hidden");
  $("#motionFill").style.width = Math.min(100, Math.round(sensor.lastMotionRatio * 600)) + "%";
  $("#sensorMeta").textContent = sensor.stream
    ? `State: ${sensor.state} · motion ${(sensor.lastMotionRatio * 100).toFixed(1)}% · sensitivity ${db.settings.sensitivity} · person-left after ${db.settings.stopSeconds}s with no person`
    : "";
  $("#sensorStartBtn").classList.toggle("hidden", !!sensor.stream);
  $("#sensorStopBtn").classList.toggle("hidden", !sensor.stream);
}
async function startSensor() {
  if (sensor.stream) return true;
  if (!navigator.mediaDevices?.getUserMedia) {
    $("#sensorStatus").textContent = "Camera not available here — sensor needs HTTPS/localhost and camera permission. Manual entry still works.";
    return false;
  }
  try {
    sensor.stream = await navigator.mediaDevices.getUserMedia({
      video: CAMERA_CONSTRAINTS, audio: false
    });
  } catch {
    $("#sensorStatus").textContent = "Camera permission denied — sensor cannot watch. Manual entry still works.";
    return false;
  }
  const video = $("#sensorVideo");
  video.srcObject = sensor.stream;
  await video.play().catch(() => {});
  sensor.state = "idle"; sensor.prevFrame = null;
  if ("FaceDetector" in window) {
    try { sensor.faceDetector = new FaceDetector({ fastMode: true, maxDetectedFaces: 3 }); } catch { sensor.faceDetector = null; }
  }
  $("#sensorStatus").textContent = "Sensor watching — photo capture only, no video recording. When a person arrives, GateBook captures their photo and asks details by voice.";
  clearInterval(sensor.timer);
  sensor.timer = setInterval(sensorTick, 250);
  clearInterval(sensor.faceTimer);
  sensor.faceTimer = setInterval(sensorFaceTick, 500);
  updateSensorUI();
  return true;
}
function stopSensor() {
  clearInterval(sensor.timer); clearInterval(sensor.faceTimer);
  if (sensor.stream) sensor.stream.getTracks().forEach((tr) => tr.stop());
  sensor.stream = null; sensor.state = "idle";
  $("#sensorVideo").srcObject = null;
  $("#sensorStatus").textContent = "Sensor off. Tap Start sensor to watch the gate (photo capture only, no video recording).";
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
  const video = $("#sensorVideo");
  const now = Date.now();
  let motionPerson = false;
  if (video.readyState >= 2 && video.videoWidth) {
    const canvas = sensorTick.canvas || (sensorTick.canvas = document.createElement("canvas"));
    canvas.width = 96; canvas.height = 72;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, 96, 72);
    const img = ctx.getImageData(0, 0, 96, 72).data;
    const gray = new Uint8Array(96 * 72);
    for (let i = 0, j = 0; i < img.length; i += 4, j++) {
      gray[j] = (img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114) | 0;
    }
    const sens = SENSITIVITY[db.settings.sensitivity] || SENSITIVITY.medium;
    sensor.lastMotionRatio = frameDiffRatio(sensor.prevFrame, gray, sens.pixel);
    sensor.prevFrame = gray;
    motionPerson = sensor.lastMotionRatio >= sens.ratio;
  }
  const person = !!(motionPerson || now - sensor.lastFaceAt < 2500 || now < sensor.externalPersonUntil);
  if (person) {
    if (!sensor.personSince) sensor.personSince = now;
    sensor.absentSince = 0;
  } else {
    sensor.personSince = 0;
    if (!sensor.absentSince) sensor.absentSince = now;
  }
  const next = sensorNextState(sensor.state, {
    person,
    sustainedMs: sensor.personSince ? now - sensor.personSince : 0,
    absentMs: sensor.absentSince ? now - sensor.absentSince : 0,
    cooldownMs: sensor.state === "cooldown" ? now - sensor.cooldownAt : 0,
    stopMs: (db.settings.stopSeconds || 10) * 1000
  });
  if (next !== sensor.state) {
    if (next === "detected") {
      // Person kanipinchagane ventane first photo teesuko (provisional);
      // hands-free flow tarvata clear-photo quality check tho confirm chestundi.
      try {
        sensor.lastPhoto = captureFrame(video);
        sensor.lastPhotoAt = now;
      } catch {}
      $("#sensorStatus").textContent = "Person kanipinchadu — photo teesanu. Clear photo confirm chestunna…";
    }
    if (next === "present") {
      // Person arrived: capture their image immediately (photo only).
      try {
        sensor.lastPhoto = captureFrame(video);
        sensor.lastPhotoAt = now;
        if (entry && currentView === "entry" && !entry.photo) {
          entry.photo = sensor.lastPhoto; entry.photoCapturedAt = now;
        }
      } catch {}
      $("#sensorStatus").textContent = "Person detected — photo captured clearly. No video recording.";
    }
    if (next === "cooldown") sensor.cooldownAt = now;
    sensor.state = next;
  }
  if (typeof hfSensorTick === "function") hfSensorTick(person, now);
  updateSensorUI();
}
$("#sensorStartBtn").addEventListener("click", startSensor);
$("#sensorStopBtn").addEventListener("click", stopSensor);
/* Real PIR hardware bridge: external sensor (ESP32 + HC-SR501 over Web
   Bluetooth/Serial or a local bridge) can call these. Detection only —
   it triggers photo capture + voice flow, never video recording. */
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


/* ---------- exit / outing ---------- */
let scanStream = null, scanTimer = null, manualExitAttempts = 0;
function logDeniedOuting({ name = "", last4 = "", photo = "", transcript = [], category = "visitor", flat = "" } = {}) {
  const now = Date.now();
  const attempt = {
    id: uid(), code: "", mode: "Exit", category, direction: "out",
    name: name || "Unknown (outing denied)", flat, phone: "",
    givenName: name, givenLast4: String(last4 || "").replace(/\D/g, "").slice(-4),
    vehicle: "", reason: "Outing permission denied — name or mobile number does not match",
    photo: photo || "", idPhoto: "", status: "exit-denied", denyReason: "exit-mismatch",
    approver: "", guestPass: false, passStatus: "rejected", handsFree: !!transcript.length,
    otpVerified: false, exitVerification: "name-last4-denied",
    transcript: transcript.slice ? transcript.slice() : [],
    approvalDeadline: null, createdAt: now, entryAt: null, exitAt: null
  };
  db.visits.unshift(attempt); saveDB();
  return attempt;
}
function completeExit(visit, method = "name-last4") {
  visit.status = "exited"; visit.exitAt = Date.now();
  visit.passStatus = "exited"; visit.passUsedAt = visit.exitAt;
  visit.exitVerification = method;
  saveDB(); updateInsideCount(); stopScan();
  manualExitAttempts = 0;
  const granted = outingAnnouncement(visit.name, lang, true);
  $("#exitResult").innerHTML = `<div class="card result-card granted" style="margin:1rem 0">
    <div class="result-emoji">👋</div>
    <h3>${esc(granted)}</h3>
    <p>Flat ${esc(visit.flat)} · Exit verified by ${esc(method)}</p>
    <p>${lang === "te" ? "లోపలికి" : "Entered"}: ${fmtTime(visit.entryAt)} · ${lang === "te" ? "బయటకు" : "Exited"}: ${fmtTime(visit.exitAt)}</p>
    <p>${lang === "te" ? "లోపల ఉన్న సమయం" : "Time inside"}: <strong>${fmtHMS(insideDurationMs(visit))}</strong> (${humanDuration(insideDurationMs(visit), lang)})</p>
    <button class="btn btn-teal" data-nav="gate">${t("back")}</button></div>`;
  speak(granted + (lang === "te"
    ? ` మీరు లోపల ${humanDuration(insideDurationMs(visit), "te")} ఉన్నారు.`
    : ` You were inside for ${humanDuration(insideDurationMs(visit), "en")}.`));
  return visit;
}
function denyManualOuting(name, last4) {
  manualExitAttempts++;
  let photo = "";
  try {
    const v = $("#exitVideo");
    if (scanStream && v.videoWidth) photo = captureFrame(v);
  } catch {}
  logDeniedOuting({ name, last4, photo });
  const denied = outingAnnouncement(name, lang, false);
  const help = manualExitAttempts >= 3
    ? (lang === "te" ? "దయచేసి సెక్యూరిటీ / అడ్మిన్ సహాయం తీసుకోండి." : "Please take security/admin help.")
    : (lang === "te" ? "పేరు మరియు మొబైల్ చివరి 4 అంకెలు మళ్ళీ సరిచూసి ప్రయత్నించండి." : "Please check your name and last 4 mobile digits and try again.");
  $("#exitResult").innerHTML = `<div class="card result-card denied" style="margin:1rem 0">
    <div class="result-emoji">⛔</div><h3>${esc(denied)}</h3><p>${esc(help)}</p></div>`;
  speak(denied + " " + help);
}
function doExitByNameLast4(name, last4) {
  reloadDB();
  const result = matchExitCandidate(db.visits, name, last4);
  if (!result.ok) { denyManualOuting(name, last4); return null; }
  return completeExit(result.visit, "name-last4");
}
function doExit(raw, method = "pass-code") {
  // QR pass scan / typed pass code alternative. Primary outing flow is
  // name + last 4 mobile digits (doExitByNameLast4) with strict matching.
  reloadDB();
  let code = String(raw || "").trim().toUpperCase();
  try { const parsed = JSON.parse(raw); if (parsed.code) code = String(parsed.code).toUpperCase(); } catch {}
  const visit = db.visits.find((v) => v.status === "inside" && v.code && v.code.toUpperCase() === code);
  if (!visit) {
    $("#exitResult").innerHTML = `<p class="error">${lang === "te" ? "ఈ పాస్‌తో లోపల ఎవరూ లేరు. కోడ్ సరిచూడండి, లేదా పేరు + మొబైల్ చివరి 4 అంకెలు వాడండి." : "Nobody inside matches that pass. Please check the code, or use name + last 4 mobile digits."}</p>`;
    return null;
  }
  return completeExit(visit, method);
}
$("#exitForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#exitName").value.trim();
  const last4 = $("#exitLast4").value.replace(/\D/g, "").slice(-4);
  const code = $("#exitCode").value.trim();
  if (name || last4) {
    if (!name || last4.length !== 4) {
      $("#exitResult").innerHTML = `<p class="error">Outing permission needs your name AND the last 4 digits of your mobile number.</p>`;
      return;
    }
    doExitByNameLast4(name, last4);
  } else if (code) doExit(code, "pass-code");
  else $("#exitResult").innerHTML = `<p class="error">Enter your name and last 4 mobile digits, or your pass code.</p>`;
});

async function stopScan() {
  clearInterval(scanTimer); scanTimer = null;
  if (scanStream) { scanStream.getTracks().forEach((tr) => tr.stop()); scanStream = null; }
  $("#stopScanBtn")?.classList.add("hidden");
}
$("#stopScanBtn").addEventListener("click", stopScan);
$("#startScanBtn").addEventListener("click", async () => {
  const video = $("#exitVideo"), status = $("#exitCamStatus");
  if (!navigator.mediaDevices?.getUserMedia) { status.textContent = "Camera not available — type your pass code instead."; return; }
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = scanStream; await video.play();
    $("#stopScanBtn").classList.remove("hidden");
    status.textContent = lang === "te" ? "QR పాస్‌ను కెమెరా ముందు పట్టుకోండి…" : "Hold the QR pass in front of the camera…";
    const detector = "BarcodeDetector" in window ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
    const canvas = document.createElement("canvas");
    scanTimer = setInterval(async () => {
      if (!scanStream || video.readyState < 2) return;
      try {
        if (detector) {
          const codes = await detector.detect(video);
          if (codes.length) { doExit(codes[0].rawValue, "qr-pass"); return; }
        } else if (window.jsQR) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(video, 0, 0);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const found = jsQR(img.data, img.width, img.height);
          if (found) doExit(found.data, "qr-pass");
        } else {
          status.textContent = "QR scanning is not available in this browser — type your pass code instead.";
          stopScan();
        }
      } catch {}
    }, 450);
  } catch { status.textContent = "Camera permission denied — use name + last 4 mobile digits instead."; }
});

/* ---------- inside now ---------- */
function statusBadge(v) {
  const over = v.status === "inside" && Date.now() - v.entryAt > db.settings.overstay * 3600000;
  if (over) return `<span class="badge over">⚠ Overstay <span data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</span></span>`;
  const map = { waiting:["wait","Waiting"], inside:["inside","Inside"], exited:["exited","Exited"], denied:["denied","Denied"],
    abandoned:["exited","Abandoned"], incomplete:["wait","Incomplete"], "exit-denied":["denied","Outing denied"] };
  const [cls, label] = map[v.status] || ["", v.status];
  return `<span class="badge ${cls}">${label}</span>`;
}
function personCard(v, actions = "") {
  return `<div class="person">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
    <p class="muted" style="margin:.15rem 0">Flat ${esc(v.flat)} · ${esc(visitCategory(v))} · ${visitDirection(v) === "out" ? "⬅ Going out" : "➡ Coming in"} · ${esc(v.reason)}</p>
    <p class="muted" style="margin:.15rem 0">📞 ${esc(v.phone)}${v.vehicle ? " · 🚗 " + esc(v.vehicle) : ""} ${v.otpVerified ? `<span class="badge inside">📱 OTP verified</span>` : ""}</p>
    <p class="muted" style="margin:.15rem 0">In: ${fmtTime(v.entryAt || v.createdAt)}${v.status === "inside" && v.entryAt ? ` · ⏱ Inside for <strong data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</strong>` : ""}${v.exitAt ? " · Out: " + fmtTime(v.exitAt) + (v.entryAt ? " · Total " + fmtHMS(insideDurationMs(v)) : "") : ""}</p>
    ${v.guestPass ? `<p class="muted" style="margin:.15rem 0">🎟️ Owner pre-approved via guest pass</p>` : ""}<p class="muted" style="margin:.15rem 0">🎟️ Entry pass ${esc(v.code || "")} · <strong>${esc(passStatusFor(v).toUpperCase())}</strong></p>${v.approver ? `<p class="muted" style="margin:.15rem 0">Approved by: ${esc(v.approver)}</p>` : ""}
    <div class="row gap wrap-row">${actions}</div></div></div>`;
}
function renderInside() {
  const q = ($("#insideSearch").value || "").toLowerCase();
  const inside = db.visits.filter((v) => v.status === "inside")
    .filter((v) => !q || [v.name, v.flat, v.phone, v.mode].join(" ").toLowerCase().includes(q))
    .sort((a, b) => a.entryAt - b.entryAt);
  $("#insideGrid").innerHTML = inside.map((v) => personCard(v,
    `<button class="btn btn-ghost" data-mark-exit="${v.id}">Mark exit</button>`)).join("");
  $("#insideEmpty").classList.toggle("hidden", inside.length > 0);
  updateInsideCount();
}
$("#insideSearch").addEventListener("input", renderInside);
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-mark-exit]");
  if (!btn) return;
  reloadDB();
  const v = db.visits.find((x) => x.id === btn.dataset.markExit);
  if (v && v.status === "inside") {
    let exitAt = Date.now();
    const edit = prompt(`Mark ${v.name} as exited now?\nInside since ${fmtTime(v.entryAt)} (${fmtHMS(Date.now() - v.entryAt)}).\nLeave blank for now, or type actual exit time HH:MM (today):`, "");
    if (edit === null) return;
    const m = String(edit).trim().match(/^(\d{1,2}):(\d{2})$/);
    if (m) { const d = new Date(); d.setHours(Number(m[1]), Number(m[2]), 0, 0); if (d.getTime() > v.entryAt && d.getTime() <= Date.now()) exitAt = d.getTime(); }
    v.status = "exited"; v.exitAt = exitAt; v.passStatus = "exited"; v.passUsedAt = exitAt; v.exitVerification = "admin-mark-exit"; saveDB();
    toast(`${v.name} exited. Inside for ${humanDuration(insideDurationMs(v))}.`); refreshLive();
  }
});

/* ---------- resident ---------- */
let residentFlat = null;
function renderResident() {
  fillFlatSelects();
  $("#residentLogin").classList.toggle("hidden", !!residentFlat);
  $("#residentHome").classList.toggle("hidden", !residentFlat);
  if (residentFlat) renderResidentHome();
}
$("#residentLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  reloadDB();
  const flat = db.flats.find((f) => f.flat === $("#resFlat").value);
  if (!flat) return;
  if (!flat.pinHash) { $("#resLoginError").textContent = "No PIN set for this flat yet — ask the admin to reset your PIN."; return; }
  if (!(await pinMatches($("#resPin").value, flat.pinHash))) { $("#resLoginError").textContent = "Wrong PIN. Try again."; return; }
  $("#resLoginError").textContent = ""; $("#resPin").value = "";
  residentFlat = flat.flat;
  renderResident();
});
$("#residentLogout").addEventListener("click", () => { residentFlat = null; renderResident(); });

$("#residentPrefsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  reloadDB();
  const flat = db.flats.find((f) => f.flat === residentFlat);
  if (!flat) return;
  flat.prefs = { dnd: $("#prefDnd").checked, autoDelivery: false }; // delivery auto-approve removed: owner approval is mandatory
  saveDB();
  $("#prefsSaved").textContent = "Saved ✓";
  toast("Permission preferences saved.");
});

function approvalRow(v, byAdmin = false) {
  return `<div class="visit-row">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} <span class="badge wait">${esc(v.mode)}</span> ${v.otpVerified ? `<span class="badge inside">📱 Mobile OTP verified</span>` : `<span class="badge exited">OTP not verified</span>`}</h4>
    <p>Flat ${esc(v.flat)} · ${esc(v.reason)} · 📞 ${esc(v.phone)}${v.vehicle ? " · 🚗 " + esc(v.vehicle) : ""}</p>
    <p>Arrived ${fmtTime(v.createdAt)}${v.approvalDeadline ? " · respond by " + fmtTime(v.approvalDeadline) : ""}</p></div>
    <div class="row gap">
      ${byAdmin && !db.settings.adminCanApprove
        ? `<span class="muted">🔒 Only the flat owner can approve (admin approval is off in Settings)</span>`
        : `<button class="btn btn-teal" data-approve="${v.id}" data-approver="${byAdmin ? "admin" : "flat-owner"}">✓ Approve</button>
           <button class="btn btn-danger" data-deny="${v.id}" data-approver="${byAdmin ? "admin" : "flat-owner"}">✕ Deny</button>`}
    </div></div>`;
}
document.addEventListener("click", (e) => {
  const approve = e.target.closest("[data-approve]"), deny = e.target.closest("[data-deny]");
  if (!approve && !deny) return;
  reloadDB();
  const v = db.visits.find((x) => x.id === (approve || deny).dataset[approve ? "approve" : "deny"]);
  if (!v || v.status !== "waiting") { refreshLive(); return; }
  const approver = (approve || deny).dataset.approver || "flat-owner";
  if (approver === "admin" && !db.settings.adminCanApprove) {
    toast("Only the flat owner can approve. Admin approval is off in Settings."); return;
  }
  if (approver === "flat-owner" && residentFlat !== v.flat) {
    toast("Only the owner of flat " + v.flat + " can approve this entry."); return;
  }
  if (approve) {
    v.status = "inside"; v.entryAt = Date.now(); v.approver = approver; v.approvedAt = Date.now();
    v.passStatus = "active"; v.passIssuedAt = Date.now();
    v.approvalType = approver === "admin" ? "admin-approved" : "flat-owner-approved";
    toast(`${v.name} approved by ${approver} — gate screen will announce: Permission granted. Thank you, ${v.name}. Accepted. Please go inside.`);
  } else {
    v.status = "denied"; v.denyReason = "owner-denied"; v.approver = approver; v.passStatus = "rejected";
    toast(`${v.name} declined — gate screen will announce: Declined. Your permission is rejected.`);
  }
  saveDB(); refreshLive();
});

function renderResidentHome() {
  const flat = db.flats.find((f) => f.flat === residentFlat);
  $("#residentHello").textContent = `Flat ${residentFlat}${flat ? " — " + flat.resident : ""}`;
  $("#prefDnd").checked = !!flat?.prefs?.dnd;
  const waiting = db.visits.filter((v) => v.flat === residentFlat && v.status === "waiting");
  $("#approvalList").innerHTML = waiting.length ? waiting.map((v) => approvalRow(v)).join("")
    : `<p class="muted">No one is waiting right now.</p>`;
  const insideMine = db.visits.filter((v) => v.flat === residentFlat && v.status === "inside")
    .sort((a, b) => a.entryAt - b.entryAt);
  $("#residentInside").innerHTML = insideMine.length ? insideMine.map((v) => personCard(v)).join("")
    : `<p class="muted">Nobody is inside your flat right now.</p>`;
  const today = db.visits.filter((v) => v.flat === residentFlat && v.createdAt >= todayStart());
  $("#residentVisitors").innerHTML = today.length ? today.map((v) => `<div class="visit-row">
      ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
      <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
      <p>${esc(v.mode)} · ${esc(v.reason)} · ${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " → " + fmtTime(v.exitAt) + " · " + fmtHMS(insideDurationMs(v)) : v.status === "inside" && v.entryAt ? ` · ⏱ <strong data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</strong>` : ""}</p></div></div>`).join("")
    : `<p class="muted">No visitors today yet.</p>`;
  const passes = db.passes.filter((p) => p.flat === residentFlat);
  $("#myPasses").innerHTML = passes.length ? passes.map((p) => `<div class="visit-row"><div class="meta">
      <span class="big-code">${esc(p.code)}</span>
      <p>Guest entry pass · <strong>${esc(guestPassStatus(p).toUpperCase())}</strong> · ${p.used ? "Used ✓" : "Valid until " + fmtTime(p.validUntil)}</p></div></div>`).join("")
    : `<p class="muted">No guest passes yet.</p>`;
}
$("#createPassForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const days = Number($("#passValidity").value);
  let code;
  do { code = String(Math.floor(100000 + Math.random() * 900000)); }
  while (db.passes.some((p) => p.code === code && !p.used && p.validUntil > Date.now()));
  const end = new Date(); end.setHours(23, 59, 59, 999);
  db.passes.unshift({ id: uid(), code, flat: residentFlat, used: false,
    createdAt: Date.now(), validUntil: end.getTime() + (days - 1) * DAY });
  saveDB(); renderResidentHome();
  toast(`Guest pass ${code} created — send it to your guest.`);
});

/* ---------- admin ---------- */
let adminLoggedIn = false, reportDays = 7;
function renderAdmin() {
  const needsSetup = !db.adminPinHash;
  $("#adminSetup").classList.toggle("hidden", !needsSetup || adminLoggedIn);
  $("#adminLogin").classList.toggle("hidden", needsSetup || adminLoggedIn);
  $("#adminHome").classList.toggle("hidden", !adminLoggedIn);
  if (adminLoggedIn) renderAdminHome();
}
$("#adminSetupForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pin = $("#setupPin").value;
  if (!/^\d{4,8}$/.test(pin)) { $("#setupError").textContent = "PIN must be 4–8 digits."; return; }
  if (pin !== $("#setupPin2").value) { $("#setupError").textContent = "PINs do not match."; return; }
  db.adminPinHash = await hashPin(pin); saveDB();
  adminLoggedIn = true; renderAdmin();
  toast("Admin PIN created. Now add your flats and reset sample flat PINs.");
});
$("#adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  reloadDB();
  if (!(await pinMatches($("#adminPin").value, db.adminPinHash))) {
    $("#adminLoginError").textContent = "Wrong PIN. Try again."; return;
  }
  $("#adminLoginError").textContent = ""; $("#adminPin").value = "";
  adminLoggedIn = true; renderAdmin();
});
$("#adminLogout").addEventListener("click", () => { adminLoggedIn = false; renderAdmin(); });
$$("[data-atab]").forEach((btn) => btn.addEventListener("click", () => {
  $$("[data-atab]").forEach((b) => b.classList.toggle("on", b === btn));
  $$(".atab").forEach((p) => p.classList.toggle("hidden", p.id !== "atab-" + btn.dataset.atab));
  renderAdminHome();
}));

function renderAdminHome() {
  fillFlatSelects();
  const today = db.visits.filter((v) => v.createdAt >= todayStart());
  const inside = db.visits.filter((v) => v.status === "inside");
  const waiting = db.visits.filter((v) => v.status === "waiting");
  const overstay = inside.filter((v) => Date.now() - v.entryAt > db.settings.overstay * 3600000);
  const deniedToday = today.filter((v) => v.status === "denied");
  const catCount = (c) => today.filter((v) => v.status !== "incomplete" && visitCategory(v) === c).length;
  const dirCount = (d) => today.filter((v) => v.status !== "incomplete" && visitDirection(v) === d).length;
  $("#adminStats").innerHTML = [
    ["Today's entries", today.length, ""], ["Inside now", inside.length, ""],
    ["Visitors today", catCount("visitor"), ""], ["Flat owners today", catCount("flat-owner"), ""],
    ["Delivery today", catCount("delivery"), ""], ["Service today", catCount("service"), ""],
    ["Coming in today", dirCount("in"), ""], ["Going out today", dirCount("out"), ""],
    ["Waiting approval", waiting.length, waiting.length ? "warn" : ""],
    ["Overstay", overstay.length, overstay.length ? "warn" : ""],
    ["Denied today", deniedToday.length, ""], ["Flats", db.flats.length, ""]
  ].map(([label, n, cls]) => `<div class="stat ${cls}"><b>${n}</b>${label}</div>`).join("");
  $("#adminWaiting").innerHTML = waiting.length ? waiting.map((v) => approvalRow(v, true)).join("")
    : `<p class="muted">Nobody waiting.</p>`;
  const insideSorted = inside.slice().sort((a, b) => a.entryAt - b.entryAt);
  const longest = insideSorted[0];
  $("#adminInside").innerHTML = insideSorted.length
    ? `<p class="muted">Longest inside: <strong>${esc(longest.name)}</strong> (Flat ${esc(longest.flat)}) — <strong data-inside-since="${longest.entryAt}">${fmtHMS(Date.now() - longest.entryAt)}</strong></p>` +
      insideSorted.map((v) => personCard(v, `<button class="btn btn-ghost" data-mark-exit="${v.id}">Mark exit</button>`)).join("")
    : `<p class="muted">Nobody is inside right now.</p>`;
  $("#adminOverstay").innerHTML = overstay.length ? overstay.map((v) => personCard(v,
    `<button class="btn btn-ghost" data-mark-exit="${v.id}">Mark exit</button>`)).join("")
    : `<p class="muted">No overstays. Limit is ${db.settings.overstay} hours (change in Settings).</p>`;
  renderFlats(); renderHistory(); renderReports(); renderBlocked(); renderSettings();
}

/* flats */
function renderFlats() {
  $("#flatList").innerHTML = db.flats.slice()
    .sort((a, b) => a.flat.localeCompare(b.flat, undefined, { numeric: true }))
    .map((f) => `<div class="visit-row"><div class="meta">
      <h4>Flat ${esc(f.flat)} — ${esc(f.resident)}</h4>
      <p>${f.phone ? "📞 " + esc(f.phone) + " · " : ""}${f.pinHash ? "Resident PIN set ✓" : "No resident PIN yet"}</p></div>
      <div class="row gap wrap-row">
        <button class="btn btn-ghost" data-flat-edit="${f.id}">Edit</button>
        <button class="btn btn-ghost" data-flat-pin="${f.id}">Reset PIN</button>
        <button class="btn btn-danger" data-flat-del="${f.id}">Delete</button>
      </div></div>`).join("") || `<p class="muted">No flats yet.</p>`;
}
$("#flatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const flatNo = $("#flatNumber").value.trim().toUpperCase();
  const id = $("#flatId").value;
  if (db.flats.some((f) => f.flat.toUpperCase() === flatNo && f.id !== id)) {
    $("#flatError").textContent = `Flat ${flatNo} already exists.`; return;
  }
  $("#flatError").textContent = "";
  if (id) {
    const f = db.flats.find((x) => x.id === id);
    Object.assign(f, { flat: flatNo, resident: $("#flatResident").value.trim(), phone: $("#flatPhone").value.replace(/\D/g, "") });
    toast(`Flat ${flatNo} updated.`);
  } else {
    const pin = genPin();
    db.flats.push({ id: uid(), flat: flatNo, resident: $("#flatResident").value.trim(),
      phone: $("#flatPhone").value.replace(/\D/g, ""), pinHash: await hashPin(pin), prefs: { dnd: false, autoDelivery: false } });
    toast(`Flat ${flatNo} added. Resident PIN: ${pin} — share it privately, it is shown only now.`);
    alert(`Flat ${flatNo} resident PIN: ${pin}\n\nShare it with the resident privately. It will not be shown again (you can reset it anytime).`);
  }
  saveDB(); e.target.reset(); $("#flatId").value = "";
  $("#flatFormTitle").textContent = "Add flat"; $("#flatCancel").classList.add("hidden");
  fillFlatSelects(); renderFlats();
});
$("#flatCancel").addEventListener("click", () => {
  $("#flatForm").reset(); $("#flatId").value = "";
  $("#flatFormTitle").textContent = "Add flat"; $("#flatCancel").classList.add("hidden");
});
document.addEventListener("click", async (e) => {
  const edit = e.target.closest("[data-flat-edit]"), pin = e.target.closest("[data-flat-pin]"), del = e.target.closest("[data-flat-del]");
  if (edit) {
    const f = db.flats.find((x) => x.id === edit.dataset.flatEdit);
    $("#flatId").value = f.id; $("#flatNumber").value = f.flat;
    $("#flatResident").value = f.resident; $("#flatPhone").value = f.phone || "";
    $("#flatFormTitle").textContent = "Edit flat " + f.flat;
    $("#flatCancel").classList.remove("hidden");
  }
  if (pin) {
    const f = db.flats.find((x) => x.id === pin.dataset.flatPin);
    const newPin = genPin();
    f.pinHash = await hashPin(newPin); saveDB(); renderFlats();
    alert(`Flat ${f.flat} new resident PIN: ${newPin}\n\nShare it privately. It will not be shown again.`);
  }
  if (del) {
    const f = db.flats.find((x) => x.id === del.dataset.flatDel);
    if (confirm(`Delete flat ${f.flat}? Past visit records stay in history.`)) {
      db.flats = db.flats.filter((x) => x.id !== f.id);
      saveDB(); fillFlatSelects(); renderFlats();
    }
  }
});

/* history + record modal */
function filteredHistory() {
  const date = $("#histDate").value, flat = $("#histFlat").value,
        status = $("#histStatus").value, q = $("#histSearch").value.toLowerCase(),
        category = $("#histCategory").value, direction = $("#histDirection").value;
  return db.visits.filter((v) =>
    (!date || new Date(v.createdAt).toISOString().slice(0, 10) === date) &&
    (!flat || v.flat === flat) && (!status || v.status === status) &&
    (!category || visitCategory(v) === category) && (!direction || visitDirection(v) === direction) &&
    (!q || [v.name, v.phone, v.code].join(" ").toLowerCase().includes(q)));
}
function renderHistory() {
  const rows = filteredHistory();
  $("#historyList").innerHTML = rows.length ? rows.map((v) => `<div class="visit-row">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
    <p>Flat ${esc(v.flat)} · ${esc(visitCategory(v))} · ${visitDirection(v) === "out" ? "⬅ out" : "➡ in"} · ${esc(v.reason)} · 📞 ${esc(v.phone)} ${v.otpVerified ? `<span class="badge inside">📱 OTP verified</span>` : ""}${v.status === "exit-denied" ? ` · given name ${esc(v.givenName || v.name)} · last4 ${esc(v.givenLast4 || "")}` : ""}${v.exitVerification ? " · exit: " + esc(v.exitVerification) : ""}</p>
    <p>${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " → " + fmtTime(v.exitAt) + " (" + fmtHMS(insideDurationMs(v)) + ")" : v.status === "inside" && v.entryAt ? ` · ⏱ inside <strong data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</strong>` : ""} · ${esc(v.code)}${v.approver ? " · approved by " + esc(v.approver) : ""}</p></div>
    <button class="btn btn-ghost" data-visit-view="${v.id}">View</button></div>`).join("")
    : `<p class="muted">No visits match these filters.</p>`;
}
["histDate", "histFlat", "histStatus", "histSearch", "histCategory", "histDirection"].forEach((id) =>
  $("#" + id).addEventListener("input", renderHistory));
$("#exportCsvBtn").addEventListener("click", () => {
  const rows = [["Name","Flat","Phone","Mode","Reason","Vehicle","Status","Entry","Exit","Duration","Duration minutes","Approver","Pass code","Pass status","Hands-free","Category","Direction","OTP verified","Exit verification","Given name (outing)","Given last4 (outing)","Transcript"]];
  filteredHistory().forEach((v) => rows.push([v.name, v.flat, v.phone, v.mode, v.reason, v.vehicle, v.status,
    v.entryAt ? new Date(v.entryAt).toISOString() : "", v.exitAt ? new Date(v.exitAt).toISOString() : "",
    v.entryAt ? fmtHMS(insideDurationMs(v)) + (v.status === "inside" ? " (still inside)" : "") : "",
    v.entryAt ? durationMinutes(insideDurationMs(v)) : "", v.approver || "", v.code, passStatusFor(v),
    v.handsFree ? "yes" : "no", visitCategory(v), visitDirection(v), v.otpVerified ? "yes" : "no",
    v.exitVerification || "", v.givenName || "", v.givenLast4 || "",
    (v.transcript || []).map((m) => `${m.role}: ${m.text}`).join(" | ")]));
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "gatebook-visits.csv"; a.click();
  URL.revokeObjectURL(a.href);
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-visit-view]");
  if (!btn) return;
  const v = db.visits.find((x) => x.id === btn.dataset.visitView);
  if (!v) return;
  $("#visitModalBody").innerHTML = `
    <h3>${esc(v.name)} ${statusBadge(v)}</h3>
    <div class="modal-photos">
      <div><p class="muted">Visitor photo</p>${v.photo ? `<img src="${v.photo}" alt="Visitor">` : "<p>—</p>"}</div>
      <div><p class="muted">ID card (admin only)</p>${v.idPhoto ? `<img src="${v.idPhoto}" alt="ID card">` : "<p>Not captured / deleted after 30 days</p>"}</div>
    </div>
    ${(v.transcript && v.transcript.length) ? `<h4 style="margin-top:1rem">🎙️ Voice conversation transcript${v.handsFree ? " (hands-free)" : ""}</h4>
      <div class="hf-transcript" style="max-height:260px">${v.transcript.map((m) =>
        `<div class="hf-bubble ${m.role === "visitor" ? "visitor" : "app"}"><small>${m.role === "visitor" ? "Visitor" : "GateBook"} · ${fmtTime(m.at)}</small>${esc(m.text)}</div>`).join("")}</div>` : ""}
    <dl class="kv">
      <dt>Flat</dt><dd>${esc(v.flat)}</dd><dt>Phone</dt><dd>${esc(v.phone)}</dd>
      <dt>Mode</dt><dd>${esc(v.mode)}${v.guestPass ? " (guest pass)" : ""}</dd>
      <dt>Category</dt><dd>${esc(visitCategory(v))}</dd>
      <dt>Direction</dt><dd>${visitDirection(v) === "out" ? "⬅ Going out" : "➡ Coming in"}</dd>
      <dt>Duration</dt><dd>${v.entryAt ? fmtHMS(insideDurationMs(v)) + " (" + humanDuration(insideDurationMs(v)) + ")" + (v.status === "inside" ? " — still inside" : "") : "—"}</dd>
      <dt>Mobile OTP</dt><dd>${v.otpVerified ? "✅ Verified" + (v.otpVerifiedAt ? " · " + fmtTime(v.otpVerifiedAt) : "") : "Not verified"}</dd>
      <dt>Exit verification</dt><dd>${esc(v.exitVerification || "—")}${v.status === "exit-denied" ? ` · given name ${esc(v.givenName || "")} · given last4 ${esc(v.givenLast4 || "")}` : ""}</dd>
      <dt>Approved by</dt><dd>${v.guestPass ? "Owner pre-approved via guest pass" : esc(v.approver || "—")}${v.approvedAt ? " · " + fmtTime(v.approvedAt) : ""}</dd>
      <dt>Reason</dt><dd>${esc(v.reason)}</dd><dt>Vehicle</dt><dd>${esc(v.vehicle || "—")}</dd>
      <dt>Pass code</dt><dd>${esc(v.code)}</dd>
      <dt>Entry pass</dt><dd>${esc(v.code)} · <strong>${esc(passStatusFor(v).toUpperCase())}</strong>${v.passIssuedAt ? " · issued " + fmtTime(v.passIssuedAt) : ""}${v.passUsedAt ? " · used at exit " + fmtTime(v.passUsedAt) : ""}</dd>
      ${v.denyReason ? `<dt>Denied</dt><dd>${esc(v.denyReason)}</dd>` : ""}
      <dt>Arrived</dt><dd>${fmtTime(v.createdAt)}</dd>
      <dt>Entered</dt><dd>${fmtTime(v.entryAt)}</dd>
      <dt>Exited</dt><dd>${fmtTime(v.exitAt)}${v.exitAt && v.entryAt ? " (" + fmtHMS(insideDurationMs(v)) + ")" : ""}</dd>
    </dl>
    ${v.status === "inside" ? `<button class="btn btn-teal" data-mark-exit="${v.id}">Mark exit</button>` : ""}`;
  $("#visitModal").classList.remove("hidden");
});
$("#visitModalClose").addEventListener("click", () => $("#visitModal").classList.add("hidden"));
$("#visitModal").addEventListener("click", (e) => { if (e.target.id === "visitModal") e.target.classList.add("hidden"); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#visitModal").classList.add("hidden"); });

/* reports */
$$("[data-report-days]").forEach((b) => b.addEventListener("click", () => {
  reportDays = Number(b.dataset.reportDays);
  $$("[data-report-days]").forEach((x) => x.className = "btn " + (x === b ? "btn-teal" : "btn-ghost"));
  renderReports();
}));
function barChart(title, entries) {
  const max = Math.max(1, ...entries.map(([, n]) => n));
  return `<div class="card"><h3>${title}</h3>${entries.length ? entries.map(([label, n]) =>
    `<div class="bar-row"><span>${esc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round(n / max * 100)}%"></div></div><strong>${n}</strong></div>`).join("")
    : `<p class="muted">No data in this period.</p>`}</div>`;
}
function renderReports() {
  const since = todayStart() - (reportDays - 1) * DAY;
  const visits = db.visits.filter((v) => v.createdAt >= since);
  const perDay = [];
  for (let i = reportDays - 1; i >= 0; i--) {
    const start = todayStart() - i * DAY;
    const label = new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    perDay.push([label, visits.filter((v) => v.createdAt >= start && v.createdAt < start + DAY).length]);
  }
  const countBy = (key) => {
    const map = {};
    visits.forEach((v) => { const k = v[key] || "—"; map[k] = (map[k] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  };
  const hours = Array.from({ length: 24 }, (_, h) => [String(h).padStart(2, "0") + ":00",
    visits.filter((v) => new Date(v.createdAt).getHours() === h).length]).filter(([, n]) => n > 0);
  const stays = visits.filter((v) => v.entryAt && v.exitAt);
  const avg = stays.length ? duration(stays.reduce((s, v) => s + (v.exitAt - v.entryAt), 0) / stays.length) : "—";
  const longestStay = stays.length ? stays.reduce((a, v) => insideDurationMs(v) > insideDurationMs(a) ? v : a) : null;
  $("#reportBox").innerHTML =
    `<div class="stats"><div class="stat"><b>${visits.length}</b>Visits (${reportDays} days)</div>
     <div class="stat"><b>${avg}</b>Average stay</div>
     <div class="stat"><b>${longestStay ? fmtHMS(insideDurationMs(longestStay)) : "—"}</b>Longest stay${longestStay ? " (" + esc(longestStay.name) + ", Flat " + esc(longestStay.flat) + ")" : ""}</div>
     <div class="stat"><b>${visits.filter((v) => v.status === "denied").length}</b>Denied</div>
     <div class="stat"><b>${visits.filter((v) => v.status === "exit-denied").length}</b>Outing denied</div></div>` +
    barChart("Visitors per day", perDay) +
    `<div class="grid-2">${barChart("Arrival hours", hours)}${barChart("Top flats", countBy("flat"))}</div>` +
    barChart("Reasons for visit", countBy("reason"));
}

/* blocked */
function renderBlocked() {
  $("#blockedList").innerHTML = db.blocked.length ? db.blocked.map((b) => `<div class="visit-row">
    <div class="meta"><h4>📞 ${esc(b.phone)}</h4><p>${esc(b.reason || "No reason given")} · ${fmtTime(b.createdAt)}</p></div>
    <button class="btn btn-ghost" data-unblock="${esc(b.phone)}">Unblock</button></div>`).join("")
    : `<p class="muted">No blocked numbers.</p>`;
}
$("#blockedForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const phone = $("#blockedPhone").value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(phone)) { toast("Enter a valid 10-digit phone number."); return; }
  if (db.blocked.some((b) => b.phone === phone)) { toast("That number is already blocked."); return; }
  db.blocked.unshift({ phone, reason: $("#blockedReason").value.trim(), createdAt: Date.now() });
  saveDB(); e.target.reset(); renderBlocked();
  toast(`${phone} blocked — future entries will be denied.`);
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-unblock]");
  if (!btn) return;
  db.blocked = db.blocked.filter((b) => b.phone !== btn.dataset.unblock);
  saveDB(); renderBlocked();
});

/* settings */
function renderSettings() {
  $("#setApproval").checked = true; // mandatory, locked
  $("#setAdminCanApprove").checked = !!db.settings.adminCanApprove;
  $("#setOtpRequired").checked = db.settings.otpRequired !== false;
  $("#setIdVisitor").checked = db.settings.idVisitor;
  $("#setIdDelivery").checked = db.settings.idDelivery;
  $("#setOverstay").value = String(db.settings.overstay);
  $("#setLang").value = db.settings.lang;
  $("#setApprovalTimeout").value = String(db.settings.approvalTimeout);
  $("#setSensor").checked = !!db.settings.sensor;
  $("#setSensitivity").value = db.settings.sensitivity;
  $("#setStopSeconds").value = String(db.settings.stopSeconds);
  $("#setAutoVoice").checked = !!db.settings.autoVoice;
  $("#setHfTimeout").value = String(db.settings.hfTimeout || 8);
  $("#setGreeting").value = db.settings.greetingText || "";
}
$("#settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  db.settings = {
    approval: true, adminCanApprove: $("#setAdminCanApprove").checked,
    otpRequired: $("#setOtpRequired").checked,
    idVisitor: $("#setIdVisitor").checked,
    idDelivery: $("#setIdDelivery").checked,
    overstay: Number($("#setOverstay").value), lang: $("#setLang").value,
    approvalTimeout: Number($("#setApprovalTimeout").value),
    timeoutAction: "deny", // timeout always declines
    sensor: $("#setSensor").checked, sensitivity: $("#setSensitivity").value,
    stopSeconds: Number($("#setStopSeconds").value),
    autoVoice: $("#setAutoVoice").checked,
    handsFreeEnabled: !!db.settings.handsFreeEnabled,
    hfTimeout: Number($("#setHfTimeout").value),
    greetingText: $("#setGreeting").value.trim()
  };
  if (!db.settings.autoVoice && typeof hf !== "undefined" && hf.active) cancelHandsFree();
  if (typeof updateHandsFreeUI === "function") updateHandsFreeUI();
  if (!db.settings.sensor && typeof sensor !== "undefined" && sensor.stream) stopSensor();
  lang = db.settings.lang; saveDB(); applyLang();
  $("#settingsSaved").textContent = "Settings saved ✓";
  toast("Gate settings saved.");
});
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Reset ALL GateBook data on this device? Flats, visits, passes and the admin PIN will be deleted.")) return;
  if (!confirm("Are you sure? This cannot be undone.")) return;
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(OLD_DB_KEY);
  try { indexedDB.deleteDatabase("gatebook_clips_v1"); } catch {}
  if (typeof sensor !== "undefined" && sensor.stream) stopSensor();
  adminLoggedIn = false; residentFlat = null;
  loadDB(); fillFlatSelects(); applyLang(); updateInsideCount();
  show("admin");
  toast("All data reset. Create a new admin PIN to start again.");
});


/* ---------- hands-free automatic voice entry ----------
   Person arrives -> photo captured automatically (no video recording) ->
   app asks by voice: coming inside / going outside / apartment owner ->
   name -> room/flat -> reason -> category -> mobile -> mobile OTP ->
   AUTOMATIC submit -> flat-owner permission -> "Permission granted.
   Thank you, <name>. Accepted. Please go inside." + QR entry pass.
   Outing: name + last 4 mobile digits must match the inside record.
   Full Q&A transcript saved (OTP digits are never recorded).
   One tap enables it the first time (browser permission); after that the
   sensor trigger starts the conversation with no tapping. */
/* HANDSFREE-LOGIC-START (pure, unit-testable) */
const HF_DIGIT_WORDS = {
  zero: "0", oh: "0", o: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9",
  sunna: "0", shunya: "0", okati: "1", rendu: "2", moodu: "3", mudu: "3",
  nalugu: "4", naalugu: "4", aidu: "5", ayidu: "5",
  aaru: "6", aru: "6", edu: "7", yedu: "7", enimidi: "8", yenimidi: "8",
  tommidi: "9", thommidi: "9", tomidi: "9",
  "సున్నా": "0", "ఒకటి": "1", "రెండు": "2", "మూడు": "3", "నాలుగు": "4",
  "ఐదు": "5", "ఆరు": "6", "ఏడు": "7", "ఎనిమిది": "8", "తొమ్మిది": "9",
  "౦": "0", "౧": "1", "౨": "2", "౩": "3", "౪": "4",
  "౫": "5", "౬": "6", "౭": "7", "౮": "8", "౯": "9"
};
function spokenDigits(text) {
  const tokens = String(text || "").toLowerCase().replace(/[-,]/g, " ").split(/\s+/).filter(Boolean);
  let out = "";
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) { out += tok; continue; }
    if (HF_DIGIT_WORDS[tok] !== undefined) { out += HF_DIGIT_WORDS[tok]; continue; }
    // mixed token like "pin1234" or Telugu digits inside a token
    const mixed = tok.replace(/[౦-౯]/g, (c) => HF_DIGIT_WORDS[c]);
    const digits = mixed.match(/\d+/g);
    if (digits && /pin|code|phone|number|flat/.test(tok) === false && tok.length <= 12) out += digits.join("");
  }
  return out;
}
function normalizeSpokenNumbers(text) {
  return String(text || "").split(/(\s+)/).map((tok) => {
    const key = tok.toLowerCase().replace(/[.,]$/, "");
    return HF_DIGIT_WORDS[key] !== undefined ? HF_DIGIT_WORDS[key] : tok;
  }).join("");
}
function detectYesNo(text) {
  const s = " " + String(text || "").toLowerCase().trim() + " ";
  if (/\b(no|not|wrong|incorrect|kaadu|kadu|ledu|vaddu)\b|కాదు|లేదు|వద్దు|తప్పు/.test(s)) return "no";
  if (/\b(yes|yeah|correct|right|ok|okay|sare|sarē|avunu|avunandi)\b|అవును|సరే|ఒకే/.test(s)) return "yes";
  return "";
}
function isCancelWord(text) {
  return /\b(cancel|stop|aapu|aapandi|vaddu)\b|రద్దు|ఆపండి|వద్దు/i.test(String(text || ""));
}
function parseGateIntent(text) {
  const s = String(text || "").toLowerCase();
  const has = (re) => re.test(s);
  if (has(/going out|go out|exit|leaving|bayataki|bayataku|veltunnanu|velthunnanu|velthunna|veltunna|బయటకు|వెళ్తున్నాను|వెళ్ళిపోతున్నాను/))
    return { branch: "out", category: "", direction: "out", mode: "" };
  if (has(/flat owner|owner|resident|nenu owner|naa flat|na flat|ikkade untanu|ikkada untanu|యజమాని|ఓనర్|నివాసి|నా ఫ్లాట్/))
    return { branch: "owner", category: "flat-owner", direction: "in", mode: "Resident" };
  if (has(/delivery|parcel|courier|food delivery|swiggy|zomato|డెలివరీ|పార్సెల్|కొరియర్/))
    return { branch: "delivery", category: "delivery", direction: "in", mode: "Delivery" };
  if (has(/service|repair|plumber|electrician|maid|technician|ac repair|సర్వీస్|రిపేర్|పనిమనిషి/))
    return { branch: "service", category: "service", direction: "in", mode: "Service" };
  if (has(/visitor|guest|coming in|come in|vastunnanu|vasthunnanu|vastunna|vasthunna|lopala ki|lopaliki|lopaliki vast|సందర్శకుడు|అతిథి|లోపలికి|వస్తున్నాను|వస్తున్నా/))
    return { branch: "visitor", category: "visitor", direction: "in", mode: "Visitor" };
  return { branch: "unknown", category: "", direction: "", mode: "" };
}
function parseExitWho(text) {
  const s = String(text || "").toLowerCase();
  if (/flat owner|owner|resident|యజమాని|ఓనర్|నివాసి/.test(s)) return "flat-owner";
  if (/visitor|guest|delivery|service|సందర్శకుడు|అతిథి/.test(s)) return "visitor";
  return "";
}
// Exact detail order: name -> room/flat -> reason -> category -> mobile.
const HF_FIELD_ORDER = ["name", "flat", "reason", "category", "phone"];
function parseCategory(text, fallback = "") {
  const s = String(text || "").toLowerCase();
  if (/delivery|parcel|courier|swiggy|zomato|డెలివరీ|పార్సెల్|కొరియర్/.test(s)) return "delivery";
  if (/service|repair|plumber|electrician|maid|technician|సర్వీస్|రిపేర్|పనిమనిషి/.test(s)) return "service";
  if (/cab|taxi|vehicle|driver|క్యాబ్|వాహనం/.test(s)) return "cab";
  if (/visitor|guest|friend|relative|సందర్శకుడు|అతిథి/.test(s)) return "visitor";
  return fallback;
}
function hfMissingFields(d, validFlats = []) {
  const missing = [];
  if (!d.name) missing.push("name");
  if (!d.flat || (validFlats.length && !validFlats.includes(String(d.flat).toUpperCase()))) missing.push("flat");
  if (!d.reason) missing.push("reason");
  if (!["visitor","delivery","service","cab"].includes(d.category) || d.categoryConfirmed !== true) missing.push("category");
  if (!/^[6-9]\d{9}$/.test(d.phone || "")) missing.push("phone");
  return missing;
}
function hfNextQuestion(d, validFlats = []) {
  const m = hfMissingFields(d, validFlats);
  return m.length ? m[0] : "auto-submit";
}
function correctionField(text) {
  const s = String(text || "").toLowerCase();
  if (/name|peru|పేరు/.test(s)) return "name";
  if (/flat|room|ఫ్లాట్|రూమ్/.test(s)) return "flat";
  if (/phone|number|mobile|ఫోన్|నంబర్/.test(s)) return "phone";
  if (/reason|why|enduku|కారణం|ఎందుకు/.test(s)) return "reason";
  return "";
}
function hfNextState(state, event) {
  const map = {
    idle: { person: "greeting", cancel: "idle" },
    greeting: { answered: "collecting", cancel: "abandoned", personLeft: "stillThere" },
    collecting: { detailsDone: "otp", cancel: "abandoned", personLeft: "stillThere" },
    otp: { verified: "approval", failed: "denied", cancel: "abandoned", personLeft: "stillThere" },
    confirm: { yes: "otp", no: "collecting", cancel: "abandoned", personLeft: "stillThere" },
    photo: { captured: "approval", cancel: "abandoned", personLeft: "stillThere" },
    approval: { granted: "granted", denied: "denied", cancel: "abandoned" },
    stillThere: { answered: "collecting", timeout: "abandoned", cancel: "abandoned" },
    granted: { done: "idle" }, denied: { done: "idle" }, abandoned: { done: "idle" }
  };
  return (map[state] && map[state][event]) || state;
}
/* HANDSFREE-LOGIC-END */

const HF_TEXT = {
  en: {
    greeting: "Welcome to GateBook.",
    direction: "Do you want to come inside the apartment, go outside, or are you an apartment owner? You can also say delivery partner or service.",
    directionAgain: "Sorry, I did not understand. Please say: coming inside, going outside, apartment owner, delivery partner, or service. You can also tap an option.",
    name: "What is your full name?",
    phone: "Please say your ten digit mobile number, slowly, one digit at a time.",
    category: "Are you a visitor, delivery partner, service person, or cab driver?",
    submitted: "Details submitted automatically. Asking flat owner permission.",
    flat: "Which flat or room number are you going to?",
    reason: "Why have you come? Please tell me the reason for your visit.",
    company: "Why have you come? Please say the reason or your company name.",
    confirm: (d) => `${d.name}, flat ${d.flat}, phone ending ${String(d.phone).slice(-4)}, ${d.reason}. Is this correct? Say yes or no.`,
    whichCorrect: "What should I correct: name, flat, phone, or reason?",
    idPhoto: "Please show your ID card to the camera and hold it still. If it is Aadhaar, cover the first eight digits.",
    photo: "Please look at the camera for your photo.",
    waiting: "Please wait. Asking flat owner permission.",
    photoCaptured: "Photo captured clearly. Now I will ask your details.",
    lookCamera: "Please look at the camera.",
    granted: (name) => `Permission granted. Thank you${name ? ", " + name : ""}. Accepted. Please go inside.`,
    otpAsk: "I have sent an OTP to your mobile. Please say the six digit OTP, slowly, one digit at a time.",
    otpWrong: "That OTP is not correct. Please say the OTP again.",
    otpExpired: "That OTP has expired. I am sending a new OTP. Please say the new six digit OTP.",
    otpFailed: "Declined. Your permission is rejected. Mobile OTP verification failed. Entry is not granted.",
    otpVerified: "Mobile OTP verified. Asking flat owner permission.",
    exitName: "For outing permission, please say your full name. You can also show your QR entry pass to the camera.",
    exitLast4: "Please say the last four digits of your mobile number.",
    exitDenied: "Permission denied for outing. Name or mobile number does not match.",
    exitGranted: (name) => `Permission granted for outing. Thank you, ${name}.`,
    denied: "Declined. Your permission is rejected.",
    deniedTimeout: "Declined. Your permission is rejected. The flat owner did not respond. Please call the owner.",
    stillThere: "Are you still there? Please say yes to continue.",
    abandoned: "No response, so I have cancelled this entry. Thank you.",
    cancelled: "Cancelled. Thank you.",
    ownerName: "Welcome home. Please say your name.",
    ownerFlat: "What is your flat number?",
    pinAsk: "Please say your resident PIN.",
    pinWrong: "That PIN is wrong. Please try again.",
    welcomeHome: (name, flat) => `Welcome home, ${name}, flat ${flat}. Your entry is saved.`,
    exitWho: "Are you a visitor going out, or a flat owner going out?",
    exitCode: "Please say your full name, then the last four digits of your mobile number. You can also show your QR entry pass to the camera.",
    exitNotFound: "Permission denied for outing. Name or mobile number does not match. Please say your name and last four mobile digits again.",
    goodbye: (name, dur) => dur ? `Thank you, ${name}. You were inside for ${dur}. Goodbye.` : `Thank you, ${name}. Your exit is saved. Goodbye.`,
    noHear: "Sorry, I could not hear you.",
    typeFallback: "Voice is not working. Please type your answer below, or tap an option.",
    listening: "Listening… please speak",
    speaking: "GateBook is speaking…",
    watching: "Watching for a person…"
  },
  te: {
    greeting: "గేట్‌బుక్‌కు స్వాగతం.",
    direction: "మీరు అపార్ట్‌మెంట్ లోపలికి రావాలనుకుంటున్నారా, బయటకు వెళ్ళాలనుకుంటున్నారా, లేదా మీరు ఈ అపార్ట్‌మెంట్ ఓనరా? డెలివరీ పార్ట్‌నర్ లేదా సర్వీస్ అని కూడా చెప్పవచ్చు.",
    directionAgain: "క్షమించండి, నాకు అర్థం కాలేదు. లోపలికి వస్తున్నాను, బయటకు వెళ్తున్నాను, అపార్ట్‌మెంట్ ఓనర్, డెలివరీ పార్ట్‌నర్ లేదా సర్వీస్ అని చెప్పండి.",
    name: "మీ పూర్తి పేరు ఏమిటి?",
    phone: "దయచేసి మీ పది అంకెల మొబైల్ నంబర్ నెమ్మదిగా, ఒక్కో అంకె చెప్పండి.",
    category: "మీరు సందర్శకులా, డెలివరీ పార్ట్‌నరా, సర్వీస్ వ్యక్తా, లేదా క్యాబ్ డ్రైవరా?",
    submitted: "వివరాలు ఆటోమేటిక్‌గా సబ్మిట్ అయ్యాయి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను.",
    flat: "మీరు ఏ ఫ్లాట్ లేదా రూమ్ నంబర్‌కు వెళ్తున్నారు?",
    reason: "మీరు ఎందుకు వచ్చారు? దయచేసి కారణం చెప్పండి.",
    company: "మీరు ఎందుకు వచ్చారు? కారణం లేదా మీ కంపెనీ పేరు చెప్పండి.",
    confirm: (d) => `${d.name}, ఫ్లాట్ ${d.flat}, ఫోన్ చివరి అంకెలు ${String(d.phone).slice(-4)}, ${d.reason}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
    whichCorrect: "నేను ఏది సరిచేయాలి: పేరు, ఫ్లాట్, ఫోన్, లేదా కారణమా?",
    idPhoto: "దయచేసి మీ ID కార్డును కెమెరాకు చూపించి స్థిరంగా పట్టుకోండి. ఆధార్ అయితే మొదటి ఎనిమిది అంకెలను కప్పండి.",
    photo: "దయచేసి మీ ఫోటో కోసం కెమెరా వైపు చూడండి.",
    waiting: "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను.",
    photoCaptured: "ఫోటో స్పష్టంగా తీశాను. ఇప్పుడు మీ వివరాలు అడుగుతాను.",
    lookCamera: "దయచేసి కెమెరా వైపు చూడండి.",
    granted: (name) => `అనుమతి మంజూరు అయింది. ధన్యవాదాలు${name ? ", " + name : ""}. అంగీకరించబడింది. లోపలికి వెళ్ళండి.`,
    otpAsk: "మీ మొబైల్‌కు OTP పంపాను. దయచేసి ఆరు అంకెల OTP నెమ్మదిగా, ఒక్కో అంకె చెప్పండి.",
    otpWrong: "ఆ OTP సరైనది కాదు. దయచేసి OTP మళ్ళీ చెప్పండి.",
    otpExpired: "ఆ OTP గడువు ముగిసింది. కొత్త OTP పంపుతున్నాను. కొత్త ఆరు అంకెల OTP చెప్పండి.",
    otpFailed: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది. మొబైల్ OTP ధృవీకరణ విఫలమైంది.",
    otpVerified: "మొబైల్ OTP ధృవీకరించబడింది. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను.",
    exitName: "బయటకు వెళ్ళడానికి అనుమతి కోసం, దయచేసి మీ పూర్తి పేరు చెప్పండి. QR ఎంట్రీ పాస్‌ను కెమెరాకు కూడా చూపించవచ్చు.",
    exitLast4: "దయచేసి మీ మొబైల్ నంబర్ చివరి నాలుగు అంకెలు చెప్పండి.",
    exitDenied: "బయటకు వెళ్ళడానికి అనుమతి నిరాకరించబడింది. పేరు లేదా మొబైల్ నంబర్ సరిపోలలేదు.",
    exitGranted: (name) => `బయటకు వెళ్ళడానికి అనుమతి మంజూరు అయింది. ధన్యవాదాలు, ${name}.`,
    denied: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది.",
    deniedTimeout: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది. ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేయండి.",
    stillThere: "మీరు ఇంకా అక్కడే ఉన్నారా? కొనసాగించడానికి అవును అని చెప్పండి.",
    abandoned: "స్పందన లేదు, కాబట్టి ఈ ఎంట్రీని రద్దు చేశాను. ధన్యవాదాలు.",
    cancelled: "రద్దు చేశాను. ధన్యవాదాలు.",
    ownerName: "ఇంటికి స్వాగతం. దయచేసి మీ పేరు చెప్పండి.",
    ownerFlat: "మీ ఫ్లాట్ నంబర్ ఏమిటి?",
    pinAsk: "దయచేసి మీ నివాసి PIN చెప్పండి.",
    pinWrong: "ఆ PIN తప్పు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
    welcomeHome: (name, flat) => `ఇంటికి స్వాగతం, ${name}, ఫ్లాట్ ${flat}. మీ ఎంట్రీ సేవ్ అయింది.`,
    exitWho: "మీరు బయటకు వెళ్తున్న సందర్శకులా, లేదా ఫ్లాట్ యజమానులా?",
    exitCode: "దయచేసి మీ పూర్తి పేరు, తర్వాత మీ మొబైల్ నంబర్ చివరి నాలుగు అంకెలు చెప్పండి. QR ఎంట్రీ పాస్‌ను కెమెరాకు కూడా చూపించవచ్చు.",
    exitNotFound: "బయటకు వెళ్ళడానికి అనుమతి నిరాకరించబడింది. పేరు లేదా మొబైల్ నంబర్ సరిపోలలేదు. పేరు మరియు చివరి నాలుగు అంకెలు మళ్ళీ చెప్పండి.",
    goodbye: (name, dur) => dur ? `ధన్యవాదాలు, ${name}. మీరు లోపల ${dur} ఉన్నారు. వీడ్కోలు.` : `ధన్యవాదాలు, ${name}. మీ ఎగ్జిట్ సేవ్ అయింది. వీడ్కోలు.`,
    noHear: "క్షమించండి, మీ మాట నాకు వినిపించలేదు.",
    typeFallback: "వాయిస్ పని చేయడం లేదు. దయచేసి కింద మీ జవాబు టైప్ చేయండి, లేదా ఒక ఎంపిక నొక్కండి.",
    listening: "వింటున్నాను… దయచేసి మాట్లాడండి",
    speaking: "గేట్‌బుక్ మాట్లాడుతోంది…",
    watching: "వ్యక్తి కోసం చూస్తోంది…"
  }
};
const hfT = () => HF_TEXT[lang] || HF_TEXT.en;

const hf = {
  active: false, session: 0, stage: "idle", details: null, transcript: [],
  recognizer: null, pendingInput: null, speakDone: null,
  cooldownUntil: 0, needLeave: false, lastPersonAt: 0, stillPrompted: false,
  personLeftPending: false, monitor: null, closeTimer: null, scanTimer: null
};
globalThis.__gatebookHandsFreeActive = false;

function hfSetStage(stage) {
  hf.stage = stage;
  const order = ["photo", "collecting", "otp", "approval", "result"];
  const cur = order.indexOf(stage === "greeting" || stage === "confirm" ? "collecting" : stage);
  $$("#hfTimeline li").forEach((li) => {
    const i = order.indexOf(li.dataset.hfstep);
    li.classList.toggle("on", i === cur);
    li.classList.toggle("done", i < cur);
  });
  $("#hfStageLabel").textContent = {
    greeting: "Person arrived", collecting: "Voice details", confirm: "Confirm details",
    photo: "Clear photo capture", otp: "Mobile OTP", approval: "Flat owner permission",
    result: "Entry pass", granted: "Accepted", denied: "Declined",
    abandoned: "Entry cancelled", stillThere: "Are you still there?"
  }[stage] || "Hands-free voice entry";
}
function hfOrb(mode) {
  const orb = $("#hfOrb");
  orb.className = "hf-orb" + (mode ? " " + mode : "");
  orb.textContent = mode === "listening" ? "👂" : mode === "speaking" ? "🔊" : "🎙️";
}
function hfStatus(text) { $("#hfStatus").textContent = text; }
function hfRenderTranscript() {
  $("#hfTranscript").innerHTML = hf.transcript.map((m) =>
    `<div class="hf-bubble ${m.role}"><small>${m.role === "visitor" ? "Visitor" : "GateBook"} · ${fmtTime(m.at)}</small>${esc(m.text)}</div>`).join("");
  $("#hfTranscript").scrollTop = $("#hfTranscript").scrollHeight;
}
function hfSayRecord(text) {
  hf.transcript.push({ role: "app", text, at: Date.now() });
  hfRenderTranscript();
}
function hfHeardRecord(text) {
  if (!text) return;
  hf.transcript.push({ role: "visitor", text, at: Date.now() });
  hfRenderTranscript();
  hfSaveDraft();
}
function hfRenderChecklist() {
  const d = hf.details || {};
  const rows = [
    ["Photo", entry?.photo ? "Captured ✓" : ""],
    ["Direction", d.direction === "out" ? "Going out" : d.direction === "in" ? "Coming in" : ""],
    ["Name", d.name], ["Flat / room", d.flat], ["Reason", d.reason],
    ["Category", d.category], ["Mobile", d.phone],
    ["Mobile OTP", entry?.otpVerified ? "Verified ✓" : (db.settings.otpRequired ? "Waiting…" : "Off in settings")],
    ["ID card", entry?.idPhoto ? "Captured ✓" : ""]
  ];
  $("#hfChecklist").innerHTML = rows.map(([k, v]) =>
    `<li class="${v ? "done" : "missing"}">${v ? "✅" : "⏳"} <strong>${k}:</strong> ${esc(v || "waiting…")}</li>`).join("");
}
function hfSaveDraft(status = "incomplete") {
  if (!entry || !hf.active) return;
  const d = hf.details || {};
  const draft = {
    id: entry.draftVisitId, code: entry.draftCode || "GB-000000", mode: entry.mode || "Visitor",
    category: d.category || entry.category || categoryForMode(entry.mode || "Visitor"),
    direction: d.direction || entry.direction || "in",
    name: d.name || "Voice visitor", flat: d.flat || "", phone: d.phone || "",
    vehicle: d.vehicle || "", reason: d.reason || "",
    photo: entry.photo || "", photoCapturedAt: entry.photoCapturedAt || null, idPhoto: entry.idPhoto || "",
    status, denyReason: status === "abandoned" ? (entry.abandonReason || "person-left") : "",
    guestPass: false, passStatus: status === "denied" ? "rejected" : status === "abandoned" ? "expired" : "pending", handsFree: true,
    otpVerified: !!entry.otpVerified, otpPhone: entry.otpVerified ? (d.phone || "") : "",
    otpVerifiedAt: entry.otpVerifiedAt || null,
    transcript: hf.transcript.slice(),
    approvalDeadline: null, createdAt: entry.draftCreatedAt || Date.now(),
    entryAt: null, exitAt: null
  };
  entry.draftCode = draft.code === "GB-000000" ? genPassCode() : draft.code;
  draft.code = entry.draftCode;
  db.visits = [draft, ...db.visits.filter((v) => v.id !== draft.id)];
  saveDB(); hfRenderChecklist();
}
function hfSpeak(text, record = true) {
  $("#hfQuestion").textContent = text;
  hfStatus(hfT().speaking); hfOrb("speaking");
  if (record) hfSayRecord(text);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; hf.speakDone = null; resolve(); } };
    hf.speakDone = finish;
    try {
      if (!("speechSynthesis" in window)) { setTimeout(finish, 700); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "te" ? "te-IN" : "en-IN"; u.rate = 0.95;
      u.onend = finish; u.onerror = finish;
      speechSynthesis.speak(u);
      setTimeout(finish, Math.min(15000, 2500 + text.length * 90));
    } catch { setTimeout(finish, 700); }
  });
}
function hfResolveInput(value) {
  if (hf.pendingInput) { const r = hf.pendingInput; hf.pendingInput = null; r(value); }
}
function hfWaitInput() {
  return new Promise((resolve) => { hf.pendingInput = resolve; });
}
function hfListenOnce(timeoutMs) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return Promise.resolve({ text: "", error: "unsupported" });
  return new Promise((resolve) => {
    let settled = false, finalText = "";
    const rec = new SR();
    hf.recognizer = rec;
    rec.lang = lang === "te" ? "te-IN" : "en-IN";
    rec.interimResults = true; rec.maxAlternatives = 1;
    const finish = (result) => {
      if (settled) return; settled = true;
      clearTimeout(timer);
      if (hf.recognizer === rec) hf.recognizer = null;
      try { rec.stop(); } catch {}
      resolve(result);
    };
    const timer = setTimeout(() => finish({ text: finalText.trim(), error: finalText.trim() ? "" : "timeout" }), timeoutMs);
    rec.onresult = (ev) => {
      let text = "";
      for (const r of ev.results) text += r[0].transcript;
      finalText = text;
      $("#hfHeard").textContent = "“" + text + "”";
      if ([...ev.results].some((r) => r.isFinal) && text.trim()) finish({ text: text.trim(), error: "" });
    };
    rec.onerror = (ev) => finish({ text: finalText.trim(), error: ev.error || "error" });
    rec.onend = () => finish({ text: finalText.trim(), error: finalText.trim() ? "" : "no-speech" });
    hfStatus(hfT().listening); hfOrb("listening");
    try { rec.start(); } catch { finish({ text: "", error: "error" }); }
  });
}
function hfShowOptions(options) {
  const box = $("#hfOptions");
  if (!options || !options.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
  box.innerHTML = options.map((o, i) =>
    `<button type="button" class="hf-option" data-hf-option="${i}">${esc(o.label)}<small>${esc(o.sub || "")}</small></button>`).join("");
  box.classList.remove("hidden");
  box.querySelectorAll("[data-hf-option]").forEach((btn) => btn.addEventListener("click", () => {
    const o = options[Number(btn.dataset.hfOption)];
    $("#hfHeard").textContent = "“" + o.label + "”";
    hfResolveInput({ text: o.value, via: "touch" });
  }));
}
async function hfAsk(question, opts = {}) {
  const session = hf.session;
  const askId = (hf.askId = (hf.askId || 0) + 1);
  const superseded = () => askId !== hf.askId;
  const timeoutMs = (opts.timeout || db.settings.hfTimeout || 8) * 1000;
  hfShowOptions(opts.options || []);
  for (let attempt = 0; attempt < 2; attempt++) {
    if (session !== hf.session) throw { cancelled: true };
    await hfSpeak(attempt === 0 ? question : (opts.repeatQuestion || question));
    if (session !== hf.session) throw { cancelled: true };
    if (hf.personLeftPending) return hfStillThere(question, opts, session);
    const inputPromise = hfWaitInput();
    const listenPromise = hfListenOnce(timeoutMs);
    const result = await Promise.race([listenPromise, inputPromise]);
    if (superseded()) throw { superseded: true };
    if (session !== hf.session) throw { cancelled: true };
    if (result.personLeft) return hfStillThere(question, opts, session);
    if (result.retry) { try { hf.recognizer?.abort(); } catch {} continue; }
    if (result.text) {
      try { hf.recognizer?.abort(); } catch {}
      hf.pendingInput = null;
      if (isCancelWord(result.text) && !opts.allowCancelWord) throw { cancelled: true };
      hfHeardRecord(opts.redactRecord ? "[digits entered — not recorded]" : result.text);
      hfShowOptions([]);
      return result.text;
    }
    if (hf.personLeftPending) return hfStillThere(question, opts, session);
    if (result.error === "unsupported" || result.error === "not-allowed" || result.error === "service-not-allowed") break;
    // timeout / no-speech: loop repeats the question once
  }
  // Touch/type fallback — keep options visible, wait for typed/tapped answer or voice retry
  hfOrb(""); hfStatus(hfT().typeFallback);
  $("#hfQuestion").textContent = question;
  await hfSpeak(hfT().typeFallback);
  while (true) {
    if (session !== hf.session) throw { cancelled: true };
    const result = await hfWaitInput();
    if (superseded()) throw { superseded: true };
    if (result.personLeft) return hfStillThere(question, opts, session);
    if (result.retry) return hfAsk(question, opts);
    if (result.text) {
      if (isCancelWord(result.text) && !opts.allowCancelWord) throw { cancelled: true };
      hfHeardRecord(opts.redactRecord ? "[digits entered — not recorded]" : result.text);
      hfShowOptions([]);
      return result.text;
    }
  }
}
async function hfStillThere(question, opts, session) {
  hf.personLeftPending = false;
  const prevStage = hf.stage;
  hfSetStage("stillThere");
  await hfSpeak(hfT().stillThere);
  const result = await Promise.race([hfListenOnce(15000), hfWaitInput()]);
  if (session !== hf.session) throw { cancelled: true };
  if (result.text && !isCancelWord(result.text)) {
    hfHeardRecord(opts.redactRecord ? "[digits entered — not recorded]" : result.text);
    hf.stillPrompted = false;
    sensor.absentSince = Date.now(); // give them time to continue
    hfSetStage(prevStage);
    return hfAsk(question, opts);
  }
  throw { abandoned: true };
}
function hfCleanName(text) {
  const parsed = parseSentence(normalizeSpokenNumbers(text));
  if (parsed.name) return parsed.name;
  return String(text || "")
    .replace(/^(my name is|i am|i'm|this is|name is|nenu|naa peru|na peru|నా పేరు)\s+/i, "")
    .replace(/[.,]/g, "").trim().split(/\s+/).slice(0, 3).join(" ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
async function hfAskField(field) {
  const d = hf.details;
  const validFlats = db.flats.map((f) => f.flat.toUpperCase());
  const alreadyValid =
    (field === "name" && d.name) || (field === "reason" && d.reason) ||
    (field === "phone" && /^[6-9]\d{9}$/.test(d.phone || "")) ||
    (field === "flat" && d.flat && validFlats.includes(String(d.flat).toUpperCase())) ||
    (field === "category" && ["visitor","delivery","service","cab"].includes(d.category) && d.categoryConfirmed);
  if (alreadyValid) { hfSaveDraft(); return; }
  while (true) {
    const q = field === "reason" && (d.category === "delivery" || d.category === "service")
      ? hfT().company
      : d.category === "flat-owner" && field === "name" ? hfT().ownerName
      : d.category === "flat-owner" && field === "flat" ? hfT().ownerFlat
      : hfT()[field];
    const answer = field === "category" ? await hfAsk(q, { options: [
      { value: "visitor", label: "🧑 Visitor", sub: "సందర్శకుడు" },
      { value: "delivery partner", label: "📦 Delivery partner", sub: "డెలివరీ పార్ట్‌నర్" },
      { value: "service", label: "🛠️ Service", sub: "సర్వీస్" },
      { value: "cab", label: "🚕 Cab", sub: "క్యాబ్" }
    ] }) : await hfAsk(q);
    if (field === "name") {
      d.name = hfCleanName(answer);
      if (d.name) break;
    } else if (field === "phone") {
      const digits = spokenDigits(answer);
      d.phone = digits.length > 10 ? digits.slice(-10) : digits;
      if (/^[6-9]\d{9}$/.test(d.phone)) break;
      await hfSpeak(lang === "te" ? "ఆ ఫోన్ నంబర్ సరైనది కాదు. పది అంకెలు చెప్పండి." : "That phone number is not correct. Please say ten digits.");
    } else if (field === "flat") {
      const m = String(answer).toUpperCase().match(/[A-Z]?\d{1,4}/);
      const flat = m ? m[0] : spokenDigits(answer);
      const match = db.flats.find((f) => f.flat.toUpperCase() === String(flat).toUpperCase());
      if (match) { d.flat = match.flat; break; }
      await hfSpeak(lang === "te" ? `ఫ్లాట్ ${flat} జాబితాలో లేదు. దయచేసి సరైన ఫ్లాట్ నంబర్ చెప్పండి.`
                                  : `Flat ${flat} is not in the list. Please say the correct flat number.`);
    } else if (field === "reason") {
      const parsed = parseSentence(answer);
      d.reason = parsed.reason || String(answer).replace(/[.,]$/, "").trim();
      // Reason may reveal the category (e.g. parcel -> delivery partner);
      // it is still confirmed in the next category question.
      const hinted = parseCategory(answer, "");
      if (hinted) d.category = hinted;
      if (d.reason) break;
    } else if (field === "category") {
      const cat = parseCategory(answer, "");
      if (cat) {
        d.category = cat; d.categoryConfirmed = true;
        entry.mode = { visitor: "Visitor", delivery: "Delivery", service: "Service", cab: "Cab" }[cat];
        entry.category = cat;
        break;
      }
      await hfSpeak(lang === "te" ? "దయచేసి సందర్శకుడు, డెలివరీ పార్ట్‌నర్, సర్వీస్ లేదా క్యాబ్ అని చెప్పండి."
                                  : "Please say visitor, delivery partner, service, or cab.");
    }
    hfSaveDraft();
  }
  hfSaveDraft();
}
async function hfCapture(kind) {
  const video = $("#hfVideo");
  const ready = video.readyState >= 2 && video.videoWidth;
  if (ready) {
    const img = captureFrame(video, kind === "id" ? 1024 : 960);
    if (kind === "id") { entry.idPhoto = img; $("#hfIdPhoto").src = img; $("#hfIdPhoto").classList.remove("hidden"); }
    else { entry.photo = img; $("#hfPhoto").src = img; $("#hfPhoto").classList.remove("hidden"); }
    hfSaveDraft();
    return true;
  }
  // Upload fallback: wait for the matching file input
  hfStatus(kind === "id" ? "Camera unavailable — please upload ID card photo" : "Camera unavailable — please upload your photo");
  const input = $(kind === "id" ? "#hfIdUpload" : "#hfPhotoUpload");
  const file = await new Promise((resolve) => {
    const onChange = () => { input.removeEventListener("change", onChange); resolve(input.files[0] || null); };
    input.addEventListener("change", onChange);
    hf.pendingInput = (v) => { if (v && v.cancelled) resolve(null); };
  });
  if (!file) throw { cancelled: true };
  const img = await fileToDataUrl(file, kind === "id" ? 1024 : 960);
  if (kind === "id") { entry.idPhoto = img; $("#hfIdPhoto").src = img; $("#hfIdPhoto").classList.remove("hidden"); }
  else { entry.photo = img; $("#hfPhoto").src = img; $("#hfPhoto").classList.remove("hidden"); }
  hfSaveDraft();
  return true;
}
async function hfPhotoStep() {
  hfSetStage("photo");
  // Face photo was already captured FIRST, before any detail question.
  if (!entry.photo && !entry.photoFallback) await hfCaptureFirst();
  if (idRequiredFor(entry.mode) && !entry.idPhoto) {
    await hfSpeak(hfT().idPhoto);
    for (let n = 4; n > 0; n--) {
      $("#hfQuestion").textContent = hfT().idPhoto + "  " + n;
      await new Promise((r) => setTimeout(r, 1000));
    }
    await hfCapture("id");
  }
  hfSaveDraft();
}
function hfShowResult(html) {
  const box = $("#hfResult");
  box.innerHTML = html;
  box.classList.remove("hidden");
  $("#hfDoneBtn").classList.remove("hidden");
}
async function hfOtpStep() {
  // Mobile OTP verification (demo SMS inbox — no real SMS in this build).
  if (!db.settings.otpRequired) return true;
  hfSetStage("otp");
  const d = hf.details;
  entry.otpState = otpCreate(d.phone);
  entry.otpVerified = false; entry.otpVerifiedAt = null;
  showDemoSms(d.phone, entry.otpState.code, "#hfDemoSms");
  hfSaveDraft();
  for (let round = 0; round < 4; round++) {
    const answer = await hfAsk(round === 0 ? hfT().otpAsk : hfT().otpWrong,
      { timeout: 15, redactRecord: true });
    if (/resend|again|malli|మళ్ళీ/i.test(answer) && spokenDigits(answer).length < 6) {
      const check = otpCanResend(entry.otpState);
      if (check.ok) {
        entry.otpState = otpCreate(d.phone);
        showDemoSms(d.phone, entry.otpState.code, "#hfDemoSms");
        await hfSpeak(hfT().otpAsk);
      } else await hfSpeak(lang === "te" ? "దయచేసి కొంచెం వేచి ఉండండి." : "Please wait before resending the OTP.");
      continue;
    }
    const result = otpVerify(entry.otpState, spokenDigits(answer));
    entry.otpState = result.state;
    if (result.ok) {
      entry.otpVerified = true; entry.otpVerifiedAt = Date.now();
      $("#hfDemoSms")?.classList.add("hidden");
      hfSaveDraft();
      await hfSpeak(hfT().otpVerified);
      return true;
    }
    if (result.reason === "expired") {
      entry.otpState = otpCreate(d.phone);
      showDemoSms(d.phone, entry.otpState.code, "#hfDemoSms");
      await hfSpeak(hfT().otpExpired);
      continue;
    }
    if (result.reason === "locked") break;
    // wrong-code: loop asks again (attempts tracked in otpState)
  }
  // OTP failed / locked: entry NOT granted, logged as denied.
  $("#hfDemoSms")?.classList.add("hidden");
  hfSetStage("result");
  hfSaveDraft("denied");
  const v = db.visits.find((x) => x.id === entry.draftVisitId);
  if (v) { v.denyReason = "otp-failed"; v.otpVerified = false; v.transcript = hf.transcript.slice(); saveDB(); }
  hfShowResult(`<div class="result-emoji">⛔</div><h2>${announcementFor("denied", lang, "otp-failed").headline}</h2>
    <p class="muted">${announcementFor("denied", lang, "otp-failed").sub}</p>`);
  await hfSpeak(hfT().otpFailed);
  return false;
}
async function hfSubmitAndWait() {
  hfSetStage("approval");
  const d = hf.details;
  $("#fName").value = d.name; $("#fFlat").value = d.flat; $("#fPhone").value = d.phone;
  $("#fVehicle").value = d.vehicle || ""; $("#fReason").value = d.reason;
  if ($("#fCategory")) $("#fCategory").value = d.category;
  entry.category = d.category; entry.direction = d.direction; entry.transcript = hf.transcript;
  $("#submitEntryBtn").click();
  reloadDB();
  const submitted = db.visits.find((x) => x.id === entry.draftVisitId);
  if (submitted && submitted.status === "waiting") await hfSpeak(hfT().submitted);
  const visitId = entry.draftVisitId;
  let announcedWait = true;
  for (let i = 0; i < 900; i++) {
    reloadDB();
    const v = db.visits.find((x) => x.id === visitId);
    if (!v) break;
    if (v.status === "inside" || v.status === "denied") {
      hfSetStage("result");
      // attach final transcript (includes approval announcement below)
      if (v.status === "inside") {
        hfShowResult(`<div class="result-emoji">✅</div><h2>${announcementFor("inside", lang, "", v.name).headline}</h2>
          ${entryPassCardHtml(v, "hfQrBox")}`);
        renderPassQr($("#hfQrBox"), v);
        await hfSpeak(hfT().granted(v.name));
      } else {
        hfShowResult(`<div class="result-emoji">⛔</div><h2>${announcementFor("denied", lang, v.denyReason).headline}</h2>
          ${v.photo ? `<img class="pass-photo" src="${v.photo}" alt="Visitor photo">` : ""}
          <p>${esc(v.name)} · Flat ${esc(v.flat)}</p>
          <p class="muted">${announcementFor("denied", lang, v.denyReason).sub}</p>`);
        await hfSpeak(v.denyReason === "owner-timeout" ? hfT().deniedTimeout : hfT().denied);
      }
      v.transcript = hf.transcript.slice(); saveDB();
      return v;
    }
    if (!announcedWait) announcedWait = true;
    await new Promise((r) => setTimeout(r, 700));
  }
  return null;
}
async function hfVerifyResident(flatObj) {
  // Flat-owner verification is resident PIN only.
  if (!flatObj || !flatObj.pinHash) {
    await hfSpeak(lang === "te" ? "ఈ ఫ్లాట్‌కు PIN లేదు. దయచేసి అడ్మిన్‌ను PIN సెట్ చేయమని అడగండి."
                                : "No PIN is set for this flat. Please ask the admin to set your resident PIN.");
    return false;
  }
  for (let tries = 0; tries < 3; tries++) {
    const answer = await hfAsk(hfT().pinAsk, {
      timeout: 12, redactRecord: true,
      options: [{ value: "pin", label: "🔢 PIN", sub: "Say / type PIN" }]
    });
    const pin = spokenDigits(answer);
    if (pin.length >= 4 && await pinMatches(pin, flatObj.pinHash)) return true;
    if (tries < 2) await hfSpeak(hfT().pinWrong);
  }
  return false;
}
function hfFinishMovement(record, resultHtml) {
  record.transcript = hf.transcript.slice();
  db.visits = [record, ...db.visits.filter((v) => v.id !== record.id)];
  saveDB(); updateInsideCount();
  hfSetStage("result");
  hfShowResult(resultHtml);
  return record;
}
async function hfOwnerInFlow() {
  const d = hf.details;
  d.category = "flat-owner"; d.direction = "in"; entry.mode = "Resident";
  entry.category = d.category; entry.direction = d.direction;
  await hfAskField("name");
  await hfAskField("flat");
  const flatObj = db.flats.find((f) => f.flat === d.flat);
  d.phone = flatObj?.phone ? String(flatObj.phone).replace(/\D/g, "").slice(-10) : "";
  d.reason = "Flat owner entry";
  hfSaveDraft();
  const ok = await hfVerifyResident(flatObj);
  if (!ok) {
    hfSaveDraft("denied");
    const v = db.visits.find((x) => x.id === entry.draftVisitId);
    if (v) { v.denyReason = "resident-auth-failed"; v.transcript = hf.transcript.slice(); saveDB(); }
    hfShowResult(`<div class="result-emoji">⛔</div><h2>${lang === "te" ? "ధృవీకరణ విఫలమైంది" : "Verification failed"}</h2>`);
    await hfSpeak(hfT().denied);
    return;
  }
  const record = {
    id: entry.draftVisitId, code: entry.draftCode, mode: "Resident",
    category: "flat-owner", direction: "in", name: d.name, flat: d.flat, phone: d.phone,
    vehicle: "", reason: d.reason, photo: entry.photo || "", idPhoto: "",
    status: "inside", denyReason: "", guestPass: false, passStatus: "active", passIssuedAt: Date.now(), passUsedAt: null,
    handsFree: true, otpVerified: false, exitVerification: "", transcript: hf.transcript.slice(),
    approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: Date.now(), exitAt: null
  };
  hfFinishMovement(record, `<div class="result-emoji">🏠</div><h2>${announcementFor("inside", lang, "", d.name).headline}</h2>
    ${entryPassCardHtml(record, "hfQrBox")}`);
  renderPassQr($("#hfQrBox"), record);
  await hfSpeak(hfT().granted(d.name) + " " + hfT().welcomeHome(d.name, d.flat));
  const v = db.visits.find((x) => x.id === record.id);
  if (v) { v.transcript = hf.transcript.slice(); saveDB(); }
}
async function hfAskWithQr(question, opts = {}) {
  // Voice/touch question raced with QR entry-pass scan (alternative exit).
  const scanPromise = hfScanQrOnce(14000).then((text) => ({ scan: text }));
  const answerPromise = hfAsk(question, opts).then((text) => ({ ask: text }));
  const raced = await Promise.race([answerPromise, scanPromise]);
  if (raced.scan) {
    hf.askId = (hf.askId || 0) + 1;
    try { hf.recognizer?.abort(); } catch {}
    try { speechSynthesis.cancel(); } catch {}
    hf.pendingInput = null;
    hfHeardRecord("QR entry pass shown to camera");
    return { qr: raced.scan };
  }
  return { text: raced.ask };
}
async function hfCompleteOuting(visit, method) {
  const d = hf.details, now = Date.now();
  visit.status = "exited"; visit.exitAt = now;
  visit.passStatus = "exited"; visit.passUsedAt = now;
  visit.exitVerification = method;
  d.name = visit.name; d.flat = visit.flat; d.phone = visit.phone;
  d.reason = visit.reason; d.category = visitCategory(visit);
  const record = {
    id: entry.draftVisitId, code: visit.code, mode: visit.mode,
    category: d.category, direction: "out", name: visit.name, flat: visit.flat, phone: visit.phone,
    vehicle: visit.vehicle || "", reason: visit.reason, photo: entry.photo || visit.photo || "",
    idPhoto: "", status: "exited", denyReason: "", guestPass: !!visit.guestPass,
    passStatus: "exited", passUsedAt: now, handsFree: true,
    otpVerified: !!visit.otpVerified, exitVerification: method,
    transcript: hf.transcript.slice(),
    createdAt: entry.draftCreatedAt, entryAt: visit.entryAt, exitAt: now, linkedVisitId: visit.id
  };
  hfFinishMovement(record, `<div class="result-emoji">👋</div><h2>${esc(outingAnnouncement(visit.name, lang, true))}</h2>
    <p><strong>${esc(visit.name)}</strong> · Flat ${esc(visit.flat)} · Exit verified by ${esc(method)}</p>
    <p>Entered: ${fmtTime(visit.entryAt)} · Exited: ${fmtTime(now)}</p>
    <p class="muted">Inside for <strong>${fmtHMS(now - (visit.entryAt || now))}</strong> (${humanDuration(now - (visit.entryAt || now), lang)})</p>`);
  await hfSpeak(hfT().exitGranted(visit.name) + " " +
    hfT().goodbye(visit.name, humanDuration(now - (visit.entryAt || now), lang)));
  const v = db.visits.find((x) => x.id === record.id);
  if (v) { v.transcript = hf.transcript.slice(); saveDB(); }
}
async function hfOutFlow() {
  const d = hf.details;
  d.direction = "out"; entry.direction = "out";
  let who = "";
  for (let i = 0; i < 2 && !who; i++) {
    const a = await hfAsk(hfT().exitWho, {
      options: [
        { value: "visitor", label: "🧑 Visitor going out", sub: "బయటకు వెళ్తున్న సందర్శకుడు" },
        { value: "flat-owner", label: "🏠 Flat owner going out", sub: "బయటకు వెళ్తున్న ఫ్లాట్ యజమాని" }
      ]
    });
    who = parseExitWho(a) || (a === "visitor" || a === "flat-owner" ? a : "");
  }
  if (!who) who = "visitor";
  d.category = who; entry.category = who;
  hfSaveDraft();
  if (who === "flat-owner") {
    entry.mode = "Resident";
    await hfAskField("name");
    await hfAskField("flat");
    const flatObj = db.flats.find((f) => f.flat === d.flat);
    d.phone = flatObj?.phone ? String(flatObj.phone).replace(/\D/g, "").slice(-10) : "";
    d.reason = "Flat owner exit";
    // Owner outing: resident PIN, or name + last4 matching registered phone.
    let method = "";
    if (flatObj?.pinHash && await hfVerifyResident(flatObj)) method = "resident-pin";
    else if (d.phone) {
      const answer = await hfAsk(hfT().exitLast4, { timeout: 12, redactRecord: true });
      const last4 = spokenDigits(answer).slice(-4);
      if (last4 === d.phone.slice(-4) && namesMatch(d.name, flatObj.resident || d.name))
        method = "name-last4";
      else {
        logDeniedOuting({ name: d.name, last4, photo: entry.photo || "",
          transcript: hf.transcript, category: "flat-owner", flat: d.flat });
      }
    }
    if (!method) {
      hfSaveDraft("denied");
      hfShowResult(`<div class="result-emoji">⛔</div><h2>${esc(outingAnnouncement(d.name, lang, false))}</h2>
        <p class="muted">${lang === "te" ? "దయచేసి సెక్యూరిటీ / అడ్మిన్ సహాయం తీసుకోండి." : "Please take security/admin help."}</p>`);
      await hfSpeak(hfT().exitDenied);
      return;
    }
    reloadDB();
    const insideOwner = db.visits.find((v) => v.status === "inside" &&
      visitCategory(v) === "flat-owner" && v.flat === d.flat && namesMatch(d.name, v.name) &&
      v.id !== entry.draftVisitId);
    if (insideOwner) { await hfCompleteOuting(insideOwner, method); return; }
    const now = Date.now();
    const record = {
      id: entry.draftVisitId, code: entry.draftCode, mode: "Resident",
      category: "flat-owner", direction: "out", name: d.name, flat: d.flat, phone: d.phone,
      vehicle: "", reason: d.reason, photo: entry.photo || "", idPhoto: "",
      status: "exited", denyReason: "", guestPass: false, passStatus: "exited", passUsedAt: now,
      handsFree: true, otpVerified: false, exitVerification: method,
      transcript: hf.transcript.slice(),
      approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: null, exitAt: now
    };
    hfFinishMovement(record, `<div class="result-emoji">👋</div><h2>${esc(outingAnnouncement(d.name, lang, true))}</h2>
      <p><strong>${esc(d.name)}</strong> · Flat ${esc(d.flat)} · Exit verified by ${esc(method)}</p>`);
    await hfSpeak(hfT().exitGranted(d.name) + " " + hfT().goodbye(d.name));
    const v = db.visits.find((x) => x.id === record.id);
    if (v) { v.transcript = hf.transcript.slice(); saveDB(); }
    return;
  }
  // Visitor outing: name + last 4 mobile digits must match the SAME
  // inside record. QR entry pass remains an alternative. Mismatch =
  // permission denied, attempt logged, person stays marked inside.
  entry.mode = "Visitor";
  for (let tries = 0; tries < 3; tries++) {
    const nameRes = tries === 0
      ? await hfAskWithQr(hfT().exitName, { timeout: 12 })
      : { text: await hfAsk(hfT().exitName, { timeout: 12 }) };
    if (nameRes.qr) {
      reloadDB();
      let code = String(nameRes.qr).trim().toUpperCase();
      try { const parsed = JSON.parse(nameRes.qr); if (parsed.code) code = String(parsed.code).toUpperCase(); } catch {}
      const visit = db.visits.find((v) => v.status === "inside" && v.code &&
        v.code.toUpperCase() === code && v.id !== entry.draftVisitId);
      if (visit) { await hfCompleteOuting(visit, "qr-pass"); return; }
      logDeniedOuting({ name: "QR pass not matched", last4: "", photo: entry.photo || "",
        transcript: hf.transcript });
      await hfSpeak(hfT().exitDenied);
      continue;
    }
    const spokenName = hfCleanName(nameRes.text);
    const last4Answer = await hfAsk(hfT().exitLast4, { timeout: 12, redactRecord: true });
    const last4 = spokenDigits(last4Answer).slice(-4);
    reloadDB();
    const inside = db.visits.filter((v) => v.id !== entry.draftVisitId);
    const result = matchExitCandidate(inside, spokenName, last4);
    if (result.ok) { await hfCompleteOuting(result.visit, "name-last4"); return; }
    logDeniedOuting({ name: spokenName, last4, photo: entry.photo || "",
      transcript: hf.transcript });
    d.name = spokenName; hfSaveDraft();
    if (tries < 2) await hfSpeak(hfT().exitNotFound);
  }
  hfSaveDraft("denied");
  hfShowResult(`<div class="result-emoji">⛔</div><h2>${esc(outingAnnouncement(d.name, lang, false))}</h2>
    <p class="muted">${lang === "te" ? "దయచేసి సెక్యూరిటీ / అడ్మిన్ సహాయం తీసుకోండి." : "Please take security/admin help."}</p>`);
  await hfSpeak(hfT().exitDenied + " " +
    (lang === "te" ? "దయచేసి సెక్యూరిటీ సహాయం తీసుకోండి." : "Please take security help."));
}
function hfScanQrOnce(timeoutMs) {
  return new Promise((resolve) => {
    if (!("BarcodeDetector" in window)) { setTimeout(() => resolve(""), timeoutMs); return; }
    let detector;
    try { detector = new BarcodeDetector({ formats: ["qr_code"] }); }
    catch { setTimeout(() => resolve(""), timeoutMs); return; }
    const started = Date.now();
    const tick = async () => {
      if (!hf.active || Date.now() - started > timeoutMs) { resolve(""); return; }
      const video = $("#hfVideo");
      if (video.readyState >= 2) {
        try {
          const codes = await detector.detect(video);
          if (codes.length) { resolve(codes[0].rawValue || ""); return; }
        } catch { resolve(""); return; }
      }
      hf.scanTimer = setTimeout(tick, 450);
    };
    tick();
  });
}
async function hfVisitorFlow(branch) {
  const d = hf.details;
  d.direction = "in"; entry.direction = "in";
  if (branch === "delivery" || branch === "service") {
    d.category = branch; entry.mode = branch === "delivery" ? "Delivery" : "Service";
  } else {
    d.category = "visitor"; entry.mode = "Visitor";
  }
  entry.category = d.category;
  hfSetStage("collecting");
  // Exact order after clear photo capture: name -> room/flat -> purpose ->
  // category (visitor / delivery partner / service / cab) -> mobile ->
  // mobile OTP -> automatic submit -> flat-owner permission -> granted
  // announcement with name + entry pass.
  await hfAskField("name");
  await hfAskField("flat");
  await hfAskField("reason");
  await hfAskField("category");
  await hfAskField("phone");
  if (!(await hfOtpStep())) return; // OTP failed: not granted, logged
  await hfPhotoStep(); // ID photo only, if required; face photo already captured first
  await hfSubmitAndWait(); // automatic submit -> flat-owner permission -> entry pass
}

// CAPTURE FIRST: person appears -> auto-capture a CLEAR photo (best frame,
// sharpness/brightness checked, retake up to 3x if blurry/dark) -> only
// then ask details. Photo shown large for confirmation.
async function hfCaptureFirst() {
  hfSetStage("photo");
  const video = $("#hfVideo");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  entry.captureAttempts = 0;
  const personPresent = () => !sensor.absentSince || Date.now() - sensor.absentSince < 3000;
  while (nextCaptureAction({ captured: !!entry.photo, fallbackResolved: !!entry.photoFallback,
      attempts: entry.captureAttempts, personPresent: personPresent() }) === "capture") {
    entry.captureAttempts++;
    const candidates = [];
    const detector = ("FaceDetector" in window) ? (() => { try { return new FaceDetector({ fastMode: true }); } catch { return null; } })() : null;
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 150));
      const src = $("#sensorVideo").videoWidth ? $("#sensorVideo") : video;
      if (!src.videoWidth) { if (!personPresent()) break; continue; }
      const metrics = frameMetrics(src);
      if (detector && src.readyState >= 2) {
        try { metrics.faceSeen = (await detector.detect(src)).length > 0; } catch {}
        metrics.score = frameQualityScore(metrics);
      }
      candidates.push({ metrics, img: captureFrame(src) });
      if (isClearFrame(metrics)) break; // clear frame kanipinchagane ventane teesuko
      if (!personPresent()) break;
    }
    const best = pickBestFrame(candidates);
    if (best && captureQualityDecision(entry.captureAttempts, best.metrics) === "accept") {
      entry.photo = best.img; entry.photoQuality = best.metrics;
      entry.photoCapturedAt = Date.now();
      $("#hfPhoto").src = entry.photo; $("#hfPhoto").classList.remove("hidden");
      $("#hfQuestion").textContent = "✅ " + hfT().photoCaptured;
      hfSaveDraft(); // draft saved WITH clear photo + timestamp, before details
      await hfSpeak(hfT().photoCaptured);
      return true;
    }
    if (!personPresent() && entry.captureAttempts >= 1) throw { abandoned: true };
    if (entry.captureAttempts < 3) {
      const dark = best && best.metrics.brightness < 45;
      await hfSpeak(dark
        ? (lang === "te" ? "ఫోటో చీకటిగా ఉంది. దయచేసి వెలుగు వైపు చూసి కెమెరా వైపు చూడండి." : "The photo is too dark. Please face the light and look at the camera.")
        : (lang === "te" ? "ఫోటో స్పష్టంగా లేదు. దయచేసి కెమెరా వైపు చూసి స్థిరంగా నిలబడండి." : "The photo is not clear. Please look at the camera and stay still."));
    }
  }
  if (!entry.photo && !entry.photoFallback) {
    await hfSpeak(lang === "te" ? "ఫోటో స్పష్టంగా రాలేదు. దయచేసి ఫోటో అప్‌లోడ్ చేయండి లేదా కెమెరా ముందు నిలబడండి."
                                : "I could not capture a clear photo. Please upload a photo, or stand in front of the camera.");
    await hfCapture("face");
    entry.photoCapturedAt = entry.photoCapturedAt || Date.now();
    hfSaveDraft();
    await hfSpeak(hfT().photoCaptured);
  }
  return !!entry.photo;
}
async function startHandsFree(source = "auto") {
  if (hf.active) return;
  if (source === "auto" && (!db.settings.autoVoice || !db.settings.handsFreeEnabled)) return;
  hf.active = true;
  globalThis.__gatebookHandsFreeActive = true;
  hf.session++;
  const session = hf.session;
  hf.transcript = [];
  hf.details = { name: "", flat: "", phone: "", reason: "", vehicle: "", category: "", direction: "" };
  hf.stillPrompted = false; hf.personLeftPending = false;
  entry = { mode: "Visitor", photo: "", idPhoto: "", guestPass: null,
    handsFree: true, transcript: hf.transcript, otpState: null, otpVerified: false, otpVerifiedAt: null,
    category: "", direction: "", draftVisitId: uid(), draftCode: genPassCode(), draftCreatedAt: Date.now() };
  // UI reset + open
  $("#hfOverlay").classList.remove("hidden");
  $("#hfResult").classList.add("hidden"); $("#hfResult").innerHTML = "";
  $("#hfDoneBtn").classList.add("hidden");
  $("#hfHeard").textContent = ""; $("#hfTyped").value = "";
  ["#hfPhoto", "#hfIdPhoto"].forEach((id) => $(id).classList.add("hidden"));
  $("#hfDemoSms")?.classList.add("hidden");
  hfSetStage("greeting"); hfRenderTranscript(); hfRenderChecklist();
  const video = $("#hfVideo");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  // Sensor watches for a person and captures a photo only — no video
  // recording. Photo capture is step one below, before any question.
  if (db.settings.sensor && !sensor.stream) await startSensor();
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  hfSaveDraft();
  // Person-left monitor
  clearInterval(hf.monitor);
  hf.monitor = setInterval(() => {
    hfRenderChecklist();
    if (!hf.active || hf.stillPrompted) return;
    if (!["greeting", "collecting", "confirm", "photo", "otp"].includes(hf.stage)) return; // includes capture-first + OTP
    if (sensor.stream && sensor.absentSince &&
        Date.now() - sensor.absentSince >= (db.settings.stopSeconds || 10) * 1000) {
      hf.stillPrompted = true;
      hf.personLeftPending = true;
      try { hf.recognizer?.abort(); } catch {}
      try { speechSynthesis.cancel(); } catch {}
      if (hf.speakDone) hf.speakDone();
      hfResolveInput({ personLeft: true });
    }
  }, 1000);
  try {
    // 1) CAPTURE FIRST — no detail question is asked before the photo.
    await hfCaptureFirst();
    if (session !== hf.session) return;
    // 2) Greeting, then FIRST question: coming in / flat owner / going out / delivery-service
    const greeting = db.settings.greetingText || hfT().greeting;
    await hfSpeak(greeting);
    let intent = { branch: "unknown" };
    for (let i = 0; i < 2 && intent.branch === "unknown"; i++) {
      const answer = await hfAsk(i === 0 ? hfT().direction : hfT().directionAgain, {
        options: [
          { value: "visitor coming in", label: "🧑 Visitor coming in", sub: "లోపలికి వస్తున్నాను" },
          { value: "flat owner", label: "🏠 Flat owner", sub: "నేను ఫ్లాట్ యజమానిని" },
          { value: "going out", label: "🚪 Going out", sub: "బయటకు వెళ్తున్నాను" },
          { value: "delivery", label: "📦 Delivery", sub: "డెలివరీ / పార్సెల్" },
          { value: "service", label: "🛠️ Service", sub: "సర్వీస్ / రిపేర్" }
        ]
      });
      intent = parseGateIntent(answer);
      // A full sentence answer may already contain details — keep them
      const parsed = parseSentence(normalizeSpokenNumbers(answer));
      for (const k of ["name", "flat", "phone", "vehicle", "reason"])
        if (parsed[k] && !hf.details[k]) hf.details[k] = parsed[k];
      hfSaveDraft();
    }
    if (intent.branch === "unknown") intent = { branch: "visitor", category: "visitor", direction: "in", mode: "Visitor" };
    hf.details.category = intent.category;
    hf.details.direction = intent.direction;
    entry.category = intent.category; entry.direction = intent.direction;
    hfSaveDraft();
    // 3) Branch
    if (intent.branch === "owner") await hfOwnerInFlow();
    else if (intent.branch === "out") await hfOutFlow();
    else await hfVisitorFlow(intent.branch);
    if (session !== hf.session) return;
    hf.cooldownUntil = Date.now() + 30000;
    hf.needLeave = true;
    clearTimeout(hf.closeTimer);
    hf.closeTimer = setTimeout(() => closeHandsFree(), 20000);
  } catch (e) {
    if (session !== hf.session) return;
    const abandoned = !!(e && e.abandoned);
    entry.abandonReason = abandoned ? "person-left" : "cancelled";
    hfSetStage("abandoned");
    hfSaveDraft("abandoned");
    try { await hfSpeak(abandoned ? hfT().abandoned : hfT().cancelled); } catch {}
    hf.cooldownUntil = Date.now() + 15000;
    hf.needLeave = true;
    clearTimeout(hf.closeTimer);
    hf.closeTimer = setTimeout(() => closeHandsFree(), 5000);
  } finally {
    clearInterval(hf.monitor);
    hfOrb("");
    updateHandsFreeUI();
  }
}
function closeHandsFree() {
  clearTimeout(hf.closeTimer);
  clearInterval(hf.monitor);
  clearTimeout(hf.scanTimer);
  hf.session++;
  hf.active = false;
  globalThis.__gatebookHandsFreeActive = false;
  try { hf.recognizer?.abort(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
  hfResolveInput({ text: "", cancelled: true });
  $("#hfOverlay").classList.add("hidden");
  show("gate");
  updateHandsFreeUI();
}
function cancelHandsFree() {
  if (!hf.active) return;
  clearInterval(waitTimer);
  if (entry) { entry.abandonReason = "cancelled"; hfSaveDraft("abandoned"); }
  hf.session++;
  try { hf.recognizer?.abort(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
  if (hf.speakDone) hf.speakDone();
  hfResolveInput({ text: "cancel", via: "touch" });
  // The flow's cancel handling saves the abandoned draft; force-close shortly after
  setTimeout(() => { if (hf.active) closeHandsFree(); }, 1200);
}
function hfSensorTick(person, now) {
  if (person) {
    hf.lastPersonAt = now;
    if (hf.needLeave && hf.cooldownUntil < now) hf.needLeave = false;
    if (hf.active) hf.stillPrompted = false;
  } else if (hf.needLeave && sensor.absentSince && now - sensor.absentSince >= 2000) {
    hf.needLeave = false; // person left: re-arm for the next arrival
  }
  if (hf.active || currentView !== "gate") return;
  if (!db.settings.autoVoice || !db.settings.handsFreeEnabled) return;
  if (hf.needLeave || now < hf.cooldownUntil) return;
  if (person && sensor.personSince && now - sensor.personSince >= 500 &&
      (sensor.state === "detected" || sensor.state === "present")) {
    startHandsFree("auto");
  }
}
function updateHandsFreeUI() {
  const toggle = $("#hfToggle"), btn = $("#hfEnableBtn"), status = $("#hfGateStatus");
  if (!toggle) return;
  toggle.checked = !!(db.settings.autoVoice && db.settings.handsFreeEnabled);
  btn.textContent = db.settings.handsFreeEnabled
    ? "🎙️ Hands-free voice enabled ✓" : "🎙️ Enable hands-free voice";
  status.textContent = hf.active
    ? "🎙️ Voice conversation in progress…"
    : db.settings.handsFreeEnabled && db.settings.autoVoice
      ? "✅ Automatic voice is ON. When a person comes to the gate, GateBook will capture the photo, ask by voice, listen, ask the flat owner and issue the entry pass — no tapping needed. Keep this gate screen open."
      : "When a person comes to the gate, GateBook will automatically ask by voice, listen to the answers, ask the flat owner, and issue the entry pass — no tapping needed.";
}
async function enableHandsFree() {
  // One user gesture: mic + camera/sensor + speaker permission
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((tr) => tr.stop());
  } catch {
    toast("Microphone permission denied — hands-free voice needs the mic. Manual entry still works.");
    $("#hfGateStatus").textContent = "⚠️ Microphone permission denied. Allow the microphone in the browser, then tap Enable again. Manual entry still works.";
    return false;
  }
  db.settings.sensor = true;
  const sensorOk = await startSensor();
  if (!sensorOk) $("#hfGateStatus").textContent =
    "⚠️ Camera/sensor could not start, so automatic person detection will not work yet. Allow camera permission, then tap Enable again. Manual voice entry still works.";
  db.settings.autoVoice = true;
  db.settings.handsFreeEnabled = true;
  saveDB(); updateHandsFreeUI();
  try {
    const u = new SpeechSynthesisUtterance(lang === "te"
      ? "హ్యాండ్స్ ఫ్రీ వాయిస్ ఆన్ అయింది. వ్యక్తి రాగానే నేను మాట్లాడతాను."
      : "Hands-free voice is on. I will speak when a person arrives.");
    u.lang = lang === "te" ? "te-IN" : "en-IN";
    speechSynthesis.speak(u);
  } catch {}
  toast("Hands-free voice enabled — person vaste automatic ga adugutundi 🎙️");
  return true;
}
$("#hfEnableBtn").addEventListener("click", enableHandsFree);
$("#hfToggle").addEventListener("change", async (e) => {
  if (e.target.checked) {
    if (!db.settings.handsFreeEnabled) await enableHandsFree();
    else { db.settings.autoVoice = true; saveDB(); if (db.settings.sensor) startSensor(); }
  } else {
    db.settings.autoVoice = false; saveDB();
    if (hf.active) cancelHandsFree();
  }
  updateHandsFreeUI();
});
$("#hfStartNowBtn").addEventListener("click", async () => {
  if (!db.settings.handsFreeEnabled && !(await enableHandsFree())) return;
  startHandsFree("manual");
});
$("#hfCancelBtn").addEventListener("click", cancelHandsFree);
$("#hfDoneBtn").addEventListener("click", closeHandsFree);
$("#hfRetryBtn").addEventListener("click", () => hfResolveInput({ retry: true }));
$("#hfTypedForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("#hfTyped").value.trim();
  if (!text) return;
  $("#hfTyped").value = "";
  $("#hfHeard").textContent = "“" + text + "”";
  hfResolveInput({ text, via: "typed" });
});
$("#hfLangBtn").addEventListener("click", () => {
  lang = lang === "en" ? "te" : "en";
  db.settings.lang = lang; saveDB(); applyLang();
  $("#hfLangBtn").textContent = lang === "en" ? "తెలుగు" : "English";
});
window.GateBookHandsFree = {
  start: () => startHandsFree("manual"),
  enable: enableHandsFree,
  state: () => ({ active: hf.active, stage: hf.stage, details: hf.details })
};


/* ---------- init ---------- */
loadDB();
fillFlatSelects();
applyLang();
tickClock();
updateInsideCount();
show("gate");
updateSensorUI();
updateHandsFreeUI();
$("#hfLangBtn").textContent = lang === "en" ? "తెలుగు" : "English";
if (db.settings.sensor && navigator.permissions?.query) {
  navigator.permissions.query({ name: "camera" })
    .then((perm) => { if (perm.state === "granted") startSensor(); })
    .catch(() => {});
}
