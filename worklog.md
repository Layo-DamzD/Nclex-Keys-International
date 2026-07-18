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

---
Task ID: 5
Agent: Main Agent
Task: Redesign landing page — remove video, reorder sections, add Brainiacs + Passers slideshows, preload all images

Work Log:
- Read all relevant existing code:
  * `client/src/pages/Home.jsx` — fetched 'home' config, rendered sections in order ['hero', 'stats', 'program', 'testimonials']
  * `client/src/components/Hero.jsx` — had video iframe rendering (YouTube embed)
  * `client/src/components/Testimonials.jsx` — existing Bootstrap carousel for passers, 5s fixed interval
  * `client/src/components/BrainiacSection.jsx` — grid layout for /brainiac page (not a slideshow)
  * `client/src/pages/Brainiac.jsx` — separate page at /brainiac, manages 'brainiac' config
  * `client/src/hooks/useLandingPageContent.js` — fetches landing page config
  * `server/controllers/landingPageController.js` — serves default config

- Removed video space from Hero.jsx:
  * All `<iframe>` video rendering code removed
  * Hero now forces `videoUrl = ''` at render time so old admin configs can't resurrect video
  * Replaced video fallback with a tasteful gradient panel: nurse icon + "Your NCLEX success story starts here."

- Created `client/src/components/BrainiacsSlideshow.jsx` (NEW):
  * Auto-advancing slideshow, 5 seconds per slide (per user spec)
  * Title slide always first: "Meet NCLEX KEYS Super Team"
  * Each tutor becomes its own slide (image + role + name + bio)
  * Reads from `useLandingPageContent('brainiac')` config
  * Manual nav: prev/next buttons, indicator dots, keyboard arrow keys, hover-to-pause
  * Responsive: stacks vertically on mobile, side-by-side on desktop
  * Until user sends Brainiacs content, only the title slide shows

- Created `client/src/components/PassersSlideshow.jsx` (NEW):
  * Replaces the old Testimonials section on the home page
  * Variable timing per slide based on content type (per user spec):
    - image only → 3 seconds
    - text only → 6 seconds
    - image + text → 7 seconds
  * Reads from `sections.testimonials.items` (same data shape as before, so admin keeps managing content via LandingPageStudio — no admin-side changes needed)
  * Manual nav: prev/next buttons, indicator dots, keyboard arrows, hover-to-pause
  * Preloads all slide images on mount so advancing doesn't show broken slides
  * Returns null if no passers yet (section hidden until admin adds content)

- Created `client/src/utils/preloadLandingImages.js` (NEW):
  * Aggressively preloads EVERY image on the landing page on mount
  * Collects image URLs from: hero, program cards, footer logo, testimonials/passers, brainiac tutors
  * Defensive deep-scan catches images stored in unusual places (any string matching image extensions or /api/uploads/)
  * Resolves each URL through `resolveMediaCandidates` (handles /api/uploads/, relative, absolute, data: URLs)
  * Creates `new Image()` for each — browser caches them, instant display when used in `<img>` later

- Updated `client/src/pages/Home.jsx`:
  * New section order: brainiacs → hero → passers → stats → program (per user spec)
  * Removed old Testimonials section (replaced by PassersSlideshow under hero)
  * Now fetches BOTH 'home' and 'brainiac' configs in parallel
  * Wires up preloadLandingImages on mount AND on every config change
  * Updated FallbackContent to include new slideshows

- Updated `client/src/hooks/useLandingPageContent.js`:
  * Fallback sectionOrder updated to match new layout
  * Added `videoUrl: ''` to fallback hero config

- Updated `server/controllers/landingPageController.js`:
  * Default sectionOrder updated to ['brainiacs', 'hero', 'testimonials', 'stats', 'program']
  * Removed the default YouTube videoUrl from hero config

- Verified:
  * `npx eslint` on all 6 modified/new client files — 0 errors, 0 warnings
  * `npx vite build` — succeeded (5.08s, 237 modules — 3 new modules added)
  * `node -c` on server file — no syntax errors
  * All cross-file imports/exports verified

- Committed as aee3d484 and pushed to origin/main. Vercel will auto-deploy.

Stage Summary:
- 7 files changed (3 new, 4 modified):
  * NEW: client/src/components/BrainiacsSlideshow.jsx
  * NEW: client/src/components/PassersSlideshow.jsx
  * NEW: client/src/utils/preloadLandingImages.js
  * MODIFIED: client/src/components/Hero.jsx (removed video)
  * MODIFIED: client/src/pages/Home.jsx (new section order + preloading)
  * MODIFIED: client/src/hooks/useLandingPageContent.js (fallback config)
  * MODIFIED: server/controllers/landingPageController.js (default config)

- Public landing page now shows:
  1. BrainiacsSlideshow (BEFORE story) — 5s/slide, starting with "Meet NCLEX KEYS Super Team"
  2. Hero (story) — no video, text + optional image
  3. PassersSlideshow (directly under story) — variable timing 3s/6s/7s
  4. Stats
  5. Program

- Existing Testimonials.jsx component untouched (still used by admin LandingPageStudio preview)
- Existing BrainiacSection.jsx component untouched (still used by /brainiac page + admin preview)
- Admin keeps managing content via LandingPageStudio — no admin-side changes needed
- When user sends Brainiacs content, they just add tutors via the brainiac admin editor and they'll automatically appear as slides on the landing page
