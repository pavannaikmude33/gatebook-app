# GateBook — Smart Apartment Gate

A unique apartment gate visitor app built around a different idea:
**a person arrives and the gate itself starts talking** — it
automatically captures a **clear photo**, asks by voice whether they
want to come inside, go outside, or are an apartment owner, listens to
the answers, verifies a **mobile OTP**, submits the details
automatically, asks the flat owner for permission, announces
**"Permission granted. Thank you, &lt;name&gt;. Accepted. Please go
inside."** and issues an **entry pass**. **Outing** permission is
granted only when the person's **name + last 4 mobile digits** match
their inside entry record. **No video recording** — the
camera is used only for person detection, photo/ID capture and QR scan.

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

1. **Clear capture first** — the sensor detects the person (~1s
   sustained) and **automatically captures the person's photo clearly
   before asking anything** (no video recording): the camera is
   requested at 1280×720, frames are sampled for sharpness/brightness
   (blurry or dark frames are rejected), the best frame is saved as a
   good-quality JPEG and shown large with a spoken **"Photo captured
   clearly"**, and the entry draft is saved with the photo and
   timestamp. If the frame is unclear/dark it says *"Please look at
   the camera and stay still"* / *"face the light"* and auto-retakes
   up to 3 times, then offers manual capture/upload fallback. Only after capture (or the fallback) does
   it ask the remaining details. If the person leaves before capture
   completes, an **abandoned** attempt is saved and it returns to
   watching — no entry is granted.
2. **The app asks first, by voice:** *"Do you want to come inside the
   apartment, go outside, or are you an apartment owner? You can also
   say delivery partner or service."* (Telugu: *"మీరు అపార్ట్‌మెంట్
   లోపలికి రావాలనుకుంటున్నారా, బయటకు వెళ్ళాలనుకుంటున్నారా, లేదా మీరు
   ఈ అపార్ట్‌మెంట్ ఓనరా?"*) Big option cards mirror the question for
   touch fallback. English, Telugu-roman and Telugu script answers
   are understood. An unclear answer repeats the question once, then
   offers touch/type.
3. **Branch by answer:**
   - **Visitor coming in** — asks in exact order: **1) name,
     2) which room/flat they are going to, 3) purpose/reason why they
     came, 4) category confirmation** (visitor / delivery partner /
     service / cab — a delivery-sounding reason is hinted
     automatically), **5) mobile number, 6) mobile OTP** (6-digit,
     5-minute expiry, 3 attempts, 30s resend cooldown; spoken or
     typed digits). **Demo honesty:** this static build sends **no
     real SMS** — the OTP appears in a clearly labelled **DEMO SMS
     inbox** on the gate screen; real SMS needs a server provider
     (MSG91/Twilio). If OTP verification fails/locks, entry is **not
     granted** and the attempt is logged as denied. After OTP, ID-card
     photo if required, details **submit automatically**, then
     **flat-owner permission**. On approval it announces **"Permission
     granted. Thank you, &lt;name&gt;. Accepted. Please go inside."**
     (e.g. *"Permission granted. Thank you, Pawan."*) and issues the
     **QR entry pass**; if permission is not given it announces
     **"Declined. Your permission is rejected."** Admin can turn the
     OTP requirement off in Settings (default **ON**).
   - **Flat owner coming in** — asks name and flat number, verifies
     resident **PIN** by voice, logs a resident entry and shows their
     entry pass
     (`category=flat-owner`, `direction=in`), welcomes them by voice.
     No owner-permission step.
   - **Going out (outing)** — asks *"visitor or flat owner?"* A
     visitor must say their **full name** and the **last 4 digits of
     their mobile number**. Outing permission is given **only if the
     name matches (case-insensitive, reasonable fuzzy/partial) AND
     the last 4 digits match the same inside entry record**:
     *"Permission granted for outing. Thank you, &lt;name&gt;."* —
     the entry is closed, duration is announced/saved, and the pass
     is marked exited. If name/number do not match, it announces
     **"Permission denied for outing. Name or mobile number does not
     match."**, the person stays marked inside, the denied attempt
     (photo, given name, given last-4, time, transcript) is logged
     for admin (History → *Outing denied*), and they may retry up to
     3 times before being directed to security/admin help. Showing
     the **QR entry pass** to the camera remains an alternative exit
     (verification method is recorded). Flat owners verify by
     resident PIN, or name + last-4 matching their registered phone.
   - **Delivery partner / service** — name, room/flat, reason or
     company, category confirmation, mobile number, **automatic
     submit**, **mandatory flat-owner permission**, QR entry pass.
4. **All data is maintained** on every record: category
   (visitor/flat-owner/delivery/service), direction (in/out), captured
   photo, ID photo, the **full voice Q&A
   transcript** with timestamps, name, phone, flat/room, reason,
   approval result, entry-pass status, entry/exit timestamps and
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
question wait time, greeting text and language. Spoken phone/flat/PIN
digits are understood as digits or number words in English and Telugu.

Speech recognition quality varies with accent, noise and internet;
test with real people on the actual gate tablet. Entry depends on
**mobile OTP verification** (demo-delivered, see above) **and**
flat-owner permission; outing depends on the **name + last-4 mobile
match** rule.

## Manual entry flow (tap mode)

1. **Capture first, then mode/details** — tapping a mode tile
   (Visitor, Delivery, Cab/Vehicle, Service Staff, Resident In/Out)
   opens the camera and auto-captures the person's photo first
   (best frame, "Photo captured" announcement, up to 3 retries with
   *"Please look at the camera"*, then manual capture/upload or
   continue-without-photo fallback). Only after capture are details
   asked. The draft record is saved with the photo from the start.
   A guest-pass strip accepts a 6-digit code from a flat owner —
   that counts as **owner pre-approval** (labelled as such), and
   still captures a clear photo, phone and mobile OTP.
2. **One-sentence voice entry** — tap the mic and say e.g. *"My name is
   Ravi, going to flat 402, phone 9876543210, came to deliver a parcel"*
   (English or Telugu-roman style). Speech recognition (`en-IN` /
   `te-IN`) plus a typed box; name, flat, phone, vehicle number and
   reason keywords are parsed into editable fields for correction.
3. **Details + mobile OTP + automatic submit** — fields in order:
   name, room/flat, purpose/reason, category (visitor / delivery
   partner / service / cab / flat owner), mobile number, then the
   **mobile OTP** step (DEMO SMS inbox in this build — no real SMS;
   6-digit, 5-min expiry, 3 attempts, resend after 30s). After OTP
   verification, an ID-card photo (admin setting; default ON for
   Visitor/Service, OFF for Delivery/Cab, Aadhaar masking warning)
   is captured when required, then submission happens automatically.
   Photos are captured at up to 1280×720 and saved as good-quality
   JPEGs in the browser.
4. **Mandatory flat-owner permission** — whoever comes (visitor,
   delivery, cab, service — every non-resident mode), entry is granted
   **only if the flat owner approves**. There are no bypasses: the
   approval setting is locked always-on, delivery auto-approve was
   removed, and if the owner does not respond within the timeout
   (admin setting, default 120s) the entry is **declined** — there is
   no auto-allow. If the flat has no owner registered or the owner is
   unreachable, the entry waits and then declines; it never
   auto-grants. The only exceptions, both clearly labelled: a
   **guest pass created by the owner** counts as owner pre-approval,
   and a **flat owner entering their own flat** verifies by resident PIN
   (no self-approval). Blocked numbers are denied even with a guest
   pass. By default only the flat owner can approve; an admin setting
   ("Admin can approve if flat owner is unavailable", default OFF)
   can allow admin approval, recorded as `approver = admin`.
   Announcements are exact, spoken and on screen:
   - Approved: **"Permission granted. Thank you, &lt;name&gt;.
     Accepted. Please go inside."**
     (Telugu: "అంగీకరించబడింది. లోపలికి వెళ్ళండి.") then the QR pass.
   - Declined / no permission / timeout / Do Not Disturb / blocked:
     **"Declined. Your permission is rejected."**
     (Telugu: "తిరస్కరించబడింది. మీ అనుమతి నిరాకరించబడింది.")
     with the reason shown smaller underneath.
   - Waiting: **"Please wait. Asking flat owner permission."**
5. **Inside-time maintenance** — on grant, the entry timestamp is
   saved. **Inside Now** shows a live ticking duration per person
   (`HH:MM:SS`, updating every second, always computed from the saved
   timestamp so it survives reload), entry time, flat, category and
   overstay highlight. The resident view lists who is currently
   inside their flat with live duration; the admin dashboard shows
   the inside count, the longest-inside person, and everyone inside
   sorted by duration. On exit (QR / code / voice / admin mark-exit,
   with optional actual-exit-time edit) the exit timestamp and total
   duration are saved permanently, the exit screen shows entry time,
   exit time and total duration, and the app announces *"Thank you.
   You were inside for X hours Y minutes."* History, record modal,
   CSV (duration + duration minutes + approver) and reports
   (average stay, longest stay) all use the same saved timestamps;
   people who never exit stay "inside" with a growing duration and
   overstay warning.
6. **QR entry pass + outing check** — on grant, a prominent
   entry-pass card shows photo, name, flat, reason, phone,
   **Mobile OTP verified** badge, entry time, big pass code, QR
   (encoding code/name/flat/entry time) and pass status
   (**active** while inside). The pass can be **downloaded as a PNG
   image** or **printed**. It is valid for this entry only. **Outing**
   requires **name + last 4 mobile digits matching the inside
   record** (voice or touch); QR-pass scan / typed pass code is an
   alternative. The exit verification method is recorded on the
   record and in CSV, and denied outing attempts are listed in
   Admin → History (*Outing denied* filter). Guest passes created by
   the owner show **active / used / expired** status in the resident
   view.

## Gate sensor — person detection + photo capture only

The gate home screen has a **gate sensor camera** panel. It is a
camera-motion sensor (a "virtual PIR"): frame differencing detects
motion, and the browser FaceDetector API confirms a face when
available. **There is no video recording** — the camera is used only
to detect a person, capture their photo, capture an ID photo, and
scan QR passes. The voice conversation transcript is the record.

State machine: `idle → detected → present → cooldown → idle`

- **Idle (no person):** screen shows "Sensor watching — photo
  capture only, no video recording" with a live motion meter.
- **Person comes:** motion/face sustained ~1 second captures the
  person's photo automatically and starts the voice flow.
- **Person leaves:** after no person/motion for the admin-set
  seconds (default 10s) it returns to watching and re-arms.
- **Settings (Admin → Settings):** sensor on/off, sensitivity
  (Low/Medium/High), person-left/re-arm seconds.

### Real PIR sensor option

A physical PIR sensor (e.g. HC-SR501 with an ESP32) can drive the same
detection state machine through the bridge exposed in `app.js`:

```js
window.GateBookSensor.personDetected("pir");   // one trigger pulse
window.GateBookSensor.setPersonPresent(true);  // held presence signal
window.GateBookSensor.setPersonPresent(false);
window.GateBookSensor.state();                 // idle/detected/present/cooldown
```

It triggers photo capture + the voice flow, never video recording.
Wire the PIR output to the ESP32, then either (a) serve a tiny bridge
page from the ESP32 that calls these functions via Web Bluetooth /
Web Serial from the gate tablet, or (b) in production, have the ESP32
POST to your server, which pushes the event to the gate screen. The
camera-motion sensor works with no extra hardware; the PIR adds
reliability in low light.

## Other screens

- **Inside Now** — everyone currently inside with photo, flat, entry
  time, live ticking `HH:MM:SS` duration (from saved timestamps),
  overstay highlight past the admin limit (default 8h), search, and
  mark-exit (with optional actual-exit-time edit).
- **Resident** — flat + PIN login, waiting permission requests with
  visitor photo/details, permission preference (Do Not Disturb;
  approval itself is mandatory and cannot be switched off),
  who is currently inside their flat with live duration, today's
  visitors, one-time guest pass codes
  (today / 3 / 7 days).
- **Admin** — first-run setup creates the admin PIN (no demo
  credentials anywhere in the UI; stored hashed). Dashboard stats,
  flats CRUD with PIN generation/reset, visitor history with filters
  and CSV export (including entry-pass status), full
  visitor record (ID card is admin-only), blocked numbers, settings (hands-free
  auto-voice, question wait, greeting text,
  mobile-OTP toggle (default on), owner-permission timeout (timeout always declines),
  admin-can-approve toggle (default off), sensor detection, ID rules,
  overstay, language), reports (visitors per day 7/30 days,
  arrival hours, top flats, reasons, average + longest stay), and full data
  reset.
- **Privacy** — no video recording. ID-card photos auto-delete
  after 30 days.
  English/Telugu toggle covers the main gate screens.

## Run locally

Camera, microphone and sensor need a secure context:
`https://` or `http://localhost`.

```bash
cd gatebook
python3 -m http.server 8000
# open http://localhost:8000
```

First run: open **Admin**, create your admin PIN, then in
Admin → Flats reset the resident PINs for the sample flats
(101, 202, 402), add resident phone numbers (for owner outing name+last-4 check), or
add your real flats. Share each resident PIN privately —
it is shown only once. On the gate screen, tap **🎙️ Enable hands-free voice** (one time)
and allow camera + microphone; walk in front of the camera — your
photo is captured automatically and GateBook starts asking by voice.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, **Add New → Project** and import the repository.
3. Framework preset: **Other**. No build command, no output directory.
4. Deploy. Vercel serves HTTPS, so camera/mic/sensor work on the gate
   tablet. Open the live URL on the tablet and allow camera +
   microphone, then tap **🎙️ Enable hands-free voice** once.

## Honest production limits

This build is a **single-device demo database**: flats, visits, photos
and PIN hashes live in the browser's `localStorage` on the gate
device. That means:

- Resident approvals work only in the same browser profile
  (e.g. a second tab), not on the resident's own phone.
- Clearing browser data deletes all records; storage is limited.
- PINs are hashed, but anyone with the unlocked device can open
  browser storage. This is not real server-side authentication.
- The motion sensor can false-trigger (shadows, fans, headlights) or
  miss a very still person; tune sensitivity and test on the real
  tablet. It does not recognise who a person is.
- The app stores the ID-card photo; it does not read the card or
  verify it is genuine.

**Going to production** needs a small backend: Postgres (e.g. Neon /
Supabase) for flats/visits/passes, server-side auth with
hashed passwords and signed sessions, object storage
(S3/Cloudinary) for photos with signed URLs,
and push/WhatsApp notifications for owner permission. Placeholder
environment variables are in `.env.example` — never commit real
secrets.

> **Mobile OTP honesty:** OTP is verified in the browser in this
> demo build and shown in a labelled **DEMO SMS inbox** — **no real
> SMS is sent**, so it does not yet prove phone ownership. Production
> must generate/verify OTPs on a server and send them via MSG91/Twilio
> (see `.env.example` placeholders).
