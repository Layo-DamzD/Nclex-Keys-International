# Tutors Arrangement (Brainiacs)

Last updated: 2026-07-25

## Tutor Roster

| # | Name              | Role        | Proposed Sender Email                      | Status                |
|---|-------------------|-------------|--------------------------------------------|-----------------------|
| 1 | Bola Oyerinde     | Super Admin | BossBola@nclexkeysintl.com                 | Pending account       |
| 2 | Dimeji            | Tutor       | CoachDimeji@nclexkeysintl.com              | Pending account       |
| 3 | Lucy              | Tutor       | CoachLucy@nclexkeysintl.com                | Pending account       |
| 4 | Favour            | Tutor       | CoachFavour@nclexkeysintl.com              | Pending account       |
| 5 | Joseph            | Tutor       | CoachJoseph@nclexkeysintl.com              | Pending account       |
| 6 | Rahmat            | Tutor       | CoachRahmat@nclexkeysintl.com              | Pending account       |
| 7 | Rita              | Tutor       | CoachRita@nclexkeysintl.com                | Pending account       |
| 8 | Flocerence        | Tutor       | CoachFlocerence@nclexkeysintl.com          | Pending account       |
| 9 | Abigail           | Tutor       | CoachAbigail@nclexkeysintl.com             | Pending account       |
| 10| Daniel            | Tutor       | CoachDaniel@nclexkeysintl.com              | Pending account       |
| 11| Sophia            | Tutor       | CoachSophia@nclexkeysintl.com              | Will send history later |

## Sender Email Convention

- **Super Admin**: `BossBola@nclexkeysintl.com` ("Boss" + first name)
- **Regular Tutors**: `Coach<FirstName>@nclexkeysintl.com` ("Coach" + first name)

### Why full first name (not just first letter)

The user originally suggested `BossB@` and `CoachJ@` (first-letter pattern), but the
roster has **3 collisions** if we use first letters only:

- `D` → Dimeji **and** Daniel
- `F` → Favour **and** Flocerence
- `R` → Rahmat **and** Rita

Using the full first name eliminates all collisions and is more personal — students
instantly see which coach emailed them.

## How it works (technical)

1. Each admin's User document gets a `senderEmail` field (e.g. `CoachDimeji@nclexkeysintl.com`).
2. When an admin sends a message / assigns a test / notifies a student, the email
   service uses the admin's `senderEmail` as the `from` address instead of the
   global `MAIL_FROM`.
3. Brevo already has DKIM verified for the entire `nclexkeysintl.com` domain, so
   **every** `@nclexkeysintl.com` address is deliverable — no per-sender verification
   needed in Brevo.
4. If an admin has no `senderEmail` set, the system falls back to the global
   `noreply@nclexkeysintl.com`.

## What we need from the user

- [ ] Confirm the naming convention (Boss<Name> / Coach<Name>) is OK
- [ ] Provide signup email addresses for each tutor (tutors can also self-signup
      and we'll auto-assign their sender email based on the first name they enter)
- [ ] Confirm Bola Oyerinde should be the super admin (replacing or alongside the
      existing oluwalayomi2011@gmail.com super admin)
