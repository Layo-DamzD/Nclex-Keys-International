/**
 * WhatsApp enquiry helpers — shared by StudentSignup and StudentRenewal.
 * ----------------------------------------------------------------
 * Flow: click "Ask on WhatsApp" → POST /api/enquiries (the SERVER
 * re-resolves the country exactly like /quote and locks package +
 * bucket + price into a unique Enquiry ID, NK-YYYYMMDD-NNN) → open
 * wa.me with a prefilled message that includes the ID.
 *
 * The student can still edit the prefilled WhatsApp message, but the
 * admin can verify the original, server-locked details by pasting the
 * Enquiry ID into the admin dashboard (Enquiries section).
 */

import axios from 'axios';

// Nursing Exam Keys admin message number (same as Footer / access-code help).
// v1.4.90: Boss B's own WhatsApp — 09129147988 local (the old line was not hers).
const WHATSAPP_NUMBER = '2349129147988';

// ISO 3166-1 alpha-2 → English country name ("GB" → "United Kingdom").
// Falls back to the raw code on browsers without Intl.DisplayNames.
let _regionNames = null;
try {
  _regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
} catch {
  _regionNames = null;
}

export function countryNameFromIso(iso) {
  if (!iso) return 'Not detected';
  const code = String(iso).toUpperCase();
  if (_regionNames) {
    try {
      const name = _regionNames.of(code);
      if (name && name !== code) return name;
    } catch {
      // invalid code — fall through to the raw code
    }
  }
  return code;
}

/**
 * Build the prefilled WhatsApp message. With an enquiry: country + locked
 * fee + Enquiry ID. Without (API failed): a simpler message so the student
 * can still reach the academy.
 */
export function buildEnquiryMessage(enquiry, fallbackPackageLabel) {
  if (!enquiry) {
    return [
      'Hello Nursing Exam Keys International Institute.',
      '',
      `I am interested in the ${fallbackPackageLabel || 'NCLEX preparation classes'}.`,
      '',
      'Kindly provide further information.'
    ].join('\n');
  }
  return [
    'Hello Nursing Exam Keys International Institute.',
    '',
    `I am interested in the ${enquiry.packageLabel}.`,
    '',
    `Detected country: ${countryNameFromIso(enquiry.country)}`,
    `Subscription fee: ${enquiry.formattedPrice}`,
    `Enquiry ID: ${enquiry.enquiryId}`,
    '',
    'Kindly provide further information.'
  ].join('\n');
}

/**
 * Create the server-side enquiry and open WhatsApp with the prefilled
 * message.
 *
 * The tab is captured synchronously (BEFORE the await) — browsers drop
 * the user-gesture context across network calls, so window.open after
 * a fetch is popup-blocked. We open a blank tab first, then point it
 * at wa.me when the enquiry is ready. If even that was blocked, we
 * navigate the current tab instead (always works, same behaviour on
 * mobile: opens the WhatsApp app).
 *
 * @param {object} params
 * @param {'general'|'general_plus_one'} params.package - selected package
 * @param {'signup'|'renewal'} params.channel - where the CTA was clicked
 * @param {string|null} params.detectedCountry - ISO code from browser ipinfo.io
 * @returns {Promise<{ok: boolean, enquiry: object|null, fallbackUsed: boolean}>}
 */
export async function openWhatsAppEnquiry({ package: pkg, channel, detectedCountry }) {
  const popup = window.open('', '_blank'); // capture the click gesture
  let enquiry = null;

  try {
    const res = await axios.post('/api/enquiries', {
      package: pkg,
      channel,
      detected_country: detectedCountry || undefined
    });
    enquiry = res.data;
  } catch {
    enquiry = null; // graceful fallback — WhatsApp still opens, just no ID
  }

  const fallbackLabel = pkg === 'general_plus_one'
    ? 'General Class Plus a Personal Tutor'
    : 'General Class';
  const message = buildEnquiryMessage(enquiry, fallbackLabel);
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  if (popup && !popup.closed) {
    popup.location.href = url;
  } else {
    window.location.href = url; // popup blocked → same-tab navigation
  }

  return { ok: Boolean(enquiry), enquiry, fallbackUsed: !enquiry };
}
