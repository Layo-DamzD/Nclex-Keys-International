/**
 * Enquiry controller — server-side WhatsApp enquiry verification.
 * ----------------------------------------------------------------
 * Flow (the anti-fraud counterpart of the editable WhatsApp message):
 *   1. Student clicks "Ask on WhatsApp" on the pricing step (signup/renewal).
 *   2. Client POSTs { package, channel, detected_country } here.
 *   3. Server re-resolves the country the SAME way /quote does
 *      (Vercel-Edge CF-IPCountry → client ipinfo → server ipinfo/CF fallback)
 *      and locks package + bucket + price into a new Enquiry record
 *      with a unique enquiry ID (NK-YYYYMMDD-NNN).
 *   4. Client opens wa.me with a prefilled message that includes the ID.
 *   5. Admin pastes the ID into the Enquiries dashboard and sees the
 *      original, server-locked details — even if the student edited
 *      the country/price in the WhatsApp message.
 *
 * Privacy: raw IP is never stored (only a salted hash). No name/email
 * is collected — this is a pre-signup enquiry.
 */

const crypto = require('crypto');
const Enquiry = require('../models/Enquiry');
const { PACKAGES, BUCKETS, isValidPackage, getPrice, formatPrice } = require('../config/pricing');
const { mapCountryToBucket } = require('../config/countryBuckets');
const { resolveCountry } = require('./paymentController');

// ── Simple in-memory rate limit: 10 enquiries / hour / IP hash ──
const _rateMap = new Map(); // ipHash -> [timestamps]
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000;

function getIpHash(req) {
  const xff = req.headers['x-forwarded-for'];
  const ip = (xff ? String(xff).split(',')[0].trim() : null)
    || req.socket?.remoteAddress
    || '';
  if (!ip) return '';
  const salt = process.env.ENQUIRY_IP_SALT || 'nki-enquiry-salt';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 16);
}

function isRateLimited(ipHash) {
  if (!ipHash) return false;
  const now = Date.now();
  const hits = (_rateMap.get(ipHash) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (hits.length >= RATE_LIMIT) {
    _rateMap.set(ipHash, hits);
    return true;
  }
  hits.push(now);
  _rateMap.set(ipHash, hits);
  // Periodic cleanup so the map can't grow unbounded
  if (_rateMap.size > 5000) {
    for (const [key, list] of _rateMap) {
      if (!list.some((ts) => now - ts < RATE_WINDOW_MS)) _rateMap.delete(key);
    }
  }
  return false;
}

// ── Enquiry ID: NK-YYYYMMDD-NNN (daily sequence, unique) ──
async function generateEnquiryId() {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0')
  ].join('');
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // count today's + 1; on a unique-index race, retry with the next sequence
  for (let attempt = 0; attempt < 5; attempt++) {
    const count = await Enquiry.countDocuments({ createdAt: { $gte: dayStart } });
    const seq = String(count + 1 + attempt).padStart(3, '0');
    const candidate = `NK-${datePart}-${seq}`;
    const exists = await Enquiry.findOne({ enquiryId: candidate }).lean();
    if (!exists) return candidate;
  }
  // Fallback with a random suffix (still unique, still verifiable)
  return `NK-${datePart}-${Date.now().toString().slice(-5)}`;
}

// ── POST /api/enquiries (public) ──
exports.createEnquiry = async (req, res) => {
  try {
    const pkg = String(req.body?.package || '');
    const channel = ['signup', 'renewal'].includes(req.body?.channel) ? req.body.channel : 'signup';
    const clientCountry = req.body?.detected_country; // browser ipinfo.io result (same as /quote)

    if (!isValidPackage(pkg)) {
      return res.status(400).json({
        message: `Invalid package. Valid: ${Object.keys(PACKAGES).join(', ')}`
      });
    }

    const ipHash = getIpHash(req);
    if (isRateLimited(ipHash)) {
      return res.status(429).json({ message: 'Too many enquiries. Please try again later.' });
    }

    // Resolve the country exactly like /quote does — NEVER from the
    // user-selected country dropdown. Fail-closed to 'dollar' bucket.
    const { country: ipCountry, source: ipSource } = await resolveCountry(req, clientCountry);
    const bucket = ipCountry ? mapCountryToBucket(ipCountry) : 'dollar';
    const price = getPrice(bucket, pkg);
    const enquiryId = await generateEnquiryId();

    const enquiry = await Enquiry.create({
      enquiryId,
      channel,
      package: pkg,
      packageLabel: PACKAGES[pkg].label,
      bucket,
      bucketLabel: BUCKETS[bucket].label,
      country: ipCountry || null,
      countrySource: ipSource,
      amount: price.amount,
      currency: price.currency,
      formattedPrice: formatPrice(price),
      ipHash
    });

    res.status(201).json({
      enquiryId: enquiry.enquiryId,
      channel: enquiry.channel,
      package: enquiry.package,
      packageLabel: enquiry.packageLabel,
      bucket: enquiry.bucket,
      bucketLabel: enquiry.bucketLabel,
      country: enquiry.country,
      countrySource: enquiry.countrySource,
      amount: enquiry.amount,
      currency: enquiry.currency,
      formattedPrice: enquiry.formattedPrice,
      createdAt: enquiry.createdAt
    });
  } catch (error) {
    console.error('[Enquiry] create failed:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── GET /api/admin/enquiries (list, paginated, filterable) ──
exports.listEnquiries = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const status = ['open', 'contacted', 'converted', 'expired'].includes(req.query.status)
      ? req.query.status
      : null;
    const search = String(req.query.search || '').trim();

    const query = {};
    if (status) query.status = status;
    if (search) {
      // Enquiry ID search is case-insensitive on the user-visible ID format
      query.enquiryId = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const [items, total] = await Promise.all([
      Enquiry.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments(query)
    ]);

    res.status(200).json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    console.error('[Enquiry] list failed:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── GET /api/admin/enquiries/:enquiryId (verify original details) ──
exports.getEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findOne({ enquiryId: String(req.params.enquiryId).trim() }).lean();
    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry ID not found. Check that it matches the WhatsApp message exactly (e.g. NK-20261202-001).' });
    }
    res.status(200).json(enquiry);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PATCH /api/admin/enquiries/:enquiryId (status / notes) ──
exports.updateEnquiry = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const update = {};
    if (status !== undefined) {
      if (!['open', 'contacted', 'converted', 'expired'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      update.status = status;
    }
    if (notes !== undefined) {
      update.notes = String(notes).slice(0, 2000);
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: 'Nothing to update' });
    }

    const enquiry = await Enquiry.findOneAndUpdate(
      { enquiryId: String(req.params.enquiryId).trim() },
      { $set: update },
      { new: true }
    ).lean();
    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }
    res.status(200).json(enquiry);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
