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
      otpRequired: true, approvalTimeout: 120, timeoutAction: "deny",
      sensor: true, sensitivity: "medium", stopSeconds: 10, maxClip: 120,
      recordMode: "always", clipRetention: 30 }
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
  db.clips = db.clips || [];
  db.flats.forEach((f) => { f.prefs = { dnd: false, autoDelivery: false, ...(f.prefs || {}) }; });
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
  entryStep("Photo");
  preparePhotoStep();
  speak(lang === "te" ? "కెమెరా వైపు చూడండి, ఫోటో తీయండి." : "Phone verified. Look at the camera and take your photo.");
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
  const order = ["speak", "otp", "photo", "approval", "pass"];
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
function startEntry(mode, guestPass = null) {
  entry = { mode, photo: "", idPhoto: "", audio: "", guestPass, otpVerified: false, clipId: null };
  $("#entryModeTitle").textContent = t("m" + mode) || mode;
  $("#sentenceInput").value = ""; $("#micStatus").textContent = "";
  ["fName", "fPhone", "fVehicle", "fReason"].forEach((id) => $("#" + id).value = "");
  $("#detailsError").textContent = ""; $("#photoError").textContent = "";
  if (guestPass) $("#fFlat").value = guestPass.flat;
  entryStep("Speak");
  show("entry");
  speak(lang === "te" ? "మీ పేరు, ఫ్లాట్ నంబర్, ఫోన్ నంబర్, ఎందుకు వచ్చారో ఒక వాక్యంలో చెప్పండి."
                      : "Please say your name, flat number, phone number and why you came, in one sentence.");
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
    entryStep("Photo");
    preparePhotoStep();
    speak(lang === "te" ? "కెమెరా వైపు చూడండి, ఫోటో తీయండి." : "Look at the camera and take your photo.");
  }
});
$("#backToSpeak").addEventListener("click", () => entryStep(db.settings.otpRequired && entry && entry.mode !== "Resident" ? "Otp" : "Speak"));

/* ---------- camera ---------- */
function preparePhotoStep() {
  $("#facePreview").classList.add("hidden");
  $("#camVideo").classList.remove("hidden");
  $("#retakeBtn").classList.add("hidden");
  $("#idPreview").classList.add("hidden");
  $("#idGuide").classList.add("hidden");
  $("#audioPreview").classList.add("hidden");
  $("#audioStatus").textContent = "";
  $("#idCardBox").classList.toggle("hidden", !idRequiredFor(entry.mode));
  $("#audioBox").classList.toggle("hidden", !db.settings.audio);
  camTarget = "face";
  if (!entry.photo && typeof sensor !== "undefined" && sensor.lastPhoto &&
      (sensor.recording || Date.now() - sensor.startedAt < 120000)) {
    entry.photo = sensor.lastPhoto;
    $("#facePreview").src = entry.photo;
    $("#facePreview").classList.remove("hidden");
    $("#camVideo").classList.add("hidden");
    $("#retakeBtn").classList.remove("hidden");
    $("#camStatus").textContent = "Photo auto-captured by the gate sensor. Retake if it is not clear.";
  }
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
  if (!entry.photo) { $("#photoError").textContent = lang === "te" ? "ముందు మీ ఫోటో తీయండి." : "Please take your photo first."; return; }
  if (idRequiredFor(entry.mode) && !entry.idPhoto) {
    $("#photoError").textContent = lang === "te" ? "ఈ ఎంట్రీకి ID కార్డు ఫోటో కావాలి." : "An ID card photo is required for this entry.";
    return;
  }
  $("#photoError").textContent = "";
  stopCamera();
  const phone = $("#fPhone").value;
  const blocked = db.blocked.some((b) => b.phone === phone);
  const flatObj = db.flats.find((f) => f.flat === $("#fFlat").value);
  const prefs = flatObj?.prefs || { dnd: false, autoDelivery: false };
  const dndDenied = prefs.dnd && !entry.guestPass && entry.mode !== "Resident";
  const autoApproved = entry.guestPass || entry.mode === "Resident" || !db.settings.approval ||
    (prefs.autoDelivery && entry.mode === "Delivery");
  const needsApproval = !autoApproved && !dndDenied;
  const visit = {
    id: uid(), code: genPassCode(), mode: entry.mode,
    name: $("#fName").value.trim(), flat: $("#fFlat").value, phone,
    vehicle: $("#fVehicle").value.trim().toUpperCase(), reason: $("#fReason").value.trim(),
    photo: entry.photo, idPhoto: entry.idPhoto, audio: entry.audio,
    status: blocked || dndDenied ? "denied" : needsApproval ? "waiting" : "inside",
    denyReason: blocked ? "blocked" : dndDenied ? "owner-dnd" : "",
    guestPass: !!entry.guestPass,
    otpVerified: !!entry.otpVerified,
    clipIds: entry.clipId ? [entry.clipId] : [],
    approvalDeadline: needsApproval ? Date.now() + db.settings.approvalTimeout * 1000 : null,
    createdAt: Date.now(), entryAt: blocked || dndDenied || needsApproval ? null : Date.now(), exitAt: null
  };
  if (typeof sensor !== "undefined" && sensor.recording) sensor.pendingVisitId = visit.id;
  if (entry.guestPass && !blocked && !dndDenied) {
    const pass = db.passes.find((p) => p.id === entry.guestPass.id);
    if (pass) pass.used = true;
  }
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
    speak(lang === "te" ? "ఫ్లాట్ యజమాని అనుమతి కోసం వేచి ఉండండి." : "Please wait for the flat owner to give permission.");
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
        if (db.settings.timeoutAction === "allow") {
          v.status = "inside"; v.entryAt = Date.now(); v.autoApproved = "timeout";
        } else {
          v.status = "denied"; v.denyReason = "owner-timeout";
        }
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
  if (visit.status === "denied") {
    box.innerHTML = `<div class="card result-card denied">
      <div class="result-emoji">⛔</div>
      <h2>${lang === "te" ? "ప్రవేశం నిరాకరించబడింది" : "Access denied"}</h2>
      <p class="muted">${esc(visit.name)} · Flat ${esc(visit.flat)}</p>
      <p>${visit.denyReason === "owner-timeout"
        ? (lang === "te" ? "ఫ్లాట్ యజమాని స్పందించలేదు. దయచేసి యజమానిని ఫోన్ చేసి మళ్ళీ ప్రయత్నించండి." : "The flat owner did not respond in time. Please call the owner and try again.")
        : visit.denyReason === "owner-dnd"
        ? (lang === "te" ? "ఫ్లాట్ యజమాని ఇప్పుడు సందర్శకులను అనుమతించడం లేదు." : "The flat owner is not accepting visitors right now (Do Not Disturb).")
        : (lang === "te" ? "దయచేసి సెక్యూరిటీని సంప్రదించండి." : "Please speak to security at the gate.")}</p>
      <button class="btn btn-teal big" data-nav="gate">${t("back")}</button></div>`;
    speak(lang === "te" ? "ప్రవేశం నిరాకరించబడింది." : "Access denied.");
    return;
  }
  box.innerHTML = `<div class="card result-card granted">
    <div class="result-emoji">✅</div>
    <h2>${lang === "te" ? "ప్రవేశం అనుమతించబడింది" : "Access granted"}</h2>
    ${visit.photo ? `<img class="pass-photo" src="${visit.photo}" alt="Visitor photo">` : ""}
    <p><strong>${esc(visit.name)}</strong> · Flat ${esc(visit.flat)} · ${esc(visit.mode)}</p>
    <p class="muted">${lang === "te" ? "బయటకు వెళ్ళేటప్పుడు ఈ QR పాస్ చూపించండి" : "Show this QR pass when you leave"}</p>
    <div class="qr-box" id="qrBox"></div>
    <div class="pass-code">${esc(visit.code)}</div>
    <p class="muted">${fmtTime(visit.entryAt || visit.createdAt)}</p>
    <button class="btn btn-amber big" data-nav="gate">${lang === "te" ? "పూర్తయింది" : "Done"}</button></div>`;
  const payload = JSON.stringify({ app: "gatebook", code: visit.code, name: visit.name, flat: visit.flat, at: visit.entryAt });
  if (window.QRCode) new QRCode($("#qrBox"), { text: payload, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
  else $("#qrBox").innerHTML = `<div style="padding:1.4rem;font-weight:800">${esc(visit.code)}</div>`;
  speak(lang === "te" ? "ప్రవేశం అనుమతించబడింది. బయటకు వెళ్ళేటప్పుడు QR పాస్ చూపించండి."
                      : "Access granted. Show your QR pass when you leave.");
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
  if (db.settings.recordMode === "entry") return currentView === "entry";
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
    <p>Flat ${esc(visit.flat)} · ${lang === "te" ? "లోపల ఉన్న సమయం" : "Time inside"}: <strong>${duration(visit.exitAt - visit.entryAt)}</strong></p>
    <button class="btn btn-teal" data-nav="gate">${t("back")}</button></div>`;
  speak(lang === "te" ? "ధన్యవాదాలు, మళ్ళీ రండి." : "Thank you, visit again.");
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
  if (over) return `<span class="badge over">⚠ Overstay ${duration(Date.now() - v.entryAt)}</span>`;
  const map = { waiting:["wait","Waiting"], inside:["inside","Inside"], exited:["exited","Exited"], denied:["denied","Denied"] };
  const [cls, label] = map[v.status] || ["", v.status];
  return `<span class="badge ${cls}">${label}</span>`;
}
function personCard(v, actions = "") {
  return `<div class="person">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
    <p class="muted" style="margin:.15rem 0">Flat ${esc(v.flat)} · ${esc(v.mode)} · ${esc(v.reason)}</p>
    <p class="muted" style="margin:.15rem 0">📞 ${esc(v.phone)}${v.vehicle ? " · 🚗 " + esc(v.vehicle) : ""}</p>
    <p class="muted" style="margin:.15rem 0">In: ${fmtTime(v.entryAt || v.createdAt)}${v.status === "inside" ? " · " + duration(Date.now() - v.entryAt) : ""}${v.exitAt ? " · Out: " + fmtTime(v.exitAt) : ""}</p>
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
  if (v && v.status === "inside") { v.status = "exited"; v.exitAt = Date.now(); saveDB(); toast(`${v.name} marked as exited.`); refreshLive(); }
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
  flat.prefs = { dnd: $("#prefDnd").checked, autoDelivery: $("#prefAutoDelivery").checked };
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
      <button class="btn btn-teal" data-approve="${v.id}">✓ Approve</button>
      <button class="btn btn-danger" data-deny="${v.id}">✕ Deny</button>
    </div></div>`;
}
document.addEventListener("click", (e) => {
  const approve = e.target.closest("[data-approve]"), deny = e.target.closest("[data-deny]");
  if (!approve && !deny) return;
  reloadDB();
  const v = db.visits.find((x) => x.id === (approve || deny).dataset[approve ? "approve" : "deny"]);
  if (!v || v.status !== "waiting") { refreshLive(); return; }
  if (approve) { v.status = "inside"; v.entryAt = Date.now(); toast(`${v.name} approved — gate screen will show the QR pass.`); }
  else { v.status = "denied"; toast(`${v.name} denied.`); }
  saveDB(); refreshLive();
});

function renderResidentHome() {
  const flat = db.flats.find((f) => f.flat === residentFlat);
  $("#residentHello").textContent = `Flat ${residentFlat}${flat ? " — " + flat.resident : ""}`;
  $("#prefDnd").checked = !!flat?.prefs?.dnd;
  $("#prefAutoDelivery").checked = !!flat?.prefs?.autoDelivery;
  const waiting = db.visits.filter((v) => v.flat === residentFlat && v.status === "waiting");
  $("#approvalList").innerHTML = waiting.length ? waiting.map((v) => approvalRow(v)).join("")
    : `<p class="muted">No one is waiting right now.</p>`;
  const today = db.visits.filter((v) => v.flat === residentFlat && v.createdAt >= todayStart());
  $("#residentVisitors").innerHTML = today.length ? today.map((v) => `<div class="visit-row">
      ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
      <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
      <p>${esc(v.mode)} · ${esc(v.reason)} · ${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " → " + fmtTime(v.exitAt) : ""}</p></div></div>`).join("")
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
  $("#adminStats").innerHTML = [
    ["Today's entries", today.length, ""], ["Inside now", inside.length, ""],
    ["Waiting approval", waiting.length, waiting.length ? "warn" : ""],
    ["Overstay", overstay.length, overstay.length ? "warn" : ""],
    ["Denied today", deniedToday.length, ""], ["Flats", db.flats.length, ""]
  ].map(([label, n, cls]) => `<div class="stat ${cls}"><b>${n}</b>${label}</div>`).join("");
  $("#adminWaiting").innerHTML = waiting.length ? waiting.map((v) => approvalRow(v, true)).join("")
    : `<p class="muted">Nobody waiting.</p>`;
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
        status = $("#histStatus").value, q = $("#histSearch").value.toLowerCase();
  return db.visits.filter((v) =>
    (!date || new Date(v.createdAt).toISOString().slice(0, 10) === date) &&
    (!flat || v.flat === flat) && (!status || v.status === status) &&
    (!q || [v.name, v.phone, v.code].join(" ").toLowerCase().includes(q)));
}
function renderHistory() {
  const rows = filteredHistory();
  $("#historyList").innerHTML = rows.length ? rows.map((v) => `<div class="visit-row">
    ${v.photo ? `<img src="${v.photo}" alt="">` : `<img alt="">`}
    <div class="meta"><h4>${esc(v.name)} ${statusBadge(v)}</h4>
    <p>Flat ${esc(v.flat)} · ${esc(v.mode)} · ${esc(v.reason)} · 📞 ${esc(v.phone)}</p>
    <p>${fmtTime(v.entryAt || v.createdAt)}${v.exitAt ? " → " + fmtTime(v.exitAt) + " (" + duration(v.exitAt - v.entryAt) + ")" : ""} · ${esc(v.code)}</p></div>
    <button class="btn btn-ghost" data-visit-view="${v.id}">View</button></div>`).join("")
    : `<p class="muted">No visits match these filters.</p>`;
}
["histDate", "histFlat", "histStatus", "histSearch"].forEach((id) =>
  $("#" + id).addEventListener("input", renderHistory));
$("#exportCsvBtn").addEventListener("click", () => {
  const rows = [["Name","Flat","Phone","OTP verified","Mode","Reason","Vehicle","Status","Entry","Exit","Duration","Pass code","Video clips"]];
  filteredHistory().forEach((v) => rows.push([v.name, v.flat, v.phone, v.otpVerified ? "yes" : "no", v.mode, v.reason, v.vehicle, v.status,
    v.entryAt ? new Date(v.entryAt).toISOString() : "", v.exitAt ? new Date(v.exitAt).toISOString() : "",
    v.exitAt && v.entryAt ? duration(v.exitAt - v.entryAt) : "", v.code, (v.clipIds || []).join(" ")]));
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
    <dl class="kv">
      <dt>Flat</dt><dd>${esc(v.flat)}</dd><dt>Phone</dt><dd>${esc(v.phone)}</dd>
      <dt>Mode</dt><dd>${esc(v.mode)}${v.guestPass ? " (guest pass)" : ""}</dd>
      <dt>Reason</dt><dd>${esc(v.reason)}</dd><dt>Vehicle</dt><dd>${esc(v.vehicle || "—")}</dd>
      <dt>Pass code</dt><dd>${esc(v.code)}</dd>
      <dt>OTP</dt><dd>${v.otpVerified ? "📱 Phone verified with OTP" : "Not OTP-verified"}</dd>
      ${v.denyReason ? `<dt>Denied</dt><dd>${esc(v.denyReason)}</dd>` : ""}
      <dt>Video clips</dt><dd>${(v.clipIds || []).length
        ? v.clipIds.map((id) => `<button class="btn btn-ghost" data-clip-play="${id}">▶ Play clip</button>`).join(" ")
        : "None linked"}</dd>
      <dt>Arrived</dt><dd>${fmtTime(v.createdAt)}</dd>
      <dt>Entered</dt><dd>${fmtTime(v.entryAt)}</dd>
      <dt>Exited</dt><dd>${fmtTime(v.exitAt)}${v.exitAt && v.entryAt ? " (" + duration(v.exitAt - v.entryAt) + ")" : ""}</dd>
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
  $("#reportBox").innerHTML =
    `<div class="stats"><div class="stat"><b>${visits.length}</b>Visits (${reportDays} days)</div>
     <div class="stat"><b>${avg}</b>Average stay</div>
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
  $("#setApproval").checked = db.settings.approval;
  $("#setIdVisitor").checked = db.settings.idVisitor;
  $("#setIdDelivery").checked = db.settings.idDelivery;
  $("#setAudio").checked = db.settings.audio;
  $("#setOverstay").value = String(db.settings.overstay);
  $("#setLang").value = db.settings.lang;
  $("#setOtp").checked = !!db.settings.otpRequired;
  $("#setApprovalTimeout").value = String(db.settings.approvalTimeout);
  $("#setTimeoutAction").value = db.settings.timeoutAction;
  $("#setSensor").checked = !!db.settings.sensor;
  $("#setSensitivity").value = db.settings.sensitivity;
  $("#setStopSeconds").value = String(db.settings.stopSeconds);
  $("#setMaxClip").value = String(db.settings.maxClip);
  $("#setRecordMode").value = db.settings.recordMode;
  $("#setClipRetention").value = String(db.settings.clipRetention);
}
$("#settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  db.settings = {
    approval: $("#setApproval").checked, idVisitor: $("#setIdVisitor").checked,
    idDelivery: $("#setIdDelivery").checked, audio: $("#setAudio").checked,
    overstay: Number($("#setOverstay").value), lang: $("#setLang").value,
    otpRequired: $("#setOtp").checked,
    approvalTimeout: Number($("#setApprovalTimeout").value),
    timeoutAction: $("#setTimeoutAction").value,
    sensor: $("#setSensor").checked, sensitivity: $("#setSensitivity").value,
    stopSeconds: Number($("#setStopSeconds").value),
    maxClip: Number($("#setMaxClip").value),
    recordMode: $("#setRecordMode").value,
    clipRetention: Number($("#setClipRetention").value)
  };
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

/* ---------- init ---------- */
loadDB();
fillFlatSelects();
applyLang();
tickClock();
updateInsideCount();
show("gate");
updateSensorUI();
cleanupOldClips().catch(() => {});
if (db.settings.sensor && navigator.permissions?.query) {
  navigator.permissions.query({ name: "camera" })
    .then((perm) => { if (perm.state === "granted") startSensor(); })
    .catch(() => {});
}
