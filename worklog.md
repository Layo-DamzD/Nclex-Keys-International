---
Task ID: 3
Agent: Main Agent
Task: Add {{image_url}} embedding support in rationale boxes

Work Log:
- Created shared utility component `client/src/utils/RationaleContent.jsx`
- Component parses `{{url}}` tokens in rationale text and renders inline images
- Images auto-resolve relative/absolute URLs with fallback to window.origin
- Click-to-enlarge overlay for viewing images fullscreen
- Error state shows "[Image failed to load]" if URL is broken
- Updated 3 files to use RationaleContent:
  - `TestReviewExamView.jsx` - post-exam review rationale display
  - `TestSession.jsx` - tutor mode rationale display (during exam)
  - `ManageQuestions.jsx` - admin preview modal (both test-like preview + merge modal)
- Resolved merge conflict with remote (remote had new test-like preview feature)
- Build passed, pushed to main

Stage Summary:
- Created: `client/src/utils/RationaleContent.jsx` - reusable rationale renderer with {{url}} support
- Syntax: Write `{{https://example.com/image.png}}` inside rationale text to embed images
- Supports multiple images per rationale, click-to-enlarge, error handling
- Pushed as commit f1174f92 to main

---
Task ID: 4
Agent: Main Agent
Task: Email student automatically when new-device face verification fails 3 times (lockout notification)

Context:
- User clarification: this email is for when a student tries to log in on a NEW
  DEVICE and fails the new-device face verification 3 times — NOT for password
  failures (that lockout email already existed).
- User asked to build it even though proctoring is currently disabled, because
  the new-device face verification flow itself is independent of proctoring and
  still kicks in for any student who has a face descriptor enrolled.

Work Log:
- Read existing flow:
  - `client/src/components/NewDeviceFaceVerify.jsx` — modal shown when login
    response has `requiresFaceVerification: true`. Already had a 3-attempt
    client-side counter that switched `phase` to `'locked'` after 3 failures,
    but it did NOT notify anyone — the lockout was purely visual.
  - `server/controllers/authController.js#loginStudent` — returns the
    `requiresFaceVerification` flag + a temporary `token`/`faceVerifyToken`
    that the client uses to call `/api/student/face-descriptor/trust-device`.
  - `server/routes/faceDescriptorRoutes.js` — student router mounted at
    `/api/student/face-descriptor`. Already had `GET /`, `POST /trust-device`,
    `POST /` (self-enroll). No lockout-notification endpoint existed.
  - `server/services/emailService.js` — already had `sendAccountLockedEmail`
    (for password failures). No equivalent existed for face-verify lockouts.

- Added `sendNewDeviceFaceVerifyFailedEmail({ to, name, ip, userAgent, attemptedAt, resetUrl })`
  to `server/services/emailService.js`. Email content:
  * Subject: "NCLEX KEYS International - New device login attempt blocked"
  * Tells the student someone tried to log in from a new device and failed
    face verification 3 times.
  * Reassures them the login was BLOCKED — the new device was NOT given
    access, account is safe.
  * "Was this you?" section with three branches (yes / forgot password /
    not me → reset password button).
  * Includes IP, device/browser, and time of the attempt.
  * Includes safety tips + contact info.
  * Exported in `module.exports`.

- Added `POST /api/student/face-descriptor/notify-face-verify-lockout` to
  `server/routes/faceDescriptorRoutes.js`:
  * Auth: `protect` middleware (uses the temp token from login response).
  * Looks up the user, captures IP + user-agent from request.
  * Calls `sendNewDeviceFaceVerifyFailedEmail`.
  * In-memory rate limit: 1 email per user per 5 minutes (Map of userId →
    timestamp). Prevents spamming on page refresh while the locked modal is
    showing. Cooldown is cleared if the email send fails so a real retry
    can fire.
  * Returns `{ success, notified, attemptedAt }` or `{ success, notified: false,
    reason: 'cooldown_active' }` during cooldown.

- Updated `client/src/components/NewDeviceFaceVerify.jsx`:
  * Added `useEffect` + `useRef` guard that fires exactly once when `phase`
    transitions to `'locked'`.
  * Fire-and-forget POST to `/api/student/face-descriptor/notify-face-verify-lockout`
    with the temporary login token. Does NOT await — UI has already moved
    to the locked screen, and the email is a silent security notification.
  * Logs success/failure to console but never surfaces errors to the user.
  * Added imports for `useEffect` and `useRef`.

- Verified:
  * `node -c` on both server files — no syntax errors.
  * `npx eslint` on the React component — only pre-existing `distance`
    unused-var error (not from my changes; original code at line 107).
  * `npx vite build` — full client build succeeded (5.65s, 234 modules).
  * Verified emailService exports `sendNewDeviceFaceVerifyFailedEmail` as a function.
  * Verified the new route is registered on studentRouter:
    `POST /notify-face-verify-lockout`.

Stage Summary:
- 3 files modified:
  * `server/services/emailService.js` — added `sendNewDeviceFaceVerifyFailedEmail`
  * `server/routes/faceDescriptorRoutes.js` — added `POST /notify-face-verify-lockout` endpoint + in-memory rate limiter + IP/UA helpers
  * `client/src/components/NewDeviceFaceVerify.jsx` — fires the lockout notification on the 3rd failed attempt
- Behavior: When a student fails new-device face verification 3 times, the
  backend sends them an email saying "someone tried to log in to your account
  from a new device — login blocked". Email includes IP, device, time, and
  a password-reset link in case it wasn't them.
- Built to be ready when proctoring is re-enabled (currently globally disabled
  via the `PROCTORING_ENABLED = false` kill switch). The new-device face
  verification flow itself is independent of proctoring and still works for
  any student who has a face descriptor enrolled.
- Not yet committed/pushed — waiting for user confirmation before pushing.
