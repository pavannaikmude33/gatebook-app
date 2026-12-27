"use strict";
/* GateBook — Smart Apartment Gate
   One-sentence voice entry + OTP verification + flat-owner permission +
   sensor-triggered video recording (records only when a person is present)
   + QR pass exit. Single-device demo database in localStorage/IndexedDB;
   see README for the production path. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DB_KEY = "gatebook_db_v1";
const OLD_DB_KEY = "dwaram_gate_db_v1"; // pre-rename storage, migrated on load
const DAY = 86400000;

/* ---------- i18n (gate screens) ---------- */
const I18N = {
  en: { tagline:"Smart Apartment Gate", navGate:"Gate", navInside:"Inside Now", navResident:"Resident", navAdmin:"Admin",
    heroEyebrow:"One sentence. One photo. One QR pass.", heroTitle:"Welcome to the gate",
    heroSub:"Tap who you are, say one sentence, take a photo — the flat owner approves and you get a QR pass for exit.",
    mVisitor:"Visitor", mVisitorSub:"Guest visiting a flat", mDelivery:"Delivery", mDeliverySub:"Parcel, food, courier",
    mCab:"Cab / Vehicle", mCabSub:"Pickup or drop", mService:"Service Staff", mServiceSub:"Repair, maid, plumber",
    mResident:"Resident In / Out", mResidentSub:"I live here", mExit:"Exit with QR / Code", mExitSub:"Show your entry pass",
    havePass:"Have a guest pass code?", havePassSub:"Enter the 6-digit code the flat owner sent you. No waiting for approval.",
    usePass:"Use pass", privacyNote:"🔒 Your photo is taken for gate security. ID-card photos and voice notes are visible only to the admin and are deleted after 30 days.",
    back:"Back", stSpeak:"Speak", stPhoto:"Photo", stApproval:"Approval", stPass:"Pass",
    speakTitle:"say it in one sentence", speakHint:"Example: “My name is Ravi, going to flat 402, phone 9876543210, came to deliver a parcel.”",
    sentenceLabel:"Your sentence (speak or type)", fillDetails:"Fill my details", hearPrompt:"Hear prompt",
    checkDetails:"Check your details", fName:"Full name", fFlat:"Flat number", fPhone:"Phone (10 digits)",
    fVehicle:"Vehicle number (if any)", fReason:"Reason for visit", continuePhoto:"Continue to photo",
    photoTitle:"Photo time", facePhoto:"Your photo", startCamera:"Start camera", takePhoto:"Take photo", retake:"Retake",
    uploadPhoto:"Upload instead", idPhoto:"ID card photo",
    idHint:"Hold your ID card in front of the camera. If it is Aadhaar, cover the first 8 digits with your fingers.",
    idGuideText:"Hold ID card inside this box", captureId:"Capture ID card", uploadId:"Upload ID",
    voiceNote:"Voice note (5 seconds)", voiceHint:"Say your name and why you came. You are being recorded for gate security.",
    record:"Record", requestEntry:"Request entry", waitingTitle:"Waiting for flat owner approval…",
    waitingHint:"Please wait at the gate. This screen updates automatically.", cancelWait:"Cancel and go back",
    exitTitle:"Exit — show your QR pass", scanQr:"Scan QR with camera", stop:"Stop", orTypeCode:"Or type your pass code",
    exitHint:"Pass code from your entry screen, or the last 4 digits of your phone number.",
    passCode:"Pass code / last 4 phone digits", markExit:"Mark my exit",
    insideTitle:"Inside now", insideEmpty:"Nobody is inside right now. 🎉",
    residentTitle:"Resident", residentHint:"Choose your flat and enter your resident PIN (given by the admin).",
    resPin:"Resident PIN", login:"Login", logout:"Logout", waitingApprovals:"Waiting for your approval",
    guestPass:"Guest pass", guestPassHint:"Expecting someone? Make a one-time code and send it to them.",
    validFor:"Valid for", createPass:"Create pass code", todayVisitors:"Today's visitors to your flat",
    footerNote:"Photos, voice notes & video clips auto-delete after the retention period.",
    sensorTitle:"Gate sensor camera", stOtp:"OTP",
    otpTitle:"Verify your phone with OTP", otpHint:"We sent a 6-digit OTP to", otpHint2:"It expires in 5 minutes.",
    otpCode:"Enter OTP", otpVerify:"Verify OTP" },
  te: { tagline:"స్మార్ట్ అపార్ట్‌మెంట్ గేట్", navGate:"గేట్", navInside:"లోపల ఉన్నవారు", navResident:"నివాసి", navAdmin:"అడ్మిన్",
    heroEyebrow:"ఒక వాక్యం. ఒక ఫోటో. ఒక QR పాస్.", heroTitle:"గేట్‌కు స్వాగతం",
    heroSub:"మీరు ఎవరో నొక్కండి, ఒక వాక్యం చెప్పండి, ఫోటో తీయండి — ఫ్లాట్ యజమాని ఒప్పుకుంటే బయటకు వెళ్ళడానికి QR పాస్ వస్తుంది.",
    mVisitor:"సందర్శకుడు", mVisitorSub:"ఫ్లాట్‌కు వచ్చిన అతిథి", mDelivery:"డెలివరీ", mDeliverySub:"పార్సెల్, ఆహారం, కొరియర్",
    mCab:"క్యాబ్ / వాహనం", mCabSub:"పికప్ లేదా డ్రాప్", mService:"సర్వీస్ సిబ్బంది", mServiceSub:"రిపేర్, పనిమనిషి, ప్లంబర్",
    mResident:"నివాసి లోపలికి / బయటకు", mResidentSub:"నేను ఇక్కడే ఉంటాను", mExit:"QR / కోడ్‌తో బయటకు", mExitSub:"మీ ఎంట్రీ పాస్ చూపించండి",
    havePass:"గెస్ట్ పాస్ కోడ్ ఉందా?", havePassSub:"ఫ్లాట్ యజమాని పంపిన 6 అంకెల కోడ్ ఇవ్వండి. ఆమోదం కోసం వేచి ఉండక్కర్లేదు.",
    usePass:"పాస్ వాడండి", privacyNote:"🔒 మీ ఫోటో గేట్ భద్రత కోసం తీస్తారు. ID కార్డు ఫోటోలు, వాయిస్ నోట్లు అడ్మిన్ మాత్రమే చూస్తారు, 30 రోజుల తర్వాత తొలగిస్తారు.",
    back:"వెనుకకు", stSpeak:"చెప్పండి", stPhoto:"ఫోటో", stApproval:"ఆమోదం", stPass:"పాస్",
    speakTitle:"ఒక వాక్యంలో చెప్పండి", speakHint:"ఉదాహరణ: “నా పేరు రవి, 402 ఫ్లాట్‌కు వచ్చాను, ఫోన్ 9876543210, పార్సెల్ ఇవ్వడానికి.”",
    sentenceLabel:"మీ వాక్యం (మాట్లాడండి లేదా టైప్ చేయండి)", fillDetails:"నా వివరాలు నింపండి", hearPrompt:"వినండి",
    checkDetails:"మీ వివరాలు సరిచూడండి", fName:"పూర్తి పేరు", fFlat:"ఫ్లాట్ నంబర్", fPhone:"ఫోన్ (10 అంకెలు)",
    fVehicle:"వాహన నంబర్ (ఉంటే)", fReason:"వచ్చిన కారణం", continuePhoto:"ఫోటోకు వెళ్ళండి",
    photoTitle:"ఫోటో సమయం", facePhoto:"మీ ఫోటో", startCamera:"కెమెరా మొదలుపెట్టండి", takePhoto:"ఫోటో తీయండి", retake:"మళ్ళీ తీయండి",
    uploadPhoto:"అప్‌లోడ్ చేయండి", idPhoto:"ID కార్డు ఫోటో",
    idHint:"ID కార్డును కెమెరా ముందు పట్టుకోండి. ఆధార్ అయితే మొదటి 8 అంకెలను వేళ్ళతో కప్పండి.",
    idGuideText:"ID కార్డును ఈ బాక్స్‌లో పట్టుకోండి", captureId:"ID కార్డు ఫోటో తీయండి", uploadId:"ID అప్‌లోడ్",
    voiceNote:"వాయిస్ నోట్ (5 సెకన్లు)", voiceHint:"మీ పేరు, ఎందుకు వచ్చారో చెప్పండి. గేట్ భద్రత కోసం రికార్డ్ అవుతోంది.",
    record:"రికార్డ్", requestEntry:"ఎంట్రీ అడగండి", waitingTitle:"ఫ్లాట్ యజమాని ఆమోదం కోసం వేచి ఉంది…",
    waitingHint:"గేట్ దగ్గర వేచి ఉండండి. ఈ స్క్రీన్ ఆటోమేటిక్‌గా మారుతుంది.", cancelWait:"రద్దు చేసి వెనుకకు",
    exitTitle:"బయటకు — మీ QR పాస్ చూపించండి", scanQr:"కెమెరాతో QR స్కాన్ చేయండి", stop:"ఆపండి", orTypeCode:"లేదా పాస్ కోడ్ టైప్ చేయండి",
    exitHint:"ఎంట్రీ స్క్రీన్‌లో వచ్చిన పాస్ కోడ్, లేదా మీ ఫోన్ చివరి 4 అంకెలు.",
    passCode:"పాస్ కోడ్ / ఫోన్ చివరి 4 అంకెలు", markExit:"నా ఎగ్జిట్ నమోదు చేయండి",
    insideTitle:"ఇప్పుడు లోపల ఉన్నవారు", insideEmpty:"ఇప్పుడు లోపల ఎవరూ లేరు. 🎉",
    residentTitle:"నివాసి", residentHint:"మీ ఫ్లాట్ ఎంచుకుని, అడ్మిన్ ఇచ్చిన PIN ఇవ్వండి.",
    resPin:"నివాసి PIN", login:"లాగిన్", logout:"లాగౌట్", waitingApprovals:"మీ ఆమోదం కోసం వేచి ఉన్నవారు",
    guestPass:"గెస్ట్ పాస్", guestPassHint:"ఎవరైనా వస్తున్నారా? ఒకసారి వాడే కోడ్ చేసి వారికి పంపండి.",
    validFor:"చెల్లుబాటు", createPass:"పాస్ కోడ్ చేయండి", todayVisitors:"ఈరోజు మీ ఫ్లాట్‌కు వచ్చినవారు",
    footerNote:"ఫోటోలు, వాయిస్ నోట్లు & వీడియో క్లిప్‌లు నిలుపుదల కాలం తర్వాత తొలగుతాయి.",
    sensorTitle:"గేట్ సెన్సార్ కెమెరా", stOtp:"OTP",
    otpTitle:"OTP తో మీ ఫోన్ ధృవీకరించండి", otpHint:"6 అంకెల OTP పంపాము:", otpHint2:"ఇది 5 నిమిషాల్లో గడువు ముగుస్తుంది.",
    otpCode:"OTP ఇవ్వండి", otpVerify:"OTP ధృవీకరించండి" }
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
    visits: [], passes: [], blocked: [], clips: [],
    settings: { approval: true, idVisitor: true, idDelivery: false, audio: true, overstay: 8, lang: "en",
      otpRequired: true, approvalTimeout: 120, timeoutAction: "deny", adminCanApprove: false,
      sensor: true, sensitivity: "medium", stopSeconds: 10, maxClip: 120,
      recordMode: "always", clipRetention: 30,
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
  db.clips = db.clips || [];
  db.flats.forEach((f) => { f.prefs = { dnd: false, ...(f.prefs || {}) }; f.prefs.autoDelivery = false; });
  // privacy: strip ID photos / audio older than 30 days
  const cutoff = Date.now() - 30 * DAY;
  db.visits.forEach((v) => { if (v.createdAt < cutoff) { v.idPhoto = ""; v.audio = ""; } });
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
function announcementFor(status, language = "en", denyReason = "") {
  const te = language === "te";
  if (status === "inside" || status === "granted") return {
    headline: te ? "అంగీకరించబడింది. లోపలికి వెళ్ళండి." : "Accepted. Please go inside.",
    spoken: te ? "అంగీకరించబడింది. లోపలికి వెళ్ళండి." : "Accepted. Please go inside.",
    sub: te ? "ఫ్లాట్ యజమాని అనుమతి ఇచ్చారు." : "The flat owner has given permission." };
  if (status === "waiting") return {
    headline: te ? "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను." : "Please wait. Asking flat owner permission.",
    spoken: te ? "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను." : "Please wait. Asking flat owner permission.",
    sub: "" };
  const subs = {
    "owner-timeout": te ? "ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేయండి." : "The flat owner did not respond. Please call the owner.",
    "owner-dnd": te ? "ఫ్లాట్ యజమాని ఇప్పుడు సందర్శకులను అనుమతించడం లేదు." : "The flat owner is not accepting visitors right now.",
    "blocked": te ? "ఈ ఫోన్ నంబర్ బ్లాక్ చేయబడింది." : "This phone number is blocked.",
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


/* ---------- OTP authentication ----------
   DEMO DELIVERY: no SMS provider keys are available in this static build,
   so the OTP is shown in an in-app "Demo SMS inbox" instead of a real SMS.
   Production: send via MSG91/Twilio from a server (see README/.env.example),
   store only a hash of the OTP server-side, and rate-limit by phone/IP. */
/* OTP-LOGIC-START (pure, unit-testable) */
function createOtpState(phone, purpose, now = Date.now()) {
  return {
    phone, purpose,
    code: String(Math.floor(100000 + Math.random() * 900000)),
    createdAt: now, expiresAt: now + 5 * 60 * 1000,
    attemptsLeft: 3, lastSentAt: now, verified: false
  };
}
function verifyOtpState(state, input, now = Date.now()) {
  if (!state) return { ok: false, reason: "no-otp", message: "No OTP was sent. Please request a new OTP." };
  if (state.verified) return { ok: false, reason: "already-used", message: "This OTP was already used. Request a new one." };
  if (now > state.expiresAt) return { ok: false, reason: "expired", message: "OTP expired (5 minutes). Please resend." };
  if (state.attemptsLeft <= 0) return { ok: false, reason: "locked", message: "Too many wrong attempts. Please resend a new OTP." };
  if (String(input || "").trim() === state.code) {
    state.verified = true;
    return { ok: true, reason: "verified", message: "OTP verified." };
  }
  state.attemptsLeft -= 1;
  return { ok: false, reason: "wrong",
    message: state.attemptsLeft > 0
      ? `Wrong OTP. ${state.attemptsLeft} attempt(s) left.`
      : "Wrong OTP. No attempts left — please resend a new OTP." };
}
function otpResendWaitSeconds(state, now = Date.now()) {
  if (!state) return 0;
  return Math.max(0, Math.ceil((state.lastSentAt + 30000 - now) / 1000));
}
/* OTP-LOGIC-END */

let visitorOtp = null, otpResendTimer = null;
function demoSmsHtml(phone, code, purpose) {
  return `📩 <strong>GateBook OTP</strong> for ${esc(purpose)}: <b>${esc(code)}</b><br>` +
    `Sent to +91 ${esc(phone)} · valid 5 minutes. Do not share this OTP with anyone.` +
    `<br><span class="muted">(Demo SMS — no real SMS was sent in this build.)</span>`;
}
function sendVisitorOtp() {
  const phone = $("#fPhone").value;
  visitorOtp = createOtpState(phone, "gate entry");
  $("#otpPhoneShown").textContent = "+91 " + phone;
  $("#demoSmsBox").innerHTML = demoSmsHtml(phone, visitorOtp.code, "gate entry");
  $("#otpInput").value = "";
  $("#otpError").textContent = "";
  $("#otpAttempts").textContent = "3 attempts · expires in 5 minutes";
  const btn = $("#otpResendBtn");
  clearInterval(otpResendTimer);
  const tick = () => {
    const wait = otpResendWaitSeconds(visitorOtp);
    btn.disabled = wait > 0;
    btn.textContent = wait > 0 ? `Resend OTP (${wait}s)` : "Resend OTP";
    if (wait <= 0) clearInterval(otpResendTimer);
  };
  tick(); otpResendTimer = setInterval(tick, 500);
  speak(lang === "te" ? "మీ ఫోన్‌కు OTP పంపాము. దయచేసి ఇవ్వండి." : "An OTP was sent to your phone. Please enter it.");
}
$("#otpResendBtn").addEventListener("click", () => {
  if (otpResendWaitSeconds(visitorOtp) > 0) return;
  sendVisitorOtp();
  toast("New OTP sent (demo SMS inbox updated).");
});
$("#otpBackBtn").addEventListener("click", () => entryStep("Speak"));
$("#otpForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const result = verifyOtpState(visitorOtp, $("#otpInput").value);
  if (!result.ok) {
    $("#otpError").textContent = result.message;
    if (visitorOtp) $("#otpAttempts").textContent = `${Math.max(0, visitorOtp.attemptsLeft)} attempt(s) left`;
    return;
  }
  $("#otpError").textContent = "";
  entry.otpVerified = true;
  entry.otpPhone = visitorOtp.phone;
  toast(lang === "te" ? "OTP ధృవీకరించబడింది ✓" : "Phone verified with OTP ✓");
  entry.detailsDone = true;
  entryStep("Photo");
  preparePhotoStep();
  speak(lang === "te" ? "OTP సరైనది. ID కార్డు ఫోటో ఉంటే తీయండి, తర్వాత ఎంట్రీ అడగండి." : "Phone verified. Add ID photo if asked, then request entry.");
});

/* ---------- entry flow state ---------- */
let entry = null; // {mode, photo, idPhoto, audio, guestPass}
let camStream = null, camTarget = "face", waitTimer = null;

function fillFlatSelects() {
  const opts = db.flats.slice().sort((a, b) => a.flat.localeCompare(b.flat, undefined, { numeric: true }))
    .map((f) => `<option value="${esc(f.flat)}">${esc(f.flat)} — ${esc(f.resident)}</option>`).join("");
  $("#fFlat").innerHTML = opts || `<option value="">No flats yet — ask admin</option>`;
  $("#resFlat").innerHTML = opts;
  $("#resOtpFlat").innerHTML = opts;
  const cur = $("#histFlat").value;
  $("#histFlat").innerHTML = `<option value="">All flats</option>` + db.flats.map((f) => `<option value="${esc(f.flat)}">${esc(f.flat)}</option>`).join("");
  $("#histFlat").value = cur;
}
function idRequiredFor(mode) {
  if (mode === "Resident") return false;
  return (mode === "Visitor" || mode === "Service") ? db.settings.idVisitor : db.settings.idDelivery;
}
function setTimeline(step) {
  const order = ["photo", "speak", "otp", "approval", "pass"]; // capture first, then details
  $$("#timeline li").forEach((li) => {
    const i = order.indexOf(li.dataset.step), cur = order.indexOf(step);
    li.classList.toggle("on", i === cur);
    li.classList.toggle("done", i < cur);
  });
}
function entryStep(name) {
  ["Speak", "Otp", "Photo", "Wait", "Result"].forEach((n) => $("#entryStep" + n).classList.toggle("hidden", n !== name));
  setTimeline({ Speak: "speak", Otp: "otp", Photo: "photo", Wait: "approval", Result: "pass" }[name]);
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
    idPhoto: entry.idPhoto || "", audio: entry.audio || "",
    status, denyReason: status === "abandoned" ? (entry.abandonReason || "person-left") : "",
    guestPass: !!entry.guestPass, otpVerified: !!entry.otpVerified, handsFree: false,
    transcript: [], clipIds: entry.clipId ? [entry.clipId] : [],
    approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: null, exitAt: null
  };
  db.visits = [draft, ...db.visits.filter((v) => v.id !== draft.id)];
  saveDB();
}
function startEntry(mode, guestPass = null) {
  entry = { mode, photo: "", idPhoto: "", audio: "", guestPass, otpVerified: false, clipId: null,
    detailsDone: false, photoFallback: false, photoCapturedAt: null,
    draftVisitId: uid(), draftCode: genPassCode(), draftCreatedAt: Date.now() };
  $("#entryModeTitle").textContent = t("m" + mode) || mode;
  $("#sentenceInput").value = ""; $("#micStatus").textContent = "";
  ["fName", "fPhone", "fVehicle", "fReason"].forEach((id) => $("#" + id).value = "");
  $("#detailsError").textContent = ""; $("#photoError").textContent = "";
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
  if (parsed.flat) {
    const match = db.flats.find((f) => f.flat.toUpperCase() === parsed.flat);
    if (match) $("#fFlat").value = match.flat;
    else $("#detailsError").textContent = `Flat ${parsed.flat} is not in the list — please choose the correct flat below.`;
  }
  toast(lang === "te" ? "వివరాలు నింపాను — సరిచూడండి." : "Details filled — please check them.");
});
$("#speakPromptBtn").addEventListener("click", () =>
  speak(lang === "te" ? "మీ పేరు, ఫ్లాట్ నంబర్, ఫోన్ నంబర్, ఎందుకు వచ్చారో చెప్పండి."
                      : "Say your name, flat number, phone number, and why you came."));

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

$("#detailsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const phone = $("#fPhone").value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(phone)) { $("#detailsError").textContent = "Enter a valid 10-digit phone number."; return; }
  if (!$("#fFlat").value) { $("#detailsError").textContent = "Choose a flat number."; return; }
  $("#fPhone").value = phone;
  if (db.settings.otpRequired && entry.mode !== "Resident") {
    entryStep("Otp");
    sendVisitorOtp();
    setTimeout(() => $("#otpInput").focus(), 150);
  } else {
    entry.otpVerified = false; // OTP step skipped (off in settings, or resident mode)
    entry.detailsDone = true;
    entryStep("Photo");
    preparePhotoStep();
  }
});
$("#backToSpeak").addEventListener("click", () => entryStep(db.settings.otpRequired && entry && entry.mode !== "Resident" ? "Otp" : "Speak"));

/* ---------- camera ---------- */
function updateCaptureFirstUI() {
  const ready = canAskDetails({ captured: !!entry?.photo, fallbackResolved: !!entry?.photoFallback, attempts: entry?.captureAttempts || 0, personPresent: true });
  $("#photoContinueBtn").classList.toggle("hidden", !(!entry.detailsDone && ready));
  $("#submitEntryBtn").classList.toggle("hidden", !entry.detailsDone);
  $("#backToSpeak").classList.toggle("hidden", !entry.detailsDone);
  $("#idCardBox").classList.toggle("hidden", !entry.detailsDone || !idRequiredFor(entry.mode));
  $("#audioBox").classList.toggle("hidden", !entry.detailsDone || !db.settings.audio);
  if (entry.photo) $("#captureFirstStatus").textContent =
    (lang === "te" ? "✅ ఫోటో తీశాను. ఇప్పుడు మీ వివరాలు అడుగుతాను." : "✅ Photo captured. Now I will ask your details.");
}
function frameVariance(videoEl) {
  try {
    const c = document.createElement("canvas"); c.width = 48; c.height = 36;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(videoEl, 0, 0, 48, 36);
    const d = ctx.getImageData(0, 0, 48, 36).data;
    let sum = 0; const vals = [];
    for (let i = 0; i < d.length; i += 4) { const g = (d[i] + d[i+1] + d[i+2]) / 3; vals.push(g); sum += g; }
    const mean = sum / vals.length;
    return Math.sqrt(vals.reduce((a, g) => a + (g - mean) ** 2, 0) / vals.length);
  } catch { return 0; }
}
async function manualAutoCapture() {
  if (!entry || entry.photo || entry.detailsDone) { updateCaptureFirstUI(); return; }
  entry.captureAttempts = 0;
  // Sensor may already have captured the person on arrival.
  if (typeof sensor !== "undefined" && sensor.lastPhoto && Date.now() - (sensor.startedAt || 0) < 120000) {
    entry.photo = sensor.lastPhoto; entry.photoCapturedAt = Date.now();
    entry.clipId = sensor.clipId || entry.clipId;
    $("#facePreview").src = entry.photo; $("#facePreview").classList.remove("hidden");
    $("#camVideo").classList.add("hidden"); $("#retakeBtn").classList.remove("hidden");
    saveManualDraft(); updateCaptureFirstUI();
    speak(lang === "te" ? "ఫోటో తీశాను. ఇప్పుడు మీ వివరాలు చెప్పండి." : "Photo captured. Now please tell me your details.");
    return;
  }
  const ok = await startCamera($("#camVideo"), $("#camStatus"));
  $("#captureBtn").disabled = !ok; $("#captureIdBtn").disabled = !ok;
  if (!ok) { $("#photoFallbackBtn").classList.remove("hidden"); return; }
  while (entry && !entry.photo && !entry.detailsDone && entry.captureAttempts < 3) {
    entry.captureAttempts++;
    // wait for a stable, non-blank frame (best frame up to ~2s)
    let best = 0;
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (!entry || entry.photo) return;
      best = Math.max(best, frameVariance($("#camVideo")));
      if (best > 18) break;
    }
    if (best > 12 && $("#camVideo").videoWidth) {
      entry.photo = captureFrame($("#camVideo"));
      entry.photoCapturedAt = Date.now();
      $("#facePreview").src = entry.photo; $("#facePreview").classList.remove("hidden");
      $("#camVideo").classList.add("hidden"); $("#retakeBtn").classList.remove("hidden");
      saveManualDraft(); updateCaptureFirstUI();
      speak(lang === "te" ? "ఫోటో తీశాను. ఇప్పుడు మీ వివరాలు చెప్పండి." : "Photo captured. Now please tell me your details.");
      return;
    }
    $("#captureFirstStatus").textContent = lang === "te" ? "దయచేసి కెమెరా వైపు చూడండి…" : "Please look at the camera…";
    speak(lang === "te" ? "దయచేసి కెమెరా వైపు చూడండి." : "Please look at the camera.");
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
  if (!entry.audio) $("#audioPreview").classList.add("hidden");
  $("#audioStatus").textContent = "";
  camTarget = "face";
  updateCaptureFirstUI();
}
async function startCamera(videoEl, statusEl) {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) { statusEl.textContent = "Camera not available here — use Upload instead. (Camera needs HTTPS or localhost.)"; return false; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 } }, audio: false });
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
function captureFrame(videoEl, maxW = 480) {
  const scale = Math.min(1, maxW / (videoEl.videoWidth || maxW));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((videoEl.videoWidth || maxW) * scale);
  canvas.height = Math.round((videoEl.videoHeight || maxW * 0.75) * scale);
  canvas.getContext("2d").drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}
function fileToDataUrl(file, maxW = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
$("#photoContinueBtn").addEventListener("click", () => {
  if (!canAskDetails({ captured: !!entry.photo, fallbackResolved: !!entry.photoFallback, attempts: entry.captureAttempts || 0, personPresent: true })) return;
  stopCamera();
  entryStep("Speak");
  speak(lang === "te" ? "ఇప్పుడు మీ పేరు, ఫ్లాట్ నంబర్, ఫోన్ నంబర్, ఎందుకు వచ్చారో చెప్పండి."
                      : "Now please say your name, flat number, phone number and why you came.");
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
    entry.idPhoto = captureFrame($("#camVideo"), 640);
    $("#idPreview").src = entry.idPhoto;
    $("#idPreview").classList.remove("hidden");
    $("#idGuide").classList.add("hidden");
    $("#camStatus").textContent = "";
    if (entry.photo) { $("#facePreview").classList.remove("hidden"); $("#camVideo").classList.add("hidden"); }
    camTarget = "face";
    toast(lang === "te" ? "ID కార్డు ఫోటో తీశాను." : "ID card captured.");
  } else camTarget = "id";
});
$("#idUpload").addEventListener("change", async (e) => {
  if (!e.target.files[0]) return;
  entry.idPhoto = await fileToDataUrl(e.target.files[0], 640);
  $("#idPreview").src = entry.idPhoto;
  $("#idPreview").classList.remove("hidden");
});

/* ---------- voice note ---------- */
$("#recordBtn").addEventListener("click", async () => {
  const bars = $$("#levelBars i");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    $("#levelBars").classList.add("live");
    $("#recordBtn").disabled = true;
    $("#audioStatus").textContent = lang === "te" ? "రికార్డ్ అవుతోంది… మాట్లాడండి (5 సెకన్లు)" : "Recording… speak now (5 seconds)";
    const iv = setInterval(() => {
      analyser.getByteFrequencyData(data);
      bars.forEach((b, i) => {
        const v = data[Math.floor(i * data.length / bars.length)] / 255;
        b.style.height = Math.max(10, v * 100) + "%";
      });
    }, 80);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      clearInterval(iv); ctx.close();
      stream.getTracks().forEach((tr) => tr.stop());
      $("#levelBars").classList.remove("live");
      bars.forEach((b) => b.style.height = "12%");
      $("#recordBtn").disabled = false;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      const reader = new FileReader();
      reader.onload = () => {
        entry.audio = reader.result;
        $("#audioPreview").src = entry.audio;
        $("#audioPreview").classList.remove("hidden");
        $("#audioStatus").textContent = lang === "te" ? "వాయిస్ నోట్ సేవ్ అయింది." : "Voice note saved.";
      };
      reader.readAsDataURL(blob);
    };
    rec.start();
    setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 5000);
  } catch {
    $("#audioStatus").textContent = "Microphone not available — entry will be saved without a voice note.";
  }
});

/* ---------- submit entry ---------- */
$("#submitEntryBtn").addEventListener("click", () => {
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
  // entering their own flat (PIN/OTP) can enter without waiting.
  const decision = approvalDecision({
    category: entry.category || categoryForMode(entry.mode), mode: entry.mode,
    guestPass: !!entry.guestPass, blocked, dnd: !!prefs.dnd });
  const needsApproval = decision.needsApproval;
  const visit = {
    id: entry.draftVisitId || uid(), code: genPassCode(), mode: entry.mode,
    name: $("#fName").value.trim(), flat: $("#fFlat").value, phone,
    vehicle: $("#fVehicle").value.trim().toUpperCase(), reason: $("#fReason").value.trim(),
    photo: entry.photo, idPhoto: entry.idPhoto, audio: entry.audio,
    status: decision.status,
    denyReason: decision.denyReason,
    approver: decision.approver, approvedAt: decision.status === "inside" ? Date.now() : null,
    approvalType: decision.preApproved ? "owner-pre-approved-guest-pass" : decision.approver === "flat-owner-self" ? "flat-owner-self" : "",
    photoCapturedAt: entry.photoCapturedAt || null,
    guestPass: !!entry.guestPass,
    otpVerified: !!entry.otpVerified,
    handsFree: !!entry.handsFree,
    category: entry.category || categoryForMode(entry.mode),
    direction: entry.direction || "in",
    transcript: entry.transcript || [],
    clipIds: entry.clipId ? [entry.clipId] : [],
    approvalDeadline: needsApproval ? Date.now() + db.settings.approvalTimeout * 1000 : null,
    createdAt: Date.now(), entryAt: decision.status === "inside" ? Date.now() : null, exitAt: null
  };
  if (typeof sensor !== "undefined" && sensor.recording) sensor.pendingVisitId = visit.id;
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
      ${visit.otpVerified ? '<span class="badge inside">📱 OTP verified</span>' : ""}</h4>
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
        v.status = "denied"; v.denyReason = "owner-timeout"; v.approver = "";
        saveDB(); updateInsideCount(); showResult(v);
      }
    };
    waitTick();
    waitTimer = setInterval(waitTick, 700);
  } else showResult(visit);
});

function showResult(visit) {
  entryStep("Result");
  const box = $("#entryStepResult");
  const ann = announcementFor(visit.status, lang, visit.denyReason);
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
    ${visit.photo ? `<img class="pass-photo" src="${visit.photo}" alt="Visitor photo">` : ""}
    <p><strong>${esc(visit.name)}</strong> · Flat ${esc(visit.flat)} · ${esc(visit.mode)}</p>
    <p class="muted">${visit.guestPass
      ? (lang === "te" ? "ఫ్లాట్ యజమాని గెస్ట్ పాస్‌తో ముందే అనుమతి ఇచ్చారు." : "Owner pre-approved via guest pass.")
      : ann.sub}</p>
    <p class="muted">${lang === "te" ? "బయటకు వెళ్ళేటప్పుడు ఈ QR పాస్ చూపించండి" : "Show this QR pass when you leave"}</p>
    <div class="qr-box" id="qrBox"></div>
    <div class="pass-code">${esc(visit.code)}</div>
    <p class="muted">${fmtTime(visit.entryAt || visit.createdAt)}</p>
    <button class="btn btn-amber big" data-nav="gate">${lang === "te" ? "పూర్తయింది" : "Done"}</button></div>`;
  const payload = JSON.stringify({ app: "gatebook", code: visit.code, name: visit.name, flat: visit.flat, at: visit.entryAt });
  if (window.QRCode) new QRCode($("#qrBox"), { text: payload, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
  else $("#qrBox").innerHTML = `<div style="padding:1.4rem;font-weight:800">${esc(visit.code)}</div>`;
  if (!globalThis.__gatebookHandsFreeActive) speak(ann.spoken);
  updateInsideCount();
}


/* ---------- sensor-triggered video recording ----------
   Virtual PIR: the gate camera watches the scene with motion detection
   (canvas frame differencing) plus the FaceDetector API when available.
   State machine: idle -> detected -> recording -> cooldown -> idle.
   IDLE = NOT recording (empty scene is never recorded). Recording starts
   only after a person/motion is sustained ~1s, and stops automatically
   after no person/motion for the admin-set seconds, or at max clip length.
   Real PIR hardware can drive the same machine via window.GateBookSensor
   (see README "Real PIR sensor option"). */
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
  // ctx: {person, sustainedMs, absentMs, recordingMs, cooldownMs,
  //       stopMs, maxMs, manual, recordAllowed}
  if (state === "idle") {
    if (ctx.manual) return "recording";
    return ctx.person ? "detected" : "idle";
  }
  if (state === "detected") {
    if (!ctx.person && !ctx.manual) return "idle";
    if (ctx.manual) return "recording";
    if (ctx.sustainedMs >= 1000) return ctx.recordAllowed ? "recording" : "detected";
    return "detected";
  }
  if (state === "recording") {
    if (ctx.recordingMs >= ctx.maxMs) return "cooldown";
    if (!ctx.manual && !ctx.person && ctx.absentMs >= ctx.stopMs) return "cooldown";
    return "recording";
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

/* IndexedDB clip store (video blobs are too big for localStorage) */
const CLIP_DB = "gatebook_clips_v1";
function clipStore(mode = "readonly") {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CLIP_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("clips", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result.transaction("clips", mode).objectStore("clips"));
    req.onerror = () => reject(req.error);
  });
}
async function idbPutClip(record) {
  const store = await clipStore("readwrite");
  return new Promise((resolve, reject) => {
    const r = store.put(record); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
  });
}
async function idbGetClip(id) {
  const store = await clipStore("readonly");
  return new Promise((resolve, reject) => {
    const r = store.get(id); r.onsuccess = () => resolve(r.result || null); r.onerror = () => reject(r.error);
  });
}
async function idbDeleteClip(id) {
  const store = await clipStore("readwrite");
  return new Promise((resolve, reject) => {
    const r = store.delete(id); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
  });
}
async function idbClearClips() {
  const store = await clipStore("readwrite");
  return new Promise((resolve, reject) => {
    const r = store.clear(); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
  });
}
async function cleanupOldClips() {
  const cutoff = Date.now() - (db.settings.clipRetention || 30) * DAY;
  const old = (db.clips || []).filter((c) => c.startedAt < cutoff);
  for (const c of old) { try { await idbDeleteClip(c.id); } catch {} }
  if (old.length) { db.clips = db.clips.filter((c) => c.startedAt >= cutoff); saveDB(); }
  return old.length;
}

const sensor = {
  state: "idle", stream: null, recorder: null, chunks: [], recording: false,
  manual: false, trigger: "", clipId: null, startedAt: 0, cooldownAt: 0,
  personSince: 0, absentSince: 0, lastMotionRatio: 0, lastFaceAt: 0,
  prevFrame: null, timer: null, faceTimer: null, faceDetector: null,
  pendingVisitId: null, lastPhoto: "", externalPersonUntil: 0
};
function sensorRecordAllowed() {
  if (!db.settings.sensor) return false;
  if (db.settings.recordMode === "entry") return currentView === "entry" || !!globalThis.__gatebookHandsFreeActive;
  return true; // always-watch at gate
}
function fmtElapsed(ms) {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
function updateSensorUI() {
  const badge = $("#sensorStateBadge");
  if (!badge) return;
  const labels = {
    off: ["Sensor off", "exited"],
    idle: ["👁 Watching — no person, NOT recording", "inside"],
    detected: ["🧍 Person detected…", "wait"],
    recording: ["● RECORDING — person present", "denied"],
    cooldown: ["Saving clip…", "wait"]
  };
  const key = sensor.stream ? sensor.state : "off";
  badge.textContent = labels[key][0];
  badge.className = "badge " + labels[key][1];
  const idleMsg = $("#sensorIdleMsg");
  idleMsg.textContent = !sensor.stream
    ? "Sensor is off — tap Start sensor"
    : sensor.state === "recording"
      ? "Recording for gate security"
      : sensor.state === "detected"
        ? "Person detected — starting recording…"
        : "Sensor watching — no person, not recording";
  idleMsg.classList.toggle("hidden", sensor.state === "recording");
  $("#sensorRec").classList.toggle("hidden", !sensor.recording);
  $("#globalRec").classList.toggle("hidden", !sensor.recording);
  if (sensor.recording) {
    const elapsed = fmtElapsed(Date.now() - sensor.startedAt);
    $("#sensorRecTime").textContent = elapsed;
    $("#globalRecTime").textContent = elapsed;
  }
  $("#motionFill").style.width = Math.min(100, Math.round(sensor.lastMotionRatio * 600)) + "%";
  $("#sensorMeta").textContent = sensor.stream
    ? `State: ${sensor.state} · motion ${(sensor.lastMotionRatio * 100).toFixed(1)}% · sensitivity ${db.settings.sensitivity} · stops after ${db.settings.stopSeconds}s with no person · max clip ${db.settings.maxClip}s`
    : "";
  $("#sensorStartBtn").classList.toggle("hidden", !!sensor.stream);
  $("#sensorStopBtn").classList.toggle("hidden", !sensor.stream);
  const manualBtn = $("#sensorManualBtn");
  manualBtn.disabled = !sensor.stream;
  manualBtn.textContent = sensor.recording && sensor.manual ? "■ Stop recording" : "● Record manually";
}
async function startSensor() {
  if (sensor.stream) return true;
  if (!navigator.mediaDevices?.getUserMedia) {
    $("#sensorStatus").textContent = "Camera not available here — sensor recording needs HTTPS/localhost and camera permission. Entry still works without video.";
    return false;
  }
  try {
    sensor.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true
    }).catch(() => navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }));
  } catch {
    $("#sensorStatus").textContent = "Camera permission denied — sensor cannot watch. Entry still works without video.";
    return false;
  }
  const video = $("#sensorVideo");
  video.srcObject = sensor.stream;
  await video.play().catch(() => {});
  sensor.state = "idle"; sensor.prevFrame = null;
  if ("FaceDetector" in window) {
    try { sensor.faceDetector = new FaceDetector({ fastMode: true, maxDetectedFaces: 3 }); } catch { sensor.faceDetector = null; }
  }
  $("#sensorStatus").textContent = "Sensor watching. Video will record ONLY when a person is detected — an empty gate is not recorded.";
  clearInterval(sensor.timer);
  sensor.timer = setInterval(sensorTick, 250);
  clearInterval(sensor.faceTimer);
  sensor.faceTimer = setInterval(sensorFaceTick, 1000);
  updateSensorUI();
  return true;
}
function stopSensor() {
  if (sensor.recording) stopRecording("sensor-off");
  clearInterval(sensor.timer); clearInterval(sensor.faceTimer);
  if (sensor.stream) sensor.stream.getTracks().forEach((tr) => tr.stop());
  sensor.stream = null; sensor.state = "idle"; sensor.manual = false;
  $("#sensorVideo").srcObject = null;
  $("#sensorStatus").textContent = "Sensor off. Tap Start sensor to watch the gate (records only when a person comes).";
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
  let ratio = 0;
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
    ratio = frameDiffRatio(sensor.prevFrame, gray, sens.pixel);
    sensor.prevFrame = gray;
    sensor.lastMotionRatio = ratio;
    var motionPerson = ratio >= sens.ratio;
  }
  const facePerson = now - sensor.lastFaceAt < 2500;
  const externalPerson = now < sensor.externalPersonUntil;
  const person = !!(motionPerson || facePerson || externalPerson);
  if (person) {
    if (!sensor.personSince) sensor.personSince = now;
    sensor.absentSince = 0;
  } else {
    sensor.personSince = 0;
    if (!sensor.absentSince) sensor.absentSince = now;
  }
  const ctxState = {
    person,
    sustainedMs: sensor.personSince ? now - sensor.personSince : 0,
    absentMs: sensor.absentSince ? now - sensor.absentSince : 0,
    recordingMs: sensor.recording ? now - sensor.startedAt : 0,
    cooldownMs: sensor.state === "cooldown" ? now - sensor.cooldownAt : 0,
    stopMs: (db.settings.stopSeconds || 10) * 1000,
    maxMs: (db.settings.maxClip || 120) * 1000,
    manual: sensor.manual,
    recordAllowed: sensorRecordAllowed()
  };
  const next = sensorNextState(sensor.state, ctxState);
  if (next !== sensor.state) {
    if (next === "recording" && !sensor.recording) {
      startRecording(sensor.manual ? "manual" : facePerson ? "face" : externalPerson ? "pir" : "motion");
    }
    if (next === "cooldown" && sensor.recording) {
      stopRecording(ctxState.recordingMs >= ctxState.maxMs ? "max-length" : "person-left");
      sensor.cooldownAt = now;
    }
    sensor.state = next;
    if (next === "idle") sensor.manual = false;
  }
  if (typeof hfSensorTick === "function") hfSensorTick(person, now);
  updateSensorUI();
}
function startRecording(trigger) {
  if (sensor.recording || !sensor.stream) return;
  if (typeof MediaRecorder === "undefined") {
    $("#sensorStatus").textContent = "Video recording (MediaRecorder) is not supported in this browser — entry still works without video.";
    return;
  }
  sensor.chunks = [];
  sensor.trigger = trigger;
  sensor.clipId = uid();
  sensor.startedAt = Date.now();
  sensor.pendingVisitId = null;
  try {
    sensor.recorder = new MediaRecorder(sensor.stream, { videoBitsPerSecond: 800000 });
  } catch {
    try { sensor.recorder = new MediaRecorder(sensor.stream); }
    catch { $("#sensorStatus").textContent = "Could not start video recording on this device."; return; }
  }
  sensor.recorder.ondataavailable = (e) => { if (e.data.size) sensor.chunks.push(e.data); };
  sensor.recorder.onstop = saveClip;
  sensor.recorder.start(1000);
  sensor.recording = true;
  // auto-capture face photo from the sensor frame for the entry flow
  try {
    sensor.lastPhoto = captureFrame($("#sensorVideo"));
    if (entry && currentView === "entry" && !entry.photo) entry.photo = sensor.lastPhoto;
    if (entry && currentView === "entry") entry.clipId = sensor.clipId;
  } catch {}
  $("#sensorStatus").textContent = `Person detected (${trigger}) — recording for gate security. It will stop automatically when the person leaves.`;
  if (!globalThis.__gatebookHandsFreeActive)
    speak(lang === "te" ? "భద్రత కోసం వీడియో రికార్డ్ అవుతోంది." : "Video recording for gate security.");
  updateSensorUI();
}
function stopRecording(reason) {
  if (!sensor.recording) return;
  sensor.stopReason = reason;
  sensor.recording = false;
  sensor.manual = false;
  try { if (sensor.recorder && sensor.recorder.state !== "inactive") sensor.recorder.stop(); }
  catch { saveClip(); }
  updateSensorUI();
}
async function saveClip() {
  const blob = new Blob(sensor.chunks, { type: sensor.recorder?.mimeType || "video/webm" });
  const meta = {
    id: sensor.clipId, startedAt: sensor.startedAt, endedAt: Date.now(),
    durationMs: Date.now() - sensor.startedAt, trigger: sensor.trigger,
    stopReason: sensor.stopReason || "", visitId: sensor.pendingVisitId || null,
    flat: "", name: "", size: blob.size, type: blob.type
  };
  sensor.chunks = [];
  if (!blob.size) { updateSensorUI(); return; }
  reloadDB();
  if (meta.visitId) {
    const v = db.visits.find((x) => x.id === meta.visitId);
    if (v) {
      meta.flat = v.flat; meta.name = v.name;
      v.clipIds = [...new Set([...(v.clipIds || []), meta.id])];
    }
  } else if (entry && entry.clipId === meta.id && currentView === "entry") {
    meta.flat = $("#fFlat").value || ""; meta.name = $("#fName").value.trim();
  }
  try {
    await idbPutClip({ ...meta, blob });
    db.clips = [meta, ...(db.clips || []).filter((c) => c.id !== meta.id)];
    saveDB();
    $("#sensorStatus").textContent =
      `Clip saved (${fmtElapsed(meta.durationMs)}, ${meta.trigger}). Sensor watching — no person, not recording.`;
    if (adminLoggedIn) renderClips();
  } catch {
    $("#sensorStatus").textContent = "Could not save the video clip (browser storage full or blocked). Entry data is unaffected.";
  }
  sensor.pendingVisitId = null;
  updateSensorUI();
}
$("#sensorStartBtn").addEventListener("click", startSensor);
$("#sensorStopBtn").addEventListener("click", stopSensor);
$("#sensorManualBtn").addEventListener("click", async () => {
  if (!sensor.stream) { if (!(await startSensor())) return; }
  if (sensor.recording && sensor.manual) {
    sensor.state = "cooldown"; sensor.cooldownAt = Date.now();
    stopRecording("manual-stop");
  } else if (!sensor.recording) {
    sensor.manual = true;
    sensor.state = "recording";
    startRecording("manual");
  }
  updateSensorUI();
});
/* Real PIR hardware bridge: an external sensor (e.g. ESP32 + HC-SR501 PIR
   over Web Bluetooth/Serial, or a small local bridge page) can call
   GateBookSensor.personDetected() / setPersonPresent(true|false).
   The same state machine then starts/stops recording. See README. */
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

/* admin video clips */
async function renderClips() {
  const list = $("#clipList");
  if (!list) return;
  reloadDB();
  await cleanupOldClips().catch(() => {});
  const clips = (db.clips || []).slice().sort((a, b) => b.startedAt - a.startedAt);
  const totalBytes = clips.reduce((sum, c) => sum + (c.size || 0), 0);
  let usage = `${clips.length} clip(s) · ${(totalBytes / 1048576).toFixed(2)} MB of video in IndexedDB · auto-delete after ${db.settings.clipRetention} days.`;
  try {
    const est = await navigator.storage.estimate();
    if (est.quota) usage += ` Browser storage: ${((est.usage || 0) / 1048576).toFixed(1)} / ${(est.quota / 1048576).toFixed(0)} MB used.`;
  } catch {}
  $("#clipsUsage").textContent = usage;
  list.innerHTML = clips.length ? clips.map((c) => `<div class="visit-row clip-row">
    <div class="meta"><h4>🎥 ${fmtTime(c.startedAt)} · ${fmtElapsed(c.durationMs || 0)}
      <span class="badge ${c.trigger === "manual" ? "wait" : "inside"}">${esc(c.trigger)}</span></h4>
    <p>${c.name ? esc(c.name) + " · " : ""}${c.flat ? "Flat " + esc(c.flat) + " · " : ""}${((c.size || 0) / 1048576).toFixed(2)} MB · stopped: ${esc(c.stopReason || "—")}${c.visitId ? " · linked to visit" : ""}</p></div>
    <div class="row gap wrap-row">
      <button class="btn btn-teal" data-clip-play="${c.id}">▶ Play</button>
      <button class="btn btn-ghost" data-clip-download="${c.id}">⬇ Download</button>
      <button class="btn btn-danger" data-clip-delete="${c.id}">Delete</button>
    </div></div>`).join("")
    : `<p class="muted">No video clips yet. Start the gate sensor — a clip is saved only when a person is detected and then leaves.</p>`;
}
$("#clipsRefreshBtn").addEventListener("click", renderClips);
document.addEventListener("click", async (e) => {
  const play = e.target.closest("[data-clip-play]");
  const dl = e.target.closest("[data-clip-download]");
  const del = e.target.closest("[data-clip-delete]");
  if (play || dl) {
    const id = (play || dl).dataset[play ? "clipPlay" : "clipDownload"];
    const record = await idbGetClip(id).catch(() => null);
    if (!record?.blob) { toast("Clip file not found in browser storage (it may have been cleared)."); return; }
    const url = URL.createObjectURL(record.blob);
    if (dl) {
      const a = document.createElement("a");
      a.href = url; a.download = `gatebook-clip-${new Date(record.startedAt).toISOString().replace(/[:.]/g, "-")}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      $("#visitModalBody").innerHTML = `<h3>🎥 Gate clip — ${fmtTime(record.startedAt)}</h3>
        <video controls autoplay playsinline src="${url}" style="width:100%;border-radius:14px;background:#10201e"></video>
        <p class="muted">Trigger: ${esc(record.trigger)} · Duration ${fmtElapsed(record.durationMs || 0)}${record.name ? " · " + esc(record.name) : ""}${record.flat ? " · Flat " + esc(record.flat) : ""}</p>`;
      $("#visitModal").classList.remove("hidden");
    }
  }
  if (del) {
    if (!confirm("Delete this video clip permanently?")) return;
    await idbDeleteClip(del.dataset.clipDelete).catch(() => {});
    reloadDB();
    db.clips = (db.clips || []).filter((c) => c.id !== del.dataset.clipDelete);
    saveDB(); renderClips();
    toast("Clip deleted.");
  }
});


/* ---------- exit ---------- */
let scanStream = null, scanTimer = null;
function doExit(raw) {
  reloadDB();
  let code = String(raw || "").trim().toUpperCase();
  try { const parsed = JSON.parse(raw); if (parsed.code) code = String(parsed.code).toUpperCase(); } catch {}
  let visit = db.visits.find((v) => v.status === "inside" && v.code.toUpperCase() === code);
  if (!visit && /^\d{4}$/.test(code)) {
    const matches = db.visits.filter((v) => v.status === "inside" && v.phone.endsWith(code));
    if (matches.length > 1) {
      $("#exitResult").innerHTML = `<p class="error">More than one person inside has that phone ending — please use the full pass code.</p>`;
      return;
    }
    visit = matches[0];
  }
  if (!visit) {
    $("#exitResult").innerHTML = `<p class="error">${lang === "te" ? "ఈ పాస్‌తో లోపల ఎవరూ లేరు. కోడ్ సరిచూడండి." : "Nobody inside matches that pass. Please check the code."}</p>`;
    return;
  }
  visit.status = "exited"; visit.exitAt = Date.now();
  saveDB(); updateInsideCount(); stopScan();
  $("#exitResult").innerHTML = `<div class="card result-card granted" style="margin:1rem 0">
    <div class="result-emoji">👋</div>
    <h3>${lang === "te" ? "ధన్యవాదాలు" : "Thank you"}, ${esc(visit.name)}!</h3>
    <p>Flat ${esc(visit.flat)}</p>
    <p>${lang === "te" ? "లోపలికి" : "Entered"}: ${fmtTime(visit.entryAt)} · ${lang === "te" ? "బయటకు" : "Exited"}: ${fmtTime(visit.exitAt)}</p>
    <p>${lang === "te" ? "లోపల ఉన్న సమయం" : "Time inside"}: <strong>${fmtHMS(insideDurationMs(visit))}</strong> (${humanDuration(insideDurationMs(visit), lang)})</p>
    <button class="btn btn-teal" data-nav="gate">${t("back")}</button></div>`;
  speak(lang === "te"
    ? `ధన్యవాదాలు. మీరు లోపల ${humanDuration(insideDurationMs(visit), "te")} ఉన్నారు.`
    : `Thank you. You were inside for ${humanDuration(insideDurationMs(visit), "en")}.`);
}
$("#exitForm").addEventListener("submit", (e) => { e.preventDefault(); doExit($("#exitCode").value); $("#exitCode").value = ""; });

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
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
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
          if (codes.length) { doExit(codes[0].rawValue); return; }
        } else if (window.jsQR) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(video, 0, 0);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const found = jsQR(img.data, img.width, img.height);
          if (found) doExit(found.data);
        } else {
          status.textContent = "QR scanning is not available in this browser — type your pass code instead.";
          stopScan();
        }
      } catch {}
    }, 450);
  } catch { status.textContent = "Camera permission denied — type your pass code instead."; }
});

/* ---------- inside now ---------- */
function statusBadge(v) {
  const over = v.status === "inside" && Date.now() - v.entryAt > db.settings.overstay * 3600000;
  if (over) return `<span class="badge over">⚠ Overstay <span data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</span></span>`;
  const map = { waiting:["wait","Waiting"], inside:["inside","Inside"], exited:["exited","Exited"], denied:["denied","Denied"],
    abandoned:["exited","Abandoned"], incomplete:["wait","Incomplete"] };
  const [cls, label] = map[v.status] || ["", v.status];
  return `<span class="badge ${cls}">${label}</span>`;
}
function personCard(v, actions = "") {
  return `<div class="person">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
    <p class="muted" style="margin:.15rem 0">Flat ${esc(v.flat)} · ${esc(visitCategory(v))} · ${visitDirection(v) === "out" ? "⬅ Going out" : "➡ Coming in"} · ${esc(v.reason)}</p>
    <p class="muted" style="margin:.15rem 0">📞 ${esc(v.phone)}${v.vehicle ? " · 🚗 " + esc(v.vehicle) : ""}</p>
    <p class="muted" style="margin:.15rem 0">In: ${fmtTime(v.entryAt || v.createdAt)}${v.status === "inside" && v.entryAt ? ` · ⏱ Inside for <strong data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</strong>` : ""}${v.exitAt ? " · Out: " + fmtTime(v.exitAt) + (v.entryAt ? " · Total " + fmtHMS(insideDurationMs(v)) : "") : ""}</p>
    ${v.guestPass ? `<p class="muted" style="margin:.15rem 0">🎟️ Owner pre-approved via guest pass</p>` : ""}${v.approver ? `<p class="muted" style="margin:.15rem 0">Approved by: ${esc(v.approver)}</p>` : ""}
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
    v.status = "exited"; v.exitAt = exitAt; saveDB();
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

let residentOtp = null;
$("#resOtpSendBtn").addEventListener("click", () => {
  reloadDB();
  const flat = db.flats.find((f) => f.flat === $("#resOtpFlat").value);
  const phone = $("#resOtpPhone").value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (!flat) { $("#resOtpError").textContent = "Choose your flat."; return; }
  if (!flat.phone) { $("#resOtpError").textContent = "No phone registered for this flat — ask admin to add it, or login with PIN."; return; }
  if (phone !== String(flat.phone).replace(/\D/g, "").slice(-10)) {
    $("#resOtpError").textContent = "That phone does not match the registered phone for this flat."; return;
  }
  $("#resOtpError").textContent = "";
  residentOtp = createOtpState(phone, "resident login");
  residentOtp.flat = flat.flat;
  const box = $("#resDemoSms");
  box.classList.remove("hidden");
  box.innerHTML = demoSmsHtml(phone, residentOtp.code, "resident login");
  toast("OTP sent (demo SMS inbox shown below).");
});
$("#residentOtpForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const result = verifyOtpState(residentOtp, $("#resOtpInput").value);
  if (!result.ok) { $("#resOtpError").textContent = result.message; return; }
  $("#resOtpError").textContent = ""; $("#resOtpInput").value = "";
  residentFlat = residentOtp.flat;
  residentOtp = null;
  renderResident();
  toast(`Welcome, Flat ${residentFlat} — logged in with OTP ✓`);
});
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
    <div class="meta"><h4>${esc(v.name)} <span class="badge wait">${esc(v.mode)}</span>
    ${v.otpVerified ? '<span class="badge inside">📱 OTP verified</span>' : '<span class="badge denied">OTP not verified</span>'}</h4>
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
    v.approvalType = approver === "admin" ? "admin-approved" : "flat-owner-approved";
    toast(`${v.name} approved by ${approver} — gate screen will announce: Accepted. Please go inside.`);
  } else {
    v.status = "denied"; v.denyReason = "owner-denied"; v.approver = approver;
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
  const passes = db.passes.filter((p) => p.flat === residentFlat && p.validUntil > Date.now());
  $("#myPasses").innerHTML = passes.length ? passes.map((p) => `<div class="visit-row"><div class="meta">
      <span class="big-code">${esc(p.code)}</span>
      <p>${p.used ? "Used ✓" : "Valid until " + fmtTime(p.validUntil)}</p></div></div>`).join("")
    : `<p class="muted">No active guest passes.</p>`;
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
  renderFlats(); renderHistory(); renderReports(); renderBlocked(); renderSettings(); renderClips();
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
    <p>Flat ${esc(v.flat)} · ${esc(visitCategory(v))} · ${visitDirection(v) === "out" ? "⬅ out" : "➡ in"} · ${esc(v.reason)} · 📞 ${esc(v.phone)}</p>
    <p>${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " → " + fmtTime(v.exitAt) + " (" + fmtHMS(insideDurationMs(v)) + ")" : v.status === "inside" && v.entryAt ? ` · ⏱ inside <strong data-inside-since="${v.entryAt}">${fmtHMS(Date.now() - v.entryAt)}</strong>` : ""} · ${esc(v.code)}${v.approver ? " · approved by " + esc(v.approver) : ""}</p></div>
    <button class="btn btn-ghost" data-visit-view="${v.id}">View</button></div>`).join("")
    : `<p class="muted">No visits match these filters.</p>`;
}
["histDate", "histFlat", "histStatus", "histSearch", "histCategory", "histDirection"].forEach((id) =>
  $("#" + id).addEventListener("input", renderHistory));
$("#exportCsvBtn").addEventListener("click", () => {
  const rows = [["Name","Flat","Phone","OTP verified","Mode","Reason","Vehicle","Status","Entry","Exit","Duration","Duration minutes","Approver","Pass code","Video clips","Hands-free","Category","Direction","Transcript"]];
  filteredHistory().forEach((v) => rows.push([v.name, v.flat, v.phone, v.otpVerified ? "yes" : "no", v.mode, v.reason, v.vehicle, v.status,
    v.entryAt ? new Date(v.entryAt).toISOString() : "", v.exitAt ? new Date(v.exitAt).toISOString() : "",
    v.entryAt ? fmtHMS(insideDurationMs(v)) + (v.status === "inside" ? " (still inside)" : "") : "",
    v.entryAt ? durationMinutes(insideDurationMs(v)) : "", v.approver || "", v.code, (v.clipIds || []).join(" "),
    v.handsFree ? "yes" : "no", visitCategory(v), visitDirection(v), (v.transcript || []).map((m) => `${m.role}: ${m.text}`).join(" | ")]));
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
    ${v.audio ? `<p class="muted" style="margin-top:1rem">Voice note (admin only)</p><audio controls src="${v.audio}" style="width:100%"></audio>` : ""}
    ${(v.transcript && v.transcript.length) ? `<h4 style="margin-top:1rem">🎙️ Voice conversation transcript${v.handsFree ? " (hands-free)" : ""}</h4>
      <div class="hf-transcript" style="max-height:260px">${v.transcript.map((m) =>
        `<div class="hf-bubble ${m.role === "visitor" ? "visitor" : "app"}"><small>${m.role === "visitor" ? "Visitor" : "GateBook"} · ${fmtTime(m.at)}</small>${esc(m.text)}</div>`).join("")}</div>` : ""}
    <dl class="kv">
      <dt>Flat</dt><dd>${esc(v.flat)}</dd><dt>Phone</dt><dd>${esc(v.phone)}</dd>
      <dt>Mode</dt><dd>${esc(v.mode)}${v.guestPass ? " (guest pass)" : ""}</dd>
      <dt>Category</dt><dd>${esc(visitCategory(v))}</dd>
      <dt>Direction</dt><dd>${visitDirection(v) === "out" ? "⬅ Going out" : "➡ Coming in"}</dd>
      <dt>Duration</dt><dd>${v.entryAt ? fmtHMS(insideDurationMs(v)) + " (" + humanDuration(insideDurationMs(v)) + ")" + (v.status === "inside" ? " — still inside" : "") : "—"}</dd>
      <dt>Approved by</dt><dd>${v.guestPass ? "Owner pre-approved via guest pass" : esc(v.approver || "—")}${v.approvedAt ? " · " + fmtTime(v.approvedAt) : ""}</dd>
      <dt>Reason</dt><dd>${esc(v.reason)}</dd><dt>Vehicle</dt><dd>${esc(v.vehicle || "—")}</dd>
      <dt>Pass code</dt><dd>${esc(v.code)}</dd>
      <dt>OTP</dt><dd>${v.otpVerified ? "📱 Phone verified with OTP" : "Not OTP-verified"}</dd>
      ${v.denyReason ? `<dt>Denied</dt><dd>${esc(v.denyReason)}</dd>` : ""}
      <dt>Video clips</dt><dd>${(v.clipIds || []).length
        ? v.clipIds.map((id) => `<button class="btn btn-ghost" data-clip-play="${id}">▶ Play clip</button>`).join(" ")
        : "None linked"}</dd>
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
     <div class="stat"><b>${visits.filter((v) => v.status === "denied").length}</b>Denied</div></div>` +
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
  $("#setIdVisitor").checked = db.settings.idVisitor;
  $("#setIdDelivery").checked = db.settings.idDelivery;
  $("#setAudio").checked = db.settings.audio;
  $("#setOverstay").value = String(db.settings.overstay);
  $("#setLang").value = db.settings.lang;
  $("#setOtp").checked = !!db.settings.otpRequired;
  $("#setApprovalTimeout").value = String(db.settings.approvalTimeout);
  $("#setSensor").checked = !!db.settings.sensor;
  $("#setSensitivity").value = db.settings.sensitivity;
  $("#setStopSeconds").value = String(db.settings.stopSeconds);
  $("#setMaxClip").value = String(db.settings.maxClip);
  $("#setRecordMode").value = db.settings.recordMode;
  $("#setClipRetention").value = String(db.settings.clipRetention);
  $("#setAutoVoice").checked = !!db.settings.autoVoice;
  $("#setHfTimeout").value = String(db.settings.hfTimeout || 8);
  $("#setGreeting").value = db.settings.greetingText || "";
}
$("#settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  db.settings = {
    approval: true, adminCanApprove: $("#setAdminCanApprove").checked,
    idVisitor: $("#setIdVisitor").checked,
    idDelivery: $("#setIdDelivery").checked, audio: $("#setAudio").checked,
    overstay: Number($("#setOverstay").value), lang: $("#setLang").value,
    otpRequired: $("#setOtp").checked,
    approvalTimeout: Number($("#setApprovalTimeout").value),
    timeoutAction: "deny", // timeout always declines
    sensor: $("#setSensor").checked, sensitivity: $("#setSensitivity").value,
    stopSeconds: Number($("#setStopSeconds").value),
    maxClip: Number($("#setMaxClip").value),
    recordMode: $("#setRecordMode").value,
    clipRetention: Number($("#setClipRetention").value),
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
  idbClearClips().catch(() => {});
  if (typeof sensor !== "undefined" && sensor.stream) stopSensor();
  adminLoggedIn = false; residentFlat = null;
  loadDB(); fillFlatSelects(); applyLang(); updateInsideCount();
  show("admin");
  toast("All data reset. Create a new admin PIN to start again.");
});


/* ---------- hands-free automatic voice entry ----------
   Person arrives -> sensor captures photo + starts video -> app asks by
   voice FIRST whether they are coming in / flat owner / going out /
   delivery-service -> customer answers by voice -> details, OTP, flat/room,
   reason, owner permission -> QR pass. Everything (category, direction,
   photo, clip link, full Q&A transcript) is saved on the visit record.
   One tap enables it the first time (browser mic/camera/speaker permission);
   after that the sensor trigger starts the conversation with no tapping. */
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
    // mixed token like "otp123456" or Telugu digits inside a token
    const mixed = tok.replace(/[౦-౯]/g, (c) => HF_DIGIT_WORDS[c]);
    const digits = mixed.match(/\d+/g);
    if (digits && /otp|pin|code|phone|number|flat/.test(tok) === false && tok.length <= 12) out += digits.join("");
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
function hfMissingFields(d, validFlats = []) {
  const missing = [];
  if (!d.name) missing.push("name");
  if (!/^[6-9]\d{9}$/.test(d.phone || "")) missing.push("phone");
  if (!d.flat || (validFlats.length && !validFlats.includes(String(d.flat).toUpperCase()))) missing.push("flat");
  if (!d.reason) missing.push("reason");
  return missing;
}
function hfNextQuestion(d, validFlats = []) {
  const m = hfMissingFields(d, validFlats);
  return m.length ? m[0] : "confirm";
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
    collecting: { detailsDone: "confirm", cancel: "abandoned", personLeft: "stillThere" },
    confirm: { yes: "otp", no: "collecting", cancel: "abandoned", personLeft: "stillThere" },
    otp: { verified: "photo", skipped: "photo", cancel: "abandoned", personLeft: "stillThere" },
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
    direction: "Are you coming in as a visitor, are you a flat owner, are you going out, or is it delivery or service? Please say one option.",
    directionAgain: "Sorry, I did not understand. Please say: visitor coming in, flat owner, going out, or delivery or service. You can also tap an option on the screen.",
    name: "What is your full name?",
    phone: "Please say your ten digit phone number, slowly, one digit at a time.",
    flat: "Which flat or room number are you going to?",
    reason: "Why have you come? Please tell me the reason for your visit.",
    company: "Why have you come? Please say the reason or your company name.",
    confirm: (d) => `${d.name}, flat ${d.flat}, phone ending ${String(d.phone).slice(-4)}, ${d.reason}. Is this correct? Say yes or no.`,
    whichCorrect: "What should I correct: name, flat, phone, or reason?",
    otpSent: "I have sent an OTP to your phone. Please say the six digit OTP slowly.",
    otpWrong: "That OTP is wrong. Please say the OTP again.",
    otpLocked: "Too many wrong OTP attempts. Say resend for a new OTP, or type it on the screen.",
    idPhoto: "Please show your ID card to the camera and hold it still. If it is Aadhaar, cover the first eight digits.",
    photo: "Please look at the camera for your photo.",
    waiting: "Please wait. Asking flat owner permission.",
    photoCaptured: "Photo captured. Now I will ask your details.",
    lookCamera: "Please look at the camera.",
    granted: "Accepted. Please go inside.",
    denied: "Declined. Your permission is rejected.",
    deniedTimeout: "Declined. Your permission is rejected. The flat owner did not respond. Please call the owner.",
    stillThere: "Are you still there? Please say yes to continue.",
    abandoned: "No response, so I have cancelled this entry. Thank you.",
    cancelled: "Cancelled. Thank you.",
    ownerName: "Welcome home. Please say your name.",
    ownerFlat: "What is your flat number?",
    pinOrOtp: "Please say your resident PIN, or say OTP to login with OTP.",
    pinWrong: "That PIN is wrong. Please try again, or say OTP.",
    welcomeHome: (name, flat) => `Welcome home, ${name}, flat ${flat}. Your entry is saved.`,
    exitWho: "Are you a visitor going out, or a flat owner going out?",
    exitCode: "Please say your pass code, or the last four digits of your phone number. You can also show your QR pass to the camera.",
    exitNotFound: "I could not find your entry. Please say the pass code or last four phone digits again.",
    goodbye: (name, dur) => dur ? `Thank you, ${name}. You were inside for ${dur}. Goodbye.` : `Thank you, ${name}. Your exit is saved. Goodbye.`,
    noHear: "Sorry, I could not hear you.",
    typeFallback: "Voice is not working. Please type your answer below, or tap an option.",
    listening: "Listening… please speak",
    speaking: "GateBook is speaking…",
    watching: "Watching for a person…"
  },
  te: {
    greeting: "గేట్‌బుక్‌కు స్వాగతం.",
    direction: "మీరు లోపలికి వస్తున్న సందర్శకులా, ఫ్లాట్ యజమానులా, బయటకు వెళ్తున్నారా, లేదా డెలివరీ లేదా సర్వీసా? దయచేసి ఒకటి చెప్పండి.",
    directionAgain: "క్షమించండి, నాకు అర్థం కాలేదు. సందర్శకుడు, ఫ్లాట్ యజమాని, బయటకు వెళ్తున్నాను, లేదా డెలివరీ లేదా సర్వీస్ అని చెప్పండి. స్క్రీన్‌పై కూడా నొక్కవచ్చు.",
    name: "మీ పూర్తి పేరు ఏమిటి?",
    phone: "దయచేసి మీ పది అంకెల ఫోన్ నంబర్ నెమ్మదిగా, ఒక్కో అంకె చెప్పండి.",
    flat: "మీరు ఏ ఫ్లాట్ లేదా రూమ్ నంబర్‌కు వెళ్తున్నారు?",
    reason: "మీరు ఎందుకు వచ్చారు? దయచేసి కారణం చెప్పండి.",
    company: "మీరు ఎందుకు వచ్చారు? కారణం లేదా మీ కంపెనీ పేరు చెప్పండి.",
    confirm: (d) => `${d.name}, ఫ్లాట్ ${d.flat}, ఫోన్ చివరి అంకెలు ${String(d.phone).slice(-4)}, ${d.reason}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
    whichCorrect: "నేను ఏది సరిచేయాలి: పేరు, ఫ్లాట్, ఫోన్, లేదా కారణమా?",
    otpSent: "మీ ఫోన్‌కు OTP పంపాను. దయచేసి ఆరు అంకెల OTP నెమ్మదిగా చెప్పండి.",
    otpWrong: "ఆ OTP తప్పు. దయచేసి మళ్ళీ చెప్పండి.",
    otpLocked: "చాలా తప్పు OTP ప్రయత్నాలు అయ్యాయి. కొత్త OTP కోసం రీసెండ్ అని చెప్పండి, లేదా స్క్రీన్‌పై టైప్ చేయండి.",
    idPhoto: "దయచేసి మీ ID కార్డును కెమెరాకు చూపించి స్థిరంగా పట్టుకోండి. ఆధార్ అయితే మొదటి ఎనిమిది అంకెలను కప్పండి.",
    photo: "దయచేసి మీ ఫోటో కోసం కెమెరా వైపు చూడండి.",
    waiting: "దయచేసి వేచి ఉండండి. ఫ్లాట్ యజమాని అనుమతి అడుగుతున్నాను.",
    photoCaptured: "ఫోటో తీశాను. ఇప్పుడు మీ వివరాలు అడుగుతాను.",
    lookCamera: "దయచేసి కెమెరా వైపు చూడండి.",
    granted: "అంగీకరించబడింది. లోపలికి వెళ్ళండి.",
    denied: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది.",
    deniedTimeout: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది. ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేయండి.",
    stillThere: "మీరు ఇంకా అక్కడే ఉన్నారా? కొనసాగించడానికి అవును అని చెప్పండి.",
    abandoned: "స్పందన లేదు, కాబట్టి ఈ ఎంట్రీని రద్దు చేశాను. ధన్యవాదాలు.",
    cancelled: "రద్దు చేశాను. ధన్యవాదాలు.",
    ownerName: "ఇంటికి స్వాగతం. దయచేసి మీ పేరు చెప్పండి.",
    ownerFlat: "మీ ఫ్లాట్ నంబర్ ఏమిటి?",
    pinOrOtp: "దయచేసి మీ నివాసి PIN చెప్పండి, లేదా OTP తో లాగిన్ అవ్వడానికి OTP అని చెప్పండి.",
    pinWrong: "ఆ PIN తప్పు. దయచేసి మళ్ళీ ప్రయత్నించండి, లేదా OTP అని చెప్పండి.",
    welcomeHome: (name, flat) => `ఇంటికి స్వాగతం, ${name}, ఫ్లాట్ ${flat}. మీ ఎంట్రీ సేవ్ అయింది.`,
    exitWho: "మీరు బయటకు వెళ్తున్న సందర్శకులా, లేదా ఫ్లాట్ యజమానులా?",
    exitCode: "దయచేసి మీ పాస్ కోడ్, లేదా మీ ఫోన్ చివరి నాలుగు అంకెలు చెప్పండి. QR పాస్‌ను కెమెరాకు కూడా చూపించవచ్చు.",
    exitNotFound: "మీ ఎంట్రీ నాకు దొరకలేదు. దయచేసి పాస్ కోడ్ లేదా ఫోన్ చివరి నాలుగు అంకెలు మళ్ళీ చెప్పండి.",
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
  const order = ["collecting", "otp", "photo", "approval", "result"];
  const cur = order.indexOf(stage === "greeting" ? "collecting" : stage);
  $$("#hfTimeline li").forEach((li) => {
    const i = order.indexOf(li.dataset.hfstep);
    li.classList.toggle("on", i === cur);
    li.classList.toggle("done", i < cur);
  });
  $("#hfStageLabel").textContent = {
    greeting: "Person arrived", collecting: "Voice details", confirm: "Confirm details",
    otp: "OTP verification", photo: "Photo", approval: "Flat owner permission",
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
    ["Category", d.category], ["Direction", d.direction === "out" ? "Going out" : d.direction === "in" ? "Coming in" : ""],
    ["Name", d.name], ["Phone", d.phone], ["OTP", entry?.otpVerified ? "Verified ✓" : ""],
    ["Flat / room", d.flat], ["Reason", d.reason],
    ["Photo", entry?.photo ? "Captured ✓" : ""], ["ID card", entry?.idPhoto ? "Captured ✓" : ""]
  ];
  $("#hfChecklist").innerHTML = rows.map(([k, v]) =>
    `<li class="${v ? "done" : "missing"}">${v ? "✅" : "⏳"} <strong>${k}:</strong> ${esc(v || "waiting…")}</li>`).join("");
  const rec = sensor.recording;
  $("#hfRec").classList.toggle("hidden", !rec);
  if (rec) $("#hfRecTime").textContent = fmtElapsed(Date.now() - sensor.startedAt);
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
    photo: entry.photo || "", photoCapturedAt: entry.photoCapturedAt || null, idPhoto: entry.idPhoto || "", audio: entry.audio || "",
    status, denyReason: status === "abandoned" ? (entry.abandonReason || "person-left") : "",
    guestPass: false, otpVerified: !!entry.otpVerified, handsFree: true,
    transcript: hf.transcript.slice(),
    clipIds: entry.clipId ? [entry.clipId] : (sensor.clipId && sensor.recording ? [sensor.clipId] : []),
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
      hfHeardRecord(result.text);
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
      hfHeardRecord(result.text);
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
    hfHeardRecord(result.text);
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
    (field === "flat" && d.flat && validFlats.includes(String(d.flat).toUpperCase()));
  if (alreadyValid) { hfSaveDraft(); return; }
  while (true) {
    const q = field === "reason" && (d.category === "delivery" || d.category === "service")
      ? hfT().company
      : d.category === "flat-owner" && field === "name" ? hfT().ownerName
      : d.category === "flat-owner" && field === "flat" ? hfT().ownerFlat
      : hfT()[field];
    const answer = await hfAsk(q);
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
      if (d.reason) break;
    }
    hfSaveDraft();
  }
  hfSaveDraft();
}
async function hfOtpStep() {
  if (!db.settings.otpRequired) { entry.otpVerified = false; return; }
  hfSetStage("otp");
  $("#fPhone").value = hf.details.phone;
  visitorOtp = createOtpState(hf.details.phone, "gate entry");
  const sms = $("#hfDemoSms");
  sms.classList.remove("hidden");
  sms.innerHTML = demoSmsHtml(hf.details.phone, visitorOtp.code, "gate entry") +
    `<br><span class="badge wait">DEMO</span> No real SMS is sent in this demo build.`;
  $("#demoSmsBox").innerHTML = sms.innerHTML;
  let first = true;
  while (true) {
    const answer = await hfAsk(first ? hfT().otpSent : hfT().otpWrong, { timeout: 12 });
    first = false;
    if (/resend|again|malli|మళ్ళీ/i.test(answer) && spokenDigits(answer).length < 6) {
      if (otpResendWaitSeconds(visitorOtp) > 0) {
        await hfSpeak(lang === "te" ? "కొంచెం వేచి ఉండండి, తర్వాత కొత్త OTP పంపుతాను." : "Please wait a little, then I will send a new OTP.");
        continue;
      }
      visitorOtp = createOtpState(hf.details.phone, "gate entry");
      sms.innerHTML = demoSmsHtml(hf.details.phone, visitorOtp.code, "gate entry") +
        `<br><span class="badge wait">DEMO</span> No real SMS is sent in this demo build.`;
      await hfSpeak(hfT().otpSent);
      continue;
    }
    const code = spokenDigits(answer).slice(-6);
    const result = verifyOtpState(visitorOtp, code);
    if (result.ok) {
      entry.otpVerified = true; entry.otpPhone = visitorOtp.phone;
      sms.classList.add("hidden");
      await hfSpeak(lang === "te" ? "OTP సరైనది. ధన్యవాదాలు." : "OTP verified. Thank you.");
      hfSaveDraft();
      return;
    }
    if (result.reason === "locked" || result.reason === "expired") {
      const a = await hfAsk(hfT().otpLocked, { timeout: 12 });
      if (/resend|yes|avunu|sare|అవును|సరే/i.test(a)) {
        visitorOtp = createOtpState(hf.details.phone, "gate entry");
        sms.innerHTML = demoSmsHtml(hf.details.phone, visitorOtp.code, "gate entry") +
          `<br><span class="badge wait">DEMO</span> No real SMS is sent in this demo build.`;
        first = true;
        continue;
      }
      throw { abandoned: true };
    }
    hfSaveDraft();
  }
}
async function hfCapture(kind) {
  const video = $("#hfVideo");
  const ready = video.readyState >= 2 && video.videoWidth;
  if (ready) {
    const img = captureFrame(video, kind === "id" ? 640 : 480);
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
  const img = await fileToDataUrl(file, kind === "id" ? 640 : 480);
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
async function hfSubmitAndWait() {
  hfSetStage("approval");
  const d = hf.details;
  $("#fName").value = d.name; $("#fFlat").value = d.flat; $("#fPhone").value = d.phone;
  $("#fVehicle").value = d.vehicle || ""; $("#fReason").value = d.reason;
  entry.category = d.category; entry.direction = d.direction; entry.transcript = hf.transcript;
  if (sensor.recording) { entry.clipId = sensor.clipId; sensor.pendingVisitId = entry.draftVisitId; }
  $("#submitEntryBtn").click();
  reloadDB();
  const submitted = db.visits.find((x) => x.id === entry.draftVisitId);
  if (submitted && submitted.status === "waiting") await hfSpeak(hfT().waiting);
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
        hfShowResult(`<div class="result-emoji">✅</div><h2>${announcementFor("inside", lang).headline}</h2>
          ${v.photo ? `<img class="pass-photo" src="${v.photo}" alt="Visitor photo">` : ""}
          <p><strong>${esc(v.name)}</strong> · Flat ${esc(v.flat)}</p>
          <p class="muted">${v.guestPass ? "Owner pre-approved via guest pass" : announcementFor("inside", lang).sub}</p>
          <div class="qr-box" id="hfQrBox"></div><div class="pass-code">${esc(v.code)}</div>`);
        const payload = JSON.stringify({ app: "gatebook", code: v.code, name: v.name, flat: v.flat, at: v.entryAt });
        if (window.QRCode) new QRCode($("#hfQrBox"), { text: payload, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
        else $("#hfQrBox").innerHTML = `<div style="padding:1.2rem;font-weight:800">${esc(v.code)}</div>`;
        await hfSpeak(hfT().granted);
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
  // Returns true when PIN or OTP verified. Asks by voice, typed fallback included.
  for (let tries = 0; tries < 3; tries++) {
    const answer = await hfAsk(hfT().pinOrOtp, {
      timeout: 12,
      options: [
        { value: "otp", label: "📱 OTP", sub: "Login with OTP" },
        { value: "pin", label: "🔢 PIN", sub: "Say / type PIN" }
      ]
    });
    if (/otp/i.test(answer) && spokenDigits(answer).length < 4) {
      if (!flatObj.phone) {
        await hfSpeak(lang === "te" ? "ఈ ఫ్లాట్‌కు ఫోన్ నమోదు కాలేదు. దయచేసి PIN చెప్పండి." : "No phone is registered for this flat. Please say your PIN.");
        continue;
      }
      const phone = String(flatObj.phone).replace(/\D/g, "").slice(-10);
      residentOtp = createOtpState(phone, "resident login");
      residentOtp.flat = flatObj.flat;
      const sms = $("#hfDemoSms");
      sms.classList.remove("hidden");
      sms.innerHTML = demoSmsHtml(phone, residentOtp.code, "resident login") +
        `<br><span class="badge wait">DEMO</span> No real SMS is sent in this demo build.`;
      for (let ot = 0; ot < 3; ot++) {
        const a = await hfAsk(hfT().otpSent, { timeout: 12 });
        const result = verifyOtpState(residentOtp, spokenDigits(a).slice(-6));
        if (result.ok) { entry.otpVerified = true; sms.classList.add("hidden"); return true; }
        if (ot < 2) await hfSpeak(hfT().otpWrong);
      }
      return false;
    }
    const pin = spokenDigits(answer);
    if (pin.length >= 4 && flatObj.pinHash && await pinMatches(pin, flatObj.pinHash)) return true;
    if (!flatObj.pinHash) {
      await hfSpeak(lang === "te" ? "ఈ ఫ్లాట్‌కు PIN లేదు. OTP అని చెప్పండి లేదా అడ్మిన్‌ను అడగండి." : "No PIN is set for this flat. Say OTP, or ask the admin.");
      continue;
    }
    if (tries < 2) await hfSpeak(hfT().pinWrong);
  }
  return false;
}
function hfFinishMovement(record, resultHtml) {
  record.transcript = hf.transcript.slice();
  record.clipIds = [...new Set([...(record.clipIds || []),
    ...(sensor.recording && sensor.clipId ? [sensor.clipId] : [])])];
  if (sensor.recording) sensor.pendingVisitId = record.id;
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
    vehicle: "", reason: d.reason, photo: entry.photo || "", idPhoto: "", audio: "",
    status: "inside", denyReason: "", guestPass: false, otpVerified: !!entry.otpVerified,
    handsFree: true, transcript: hf.transcript.slice(), clipIds: entry.clipId ? [entry.clipId] : [],
    approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: Date.now(), exitAt: null
  };
  hfFinishMovement(record, `<div class="result-emoji">🏠</div><h2>${lang === "te" ? "ఇంటికి స్వాగతం" : "Welcome home"}</h2>
    <p><strong>${esc(d.name)}</strong> · Flat ${esc(d.flat)}</p>`);
  await hfSpeak(hfT().welcomeHome(d.name, d.flat));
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
    const ok = await hfVerifyResident(flatObj);
    if (!ok) {
      hfSaveDraft("denied");
      await hfSpeak(hfT().denied);
      return;
    }
    const now = Date.now();
    const record = {
      id: entry.draftVisitId, code: entry.draftCode, mode: "Resident",
      category: "flat-owner", direction: "out", name: d.name, flat: d.flat, phone: d.phone,
      vehicle: "", reason: d.reason, photo: entry.photo || "", idPhoto: "", audio: "",
      status: "exited", denyReason: "", guestPass: false, otpVerified: !!entry.otpVerified,
      handsFree: true, transcript: hf.transcript.slice(), clipIds: entry.clipId ? [entry.clipId] : [],
      approvalDeadline: null, createdAt: entry.draftCreatedAt, entryAt: null, exitAt: now
    };
    hfFinishMovement(record, `<div class="result-emoji">👋</div><h2>${lang === "te" ? "వీడ్కోలు" : "Goodbye"}</h2>
      <p><strong>${esc(d.name)}</strong> · Flat ${esc(d.flat)}</p>`);
    await hfSpeak(hfT().goodbye(d.name));
    const v = db.visits.find((x) => x.id === record.id);
    if (v) { v.transcript = hf.transcript.slice(); saveDB(); }
    return;
  }
  // Visitor exit by QR scan / pass code / phone last-4
  entry.mode = "Visitor";
  for (let tries = 0; tries < 3; tries++) {
    const scanPromise = hfScanQrOnce(12000).then((text) => ({ scan: text }));
    const answerPromise = hfAsk(tries === 0 ? hfT().exitCode : hfT().exitNotFound, { timeout: 12 })
      .then((text) => ({ ask: text }));
    const raced = await Promise.race([answerPromise, scanPromise]);
    let answer;
    if (raced.scan) {
      answer = raced.scan;
      hf.askId = (hf.askId || 0) + 1; // supersede the voice question
      try { hf.recognizer?.abort(); } catch {}
      try { speechSynthesis.cancel(); } catch {}
      hf.pendingInput = null;
      hfHeardRecord("QR pass shown to camera");
    } else answer = raced.ask;
    reloadDB();
    const raw = String(answer || "").trim().toUpperCase();
    let code = raw;
    try { const parsed = JSON.parse(answer); if (parsed.code) code = String(parsed.code).toUpperCase(); } catch {}
    const digits = spokenDigits(answer);
    const inside = db.visits.filter((v) => v.status === "inside" && v.id !== entry.draftVisitId);
    const visit = inside.find((v) => v.code.toUpperCase() === code)
      || inside.find((v) => digits.length >= 4 && v.phone.endsWith(digits.slice(-4)))
      || inside.find((v) => code && v.code.toUpperCase().includes(code.replace(/\s/g, "")));
    if (!visit) continue;
    const now = Date.now();
    visit.status = "exited"; visit.exitAt = now;
    d.name = visit.name; d.flat = visit.flat; d.phone = visit.phone; d.reason = visit.reason;
    d.category = visitCategory(visit);
    const record = {
      id: entry.draftVisitId, code: visit.code, mode: visit.mode,
      category: d.category, direction: "out", name: visit.name, flat: visit.flat, phone: visit.phone,
      vehicle: visit.vehicle || "", reason: visit.reason, photo: entry.photo || visit.photo || "",
      idPhoto: "", audio: "", status: "exited", denyReason: "", guestPass: !!visit.guestPass,
      otpVerified: !!visit.otpVerified, handsFree: true, transcript: hf.transcript.slice(),
      clipIds: entry.clipId ? [entry.clipId] : [], approvalDeadline: null,
      createdAt: entry.draftCreatedAt, entryAt: visit.entryAt, exitAt: now, linkedVisitId: visit.id
    };
    hfFinishMovement(record, `<div class="result-emoji">👋</div><h2>${lang === "te" ? "వీడ్కోలు" : "Goodbye"}</h2>
      <p><strong>${esc(visit.name)}</strong> · Flat ${esc(visit.flat)}</p>
      <p>Entered: ${fmtTime(visit.entryAt)} · Exited: ${fmtTime(now)}</p>
      <p class="muted">Inside for <strong>${fmtHMS(now - (visit.entryAt || now))}</strong> (${humanDuration(now - (visit.entryAt || now), lang)})</p>`);
    await hfSpeak(hfT().goodbye(visit.name, humanDuration(now - (visit.entryAt || now), lang)));
    const v = db.visits.find((x) => x.id === record.id);
    if (v) { v.transcript = hf.transcript.slice(); saveDB(); }
    return;
  }
  hfSaveDraft("abandoned");
  await hfSpeak(hfT().exitNotFound);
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
  // Exact order: details (name, phone) -> OTP -> flat/room -> why -> confirm
  await hfAskField("name");
  await hfAskField("phone");
  await hfOtpStep();
  await hfAskField("flat");
  await hfAskField("reason");
  // Confirm summary aloud; correction loop
  while (true) {
    hfSetStage("confirm");
    const a = await hfAsk(hfT().confirm(d), {
      options: [
        { value: "yes", label: "✅ Yes, correct", sub: "అవును, సరైనది" },
        { value: "no", label: "✏️ No, correct it", sub: "కాదు, సరిచేయండి" }
      ]
    });
    const yn = detectYesNo(a);
    if (yn === "yes") break;
    if (yn === "no") {
      const which = await hfAsk(hfT().whichCorrect, {
        options: [
          { value: "name", label: "Name", sub: "పేరు" }, { value: "flat", label: "Flat", sub: "ఫ్లాట్" },
          { value: "phone", label: "Phone", sub: "ఫోన్" }, { value: "reason", label: "Reason", sub: "కారణం" }
        ]
      });
      const field = correctionField(which) || (["name", "flat", "phone", "reason"].includes(which) ? which : "");
      if (field) {
        const oldPhone = d.phone;
        d[field] = "";
        await hfAskField(field);
        if (field === "phone" && d.phone !== oldPhone) await hfOtpStep();
      } else {
        d.name = ""; d.flat = ""; d.reason = "";
        await hfAskField("name"); await hfAskField("flat"); await hfAskField("reason");
      }
      continue;
    }
    // unclear: treat as correction attempt / repeat confirm
  }
  await hfPhotoStep();
  await hfSubmitAndWait();
}

// CAPTURE FIRST: person appears -> auto-capture photo -> only then ask details.
async function hfCaptureFirst() {
  hfSetStage("photo");
  const video = $("#hfVideo");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  entry.captureAttempts = 0;
  const personPresent = () => !sensor.absentSince || Date.now() - sensor.absentSince < 3000;
  while (nextCaptureAction({ captured: !!entry.photo, fallbackResolved: !!entry.photoFallback,
      attempts: entry.captureAttempts, personPresent: personPresent() }) === "capture") {
    entry.captureAttempts++;
    // Best frame: sample up to ~2s for a stable, non-blank frame / face.
    let best = 0, faceSeen = false;
    const detector = ("FaceDetector" in window) ? (() => { try { return new FaceDetector({ fastMode: true }); } catch { return null; } })() : null;
    for (let i = 0; i < 8 && !faceSeen; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const src = $("#sensorVideo").videoWidth ? $("#sensorVideo") : video;
      if (src.videoWidth) best = Math.max(best, frameVariance(src));
      if (detector && src.readyState >= 2) {
        try { faceSeen = (await detector.detect(src)).length > 0; } catch {}
      }
      if (best > 18) break;
      if (!personPresent()) break;
    }
    const src = $("#sensorVideo").videoWidth ? $("#sensorVideo") : video;
    if ((faceSeen || best > 12) && src.videoWidth) {
      entry.photo = captureFrame(src);
      entry.photoCapturedAt = Date.now();
      $("#hfPhoto").src = entry.photo; $("#hfPhoto").classList.remove("hidden");
      $("#hfQuestion").textContent = "✅ " + hfT().photoCaptured;
      hfSaveDraft(); // draft saved WITH photo + timestamp + clip, before details
      await hfSpeak(hfT().photoCaptured);
      return true;
    }
    if (!personPresent() && entry.captureAttempts >= 1) throw { abandoned: true };
    if (entry.captureAttempts < 3) await hfSpeak(hfT().lookCamera);
  }
  if (!entry.photo && !entry.photoFallback) {
    // Fallback after 3 failed attempts: manual capture / upload, then details.
    await hfSpeak(lang === "te" ? "ఫోటో స్పష్టంగా రాలేదు. దయచేసి ఫోటో అప్‌లోడ్ చేయండి లేదా కెమెరా ముందు నిలబడండి."
                                : "I could not capture a clear photo. Please upload a photo, or stand in front of the camera.");
    await hfCapture("face"); // upload fallback when camera frame unavailable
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
  entry = { mode: "Visitor", photo: "", idPhoto: "", audio: "", guestPass: null,
    otpVerified: false, clipId: null, handsFree: true, transcript: hf.transcript,
    category: "", direction: "", draftVisitId: uid(), draftCode: genPassCode(), draftCreatedAt: Date.now() };
  // UI reset + open
  $("#hfOverlay").classList.remove("hidden");
  $("#hfResult").classList.add("hidden"); $("#hfResult").innerHTML = "";
  $("#hfDoneBtn").classList.add("hidden");
  $("#hfDemoSms").classList.add("hidden");
  $("#hfHeard").textContent = ""; $("#hfTyped").value = "";
  ["#hfPhoto", "#hfIdPhoto"].forEach((id) => $(id).classList.add("hidden"));
  hfSetStage("greeting"); hfRenderTranscript(); hfRenderChecklist();
  const video = $("#hfVideo");
  if (sensor.stream) { video.srcObject = sensor.stream; video.play().catch(() => {}); }
  // 1) Start sensor video recording; photo capture is step one in the try
  //    block below, BEFORE greeting or any detail question.
  if (db.settings.sensor && !sensor.stream) await startSensor();
  if (sensor.stream) {
    video.srcObject = sensor.stream; video.play().catch(() => {});
    if (!sensor.recording) {
      sensor.state = "recording";
      startRecording(source === "manual" ? "manual" : "motion");
    }
    entry.clipId = sensor.clipId;
  }
  hfSaveDraft();
  // Person-left monitor
  clearInterval(hf.monitor);
  hf.monitor = setInterval(() => {
    hfRenderChecklist();
    if (!hf.active || hf.stillPrompted) return;
    if (!["greeting", "collecting", "confirm", "otp", "photo"].includes(hf.stage)) return; // includes capture-first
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
  if (person && sensor.personSince && now - sensor.personSince >= 1000 &&
      (sensor.state === "detected" || sensor.state === "recording")) {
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
      ? "✅ Automatic voice is ON. When a person comes to the gate, GateBook will capture the photo, start video, ask by voice, listen, verify OTP, ask the flat owner and save the entry — no tapping needed. Keep this gate screen open."
      : "When a person comes to the gate, GateBook will automatically ask by voice, listen to the answers, verify OTP, ask the flat owner, and save the entry — no tapping needed.";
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
cleanupOldClips().catch(() => {});
if (db.settings.sensor && navigator.permissions?.query) {
  navigator.permissions.query({ name: "camera" })
    .then((perm) => { if (perm.state === "granted") startSensor(); })
    .catch(() => {});
}
