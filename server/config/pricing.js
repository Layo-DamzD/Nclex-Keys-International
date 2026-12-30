/**
 * Pricing matrix — IP-locked pricing for Nursing Exam Keys student signup.
 * ----------------------------------------------------------------
 * Buckets (4):
 *   - nigeria       → pays in NGN (₦30,000 / ₦60,000)
 *   - other_africa  → pays in USD ($50 / $80)
 *   - europe        → pays in GBP (£35 / £60)
 *   - dollar        → pays in USD ($60 / $100)  ← DEFAULT for everything else
 *
 * Buckets are resolved from the user's IP-detected country (CF-IPCountry
 * header, fallback to ipinfo.io), NEVER from the user-selected country
 * dropdown (which is purely cosmetic / for account data only).
 *
 * Packages (2):
 *   - general           → "General Class"
 *   - general_plus_one  → "General Class + One" (30-day access + 1 retake)
 *
 * Subscription duration:
 *   30 days for both packages (configurable below).
 */

const PACKAGES = {
  general: {
    label: 'General Class',
    description: '30-day access to all Nursing Exam Keys learning materials, practice tests, and study resources.'
  },
  general_plus_one: {
    label: 'General Class Plus a Personal Tutor',
    description: '30-day access + a dedicated personal tutor for one-on-one guidance throughout your subscription.'
  }
};

const BUCKETS = {
  nigeria:       { label: 'Nigeria',         currency: 'NGN' },
  other_africa:  { label: 'Other Africa',    currency: 'USD' },
  europe:        { label: 'Europe',          currency: 'GBP' },
  dollar:        { label: 'Rest of World',   currency: 'USD' }
};

const PRICE_MATRIX = {
  nigeria:       { general: { amount: 30000, currency: 'NGN' }, general_plus_one: { amount: 60000, currency: 'NGN' } },
  other_africa:  { general: { amount: 50,    currency: 'USD' }, general_plus_one: { amount: 80,    currency: 'USD' } },
  europe:        { general: { amount: 35,    currency: 'GBP' }, general_plus_one: { amount: 60,    currency: 'GBP' } },
  dollar:        { general: { amount: 60,    currency: 'USD' }, general_plus_one: { amount: 100,   currency: 'USD' } }
};

const SUBSCRIPTION_DURATION_DAYS = 30;
const OTP_EXPIRY_MINUTES = 30;

function isValidPackage(pkg) {
  return Object.prototype.hasOwnProperty.call(PACKAGES, pkg);
}

function isValidBucket(bucket) {
  return Object.prototype.hasOwnProperty.call(BUCKETS, bucket);
}

function getPrice(bucket, pkg) {
  if (!isValidBucket(bucket)) {
    throw new Error(`Invalid bucket: "${bucket}"`);
  }
  if (!isValidPackage(pkg)) {
    throw new Error(`Invalid package: "${pkg}"`);
  }
  return PRICE_MATRIX[bucket][pkg];
}

function formatPrice({ amount, currency }) {
  const symbol = currency === 'NGN' ? '₦' :
                  currency === 'GBP' ? '£' : // Europe tier bills in GBP
                  currency === 'EUR' ? '€' : // legacy — a brief EUR switch left some records in EUR
                  currency === 'USD' ? '$' : '';
  const formatted = Number(amount).toLocaleString('en-US');
  return `${symbol}${formatted} ${currency}`;
}

module.exports = {
  PACKAGES,
  BUCKETS,
  PRICE_MATRIX,
  SUBSCRIPTION_DURATION_DAYS,
  OTP_EXPIRY_MINUTES,
  isValidPackage,
  isValidBucket,
  getPrice,
  formatPrice
};
