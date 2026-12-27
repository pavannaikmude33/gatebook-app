# GateBook — Smart Apartment Gate

A unique apartment gate visitor app built around a different idea:
**a person arrives and the gate itself starts talking** — it captures
the photo, starts sensor video, asks by voice who they are, listens to
the answers, verifies OTP, asks the flat owner, and saves everything —
plus a **gate sensor camera that records video only when a person is
present** and never records an empty gate.

Plain HTML/CSS/JS, zero build step, deployable on Vercel as a static site.
QR generation/scanning use small CDN libraries (qrcodejs, jsQR) with a
typed pass-code fallback if they or the camera are unavailable.

## Hands-free automatic voice entry (exact flow)

Tap **🎙️ Enable hands-free voice** on the gate screen once. That one tap
is required by the browser so it can allow microphone, camera and
speaker; after that it works automatically (the enabled state is saved,
and on reload it resumes watching when camera permission is already
granted). Keep the gate screen open on the tablet. **Chrome is
recommended**, and speech recognition needs internet.

When a person comes to the gate, with **no tapping**:

1. **Capture first** — the sensor detects the person (~1s sustained),
   immediately captures the face photo and starts sensor video
   recording (red ● REC). An empty gate is never recorded.
2. **The app asks first, by voice:** *"Are you coming in as a visitor,
   are you a flat owner, are you going out, or is it delivery or
   service?"* (Telugu: *"మీరు లోపలికి వస్తున్న సందర్శకులా, ఫ్లాట్
   యజమానులా, బయటకు వెళ్తున్నారా, లేదా డెలివరీ లేదా సర్వీసా?"*)
   Big option cards on screen mirror the question for touch fallback.
   English, Telugu-roman ("vastunnanu", "nenu owner", "bayataki
   veltunnanu", "parcel") and Telugu script answers are understood.
   An unclear answer repeats the question once, then offers touch/type.
3. **Branch by answer:**
   - **Visitor coming in** — asks name, phone number, verifies **OTP
     by voice** (spoken digits, English/Telugu number words), then
     *"Which flat or room are you going to?"*, then *"Why have you
     come?"*, confirms the summary aloud (yes/no, correction by
     field), ID-card photo if required, **flat-owner permission**,
     then announces access granted/denied and shows the **QR pass**.
   - **Flat owner coming in** — asks name and flat number, verifies
     resident **PIN or OTP** by voice, logs a resident entry
     (`category=flat-owner`, `direction=in`), welcomes them by voice.
     No owner-permission step.
   - **Going out** — asks *"visitor or flat owner?"* Visitors say the
     pass code / last 4 phone digits or show the QR pass to the
     camera; the original entry is closed and an exit record
     (`direction=out`, exit time + duration) is saved with a voice
     goodbye. Flat owners verify PIN/OTP and their exit is logged.
   - **Delivery / service** — name, phone + OTP, flat/room, reason or
     company, flat-owner permission (the auto-approve-Delivery setting
     is respected), QR pass, save.
4. **All data is maintained** on every record: category
   (visitor/flat-owner/delivery/service), direction (in/out), captured
   photo, ID photo, linked video clip, the **full voice Q&A
   transcript** with timestamps, name, phone, flat/room, reason,
   OTP-verified flag, approval result, entry/exit timestamps and
   duration. The entry is saved as a draft from the first answer and
   updated at each stage. Admin → History filters by category and
   direction, the dashboard counts today split by category/direction,
   the record modal shows the transcript, and CSV export includes
   category, direction, duration and transcript.

Robustness: no-speech repeats a question once, then offers type/tap
fallback without losing entered data; recognition/mic/TTS failures show
a clear message and the manual flow still works; if the person leaves
mid-conversation the app asks *"Are you still there?"* and after 15s
with no response saves the entry as **abandoned** and returns to
watching; a cooldown prevents duplicate auto-starts until the person
leaves or 30s pass; the big **Cancel** button or saying "cancel" stops
the conversation. Admin → Settings controls auto-voice on/off,
question wait time, greeting text and language. Spoken phone/OTP/flat
digits are understood as digits or number words in English and Telugu.

Speech recognition quality varies with accent, noise and internet;
test with real people on the actual gate tablet. The OTP is still
demo-delivered (Demo SMS inbox) until MSG91/Twilio is connected
server-side — see the OTP section below.

## Manual entry flow (tap mode)

1. **Mode tiles** — Visitor, Delivery, Cab/Vehicle, Service Staff,
   Resident In/Out, or Exit with QR/Code. A guest-pass strip accepts a
   6-digit code from a flat owner (skips owner permission, still
   captures OTP + photo + phone).
2. **One-sentence voice entry** — tap the mic and say e.g. *"My name is
   Ravi, going to flat 402, phone 9876543210, came to deliver a parcel"*
   (English or Telugu-roman style). Speech recognition (`en-IN` /
   `te-IN`) plus a typed box; name, flat, phone, vehicle number and
   reason keywords are parsed into editable fields for correction.
3. **OTP authentication** — a 6-digit OTP must be verified before the
   entry can continue (admin can switch this off in Settings; default
   ON). OTP expires in 5 minutes, max 3 attempts, resend after a
   30-second cooldown.
   **Demo honesty:** this static build has no SMS provider keys, so no
   real SMS is sent — the OTP appears in a clearly labelled in-app
   **Demo SMS inbox**, exactly as it would arrive by SMS. Production
   sending needs a server with MSG91 or Twilio (placeholders in
   `.env.example`: `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `TWILIO_*`).
   Never put those keys in frontend code or GitHub.
   Residents can also log in with OTP (flat + registered phone) as an
   alternative to their PIN, with the same demo inbox.
4. **Photo** — live camera preview, 3-second countdown capture, retake,
   upload fallback, or the photo auto-captured by the gate sensor.
   Optional ID-card photo (admin setting; default ON for
   Visitor/Service, OFF for Delivery/Cab) with an Aadhaar masking
   warning. Optional 5-second voice note. Photos are compressed in
   the browser.
5. **Flat-owner permission** — after OTP + photo, the request (photo,
   name, phone, reason, mode, arrival time, OTP-verified badge) goes
   to the flat owner, who approves/denies from the Resident view. The
   gate screen shows a live countdown (admin setting, default 120s);
   on timeout the entry is auto-denied by default (visitor is told to
   call the owner) or auto-allowed if the admin chooses that. Owners
   can set per-flat preferences: **Do Not Disturb** (auto-deny all,
   guest passes still work) and **auto-approve Delivery**. Blocked
   phone numbers are always denied. Every outcome is logged.
6. **QR entry pass** — on grant, a pass screen shows photo, big pass
   code and a QR encoding code/name/flat/time. Exit by scanning the QR
   (BarcodeDetector or jsQR) or typing the pass code / last 4 phone
   digits; exit time and duration are shown.

## Sensor-triggered video recording

The gate home screen has a **gate sensor camera** panel. It is a
camera-motion sensor (a "virtual PIR"): frame differencing on the
camera feed detects motion, and the browser FaceDetector API confirms a
face when available.

State machine: `idle → detected → recording → cooldown → idle`

- **Idle (no person): NOT recording.** The screen shows
  "Sensor watching — no person, not recording" with a live motion meter.
- **Person comes:** motion/face sustained ~1 second starts video
  recording automatically — red ● REC indicator with elapsed timer and
  a "Recording for gate security" privacy notice. A face photo is
  auto-captured from the sensor frame for the entry flow.
- **Person leaves:** after no person/motion for the admin-set seconds
  (default 10s), recording stops by itself and the clip is saved.
  Clips also stop at the max length (default 120s) and a new clip
  starts if the person is still there.
- **Manual override:** gate operator can start/stop recording manually.
- **Settings (Admin → Settings):** sensor on/off, sensitivity
  (Low/Medium/High), stop-after-no-motion seconds, max clip length,
  record always-watch vs only during an entry flow, clip retention
  days (default 30, then auto-delete).
- **Clips** are stored as blobs in **IndexedDB** (too big for
  localStorage) with metadata linked to the visit created during the
  recording. Admin → **🎥 Video Clips** lists time, duration, trigger
  (motion/face/manual/PIR), linked visitor/flat, storage usage, and
  play / download / delete. Only the admin can view clips. If the
  camera or MediaRecorder is unavailable, entry still works without
  video and the screen says so.

### Real PIR sensor option

A physical PIR sensor (e.g. HC-SR501 with an ESP32) can drive the same
state machine through the bridge exposed in `app.js`:

```js
window.GateBookSensor.personDetected("pir");   // one trigger pulse
window.GateBookSensor.setPersonPresent(true);  // held presence signal
window.GateBookSensor.setPersonPresent(false);
window.GateBookSensor.state();                 // idle/detected/recording/cooldown
```

Wire the PIR output to the ESP32, then either (a) serve a tiny bridge
page from the ESP32 that calls these functions via Web Bluetooth /
Web Serial from the gate tablet, or (b) in production, have the ESP32
POST to your server, which pushes the event to the gate screen. The
camera-motion sensor works with no extra hardware; the PIR adds
reliability in low light.

## Other screens

- **Inside Now** — everyone currently inside with photo, flat, entry
  time, live duration, overstay highlight past the admin limit
  (default 8h), search, and mark-exit.
- **Resident** — flat + PIN login or flat + registered-phone OTP
  login, waiting permission requests with visitor photo and
  OTP-verified badge, permission preferences (Do Not Disturb,
  auto-approve Delivery), today's visitors, one-time guest pass codes
  (today / 3 / 7 days).
- **Admin** — first-run setup creates the admin PIN (no demo
  credentials anywhere in the UI; stored hashed). Dashboard stats,
  flats CRUD with PIN generation/reset, visitor history with filters
  and CSV export (including OTP-verified and linked clips), full
  visitor record (ID card, voice note and video clips are
  admin-only), 🎥 Video Clips, blocked numbers, settings (hands-free
  auto-voice, question wait, greeting text, OTP,
  owner-permission timeout/action, sensor + recording, ID rules,
  overstay, audio, language), reports (visitors per day 7/30 days,
  arrival hours, top flats, reasons, average stay), and full data
  reset (also clears video clips).
- **Privacy** — ID-card photos, voice notes and video clips
  auto-delete after the retention period (default 30 days).
  English/Telugu toggle covers the main gate screens, including OTP.

## Run locally

Camera, microphone and sensor recording need a secure context:
`https://` or `http://localhost`.

```bash
cd gatebook
python3 -m http.server 8000
# open http://localhost:8000
```

First run: open **Admin**, create your admin PIN, then in
Admin → Flats reset the resident PINs for the sample flats
(101, 202, 402), add resident phone numbers (needed for resident OTP
login), or add your real flats. Share each resident PIN privately —
it is shown only once. On the gate screen, tap **🎙️ Enable hands-free voice** (one time)
and allow camera + microphone; walk in front of the camera to see
recording start, then step away and watch it stop and save the clip
under Admin → 🎥 Video Clips.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, **Add New → Project** and import the repository.
3. Framework preset: **Other**. No build command, no output directory.
4. Deploy. Vercel serves HTTPS, so camera/mic/sensor work on the gate
   tablet. Open the live URL on the tablet and allow camera +
   microphone, then tap **🎙️ Enable hands-free voice** once.

## Honest production limits

This build is a **single-device demo database**: flats, visits, photos
and PIN hashes live in the browser's `localStorage`, video clips in
**IndexedDB**, all on the gate device. That means:

- **OTP is demo-delivered** (in-app Demo SMS inbox), not real SMS.
  Anyone holding the tablet can read the OTP, so this proves the flow,
  not phone ownership, until MSG91/Twilio is connected server-side.
- Resident approvals/OTP login work only in the same browser profile
  (e.g. a second tab), not on the resident's own phone.
- Clearing browser data deletes all records and clips; storage is
  limited (video especially — check Admin → 🎥 Video Clips usage).
- PINs are hashed, but anyone with the unlocked device can open
  browser storage. This is not real server-side authentication.
- The motion sensor can false-trigger (shadows, fans, headlights) or
  miss a very still person; tune sensitivity and test on the real
  tablet. It does not recognise who a person is.
- The app stores the ID-card photo; it does not read the card or
  verify it is genuine.

**Going to production** needs a small backend: Postgres (e.g. Neon /
Supabase) for flats/visits/passes/clip metadata, server-side auth with
hashed passwords and signed sessions, MSG91/Twilio for real OTP SMS
(OTP stored hashed server-side, rate-limited), object storage
(S3/Cloudinary) for photos, audio and video clips with signed URLs,
and push/SMS/WhatsApp notifications for owner permission. Placeholder
environment variables are in `.env.example` — never commit real
secrets.
