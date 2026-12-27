# GateBook v2 — Smart Apartment Gate

Fresh build. Static site (HTML/CSS/vanilla JS), no build step, no CDN
dependencies — deploy the folder as-is on Vercel.

**Live target:** https://gatebook-app.vercel.app
**Repo:** pavannaikmude33/gatebook-app

## Flow (hands-free first)

1. **Enable hands-free gate** — one tap (browser needs a gesture for
   camera/mic/speaker). After that the camera watches automatically.
   **No video recording anywhere** — camera is only for person
   detection, photo capture and pass scan.
2. **Person visible = photo ventane.** Motion/face detection triggers
   immediately on first sight (max ~500 ms sustained). A clear photo is
   captured *before any question*: brightness/sharpness are checked,
   blurry/dark frames get a voice prompt ("Please look at the camera
   and stay still") and automatic retake up to 3 times, best frame
   kept, shown large, "Photo captured clearly."
3. Voice asks **"Come in? Flat owner? Outing?"** (delivery/service/cab
   are coming-in categories). English + Telugu toggle. Every question
   also has tap options and a type box fallback.
4. Coming in, exact order: **name → which flat/room → purpose →
   mobile number → mobile OTP** (6-digit, 5-min expiry, 3 attempts,
   30 s resend cooldown).
5. OTP verified → automatic submit → **mandatory flat-owner approval**
   for every non-resident. No auto-allow; timeout = declined. The
   resident approval screen shows photo, name, flat, purpose, mobile
   and the OTP-verified badge.
6. Approved: **"Permission granted. Thank you, &lt;Name&gt;. Accepted.
   Please go inside."** + entry pass (photo, name, flat, entry time,
   pass code + locally drawn code pattern, download/print).
   Declined/timeout/OTP-failed/blocked: **"Declined. Your permission
   is rejected."** with a reason.
7. **Flat owner** coming in: name → flat → resident PIN (set by
   admin, hashed, never shown) → welcome home, entry saved.
8. **Outing:** name + last 4 mobile digits (voice/tap/type; pass-code
   entry/scan as alternative). Permission **only** if name AND last-4
   match the same inside record. Match: "Permission granted for
   outing. Thank you, &lt;Name&gt;." + inside duration. Mismatch:
   denied, person stays marked inside, attempt logged in admin
   history as **Outing denied** with photo/time/given name+last4.
9. **Inside now** list with live ticking duration, entry/exit times,
   total duration in history, overstay highlight.
10. **Admin:** first-run PIN setup (hashed, no demo credentials
    anywhere), flats/residents + resident PINs, all visits/history
    with photo, search/filter (status/date/flat), waiting approvals,
    blocked numbers, settings (approval timeout, OTP on/off default
    ON, sensor sensitivity, language, overstay, ID-photo optional),
    CSV export, stats.
11. **Resident:** PIN login per flat, waiting approvals
    approve/decline, today's visitors, one-time guest pass code
    (owner pre-approval), DND toggle.
12. **Manual fallback** cards (Visitor/Delivery/Service/Cab/Flat
    Owner/Outing) with the same photo-first → details → OTP →
    approval order, plus photo upload fallback.

## Demo limits (honest)

- **OTP is DEMO:** shown in a clearly labelled "DEMO SMS" box on the
  gate screen. No real SMS is sent. Real SMS needs a server provider
  — **MSG91 or Twilio** — with keys kept server-side.
- **Data is single-device:** localStorage key `gatebook_v2_db` in this
  browser only. Resident approval works in the same browser profile
  (another tab/device will not see it). Sample flats 101/202/402 are
  seeded with **no PINs** — admin sets resident PINs.
- PIN hashing in the browser is demo-grade, not server auth.
- Photos auto-delete after 30 days. ID-card photo is an optional
  admin setting, default off (face photo is mandatory).
- OTP digits are never written to transcript/history.

## Test on a real gate tablet

1. Open the live link in **Chrome** (HTTPS required for camera/mic).
2. Tap **Enable hands-free gate**, allow camera + microphone.
3. Walk in front of the camera — photo should capture immediately,
   then the voice questions start. Answer by voice, tap, or type.
4. First set up Admin PIN → add flats/resident PINs; resident approves
   from the Resident view (same device demo) or a second tab.
5. Test outing with the same name + last 4 digits, then with a wrong
   name/number to see the denial logged in Admin → History.

## Production next steps

- Backend + Postgres (visits, flats, approvals across devices)
- Server auth for admin/resident (replace browser PIN hashes)
- MSG91/Twilio SMS OTP from the server (keys in env vars, see
  `.env.example` — never commit real secrets)
- Object storage for photos with signed URLs + retention policy
- Push notifications to flat owners for approval requests
- Optional real PIR sensor (ESP32 + HC-SR501) via
  `window.GateBookSensor.personDetected()`

## Deploy notes

Static files only: `index.html`, `styles.css`, `app.js`,
`vercel.json`, `README.md`, `.env.example`, `.gitignore`.
Push to `main` on pavannaikmude33/gatebook-app → Vercel auto-deploys.
