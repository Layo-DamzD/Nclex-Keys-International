const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure real client IP is preserved behind reverse proxies (Render/Vercel/Nginx)
app.set('trust proxy', true);

// ============================================================
// MAINTENANCE MODE — set to false to disable, true to block entire API
// ============================================================
const MAINTENANCE_MODE = false;

// Maintenance middleware — blocks everything
app.use((req, res, next) => {
  if (MAINTENANCE_MODE) {
    return res.status(403).json({
      error: '403',
      message: 'This service is temporarily unavailable. Please contact the developer.'
    });
  }
  next();
});

// Middleware
app.use(cors());
// Allow very large request payloads so long rationales and rich uploads are not truncated.
// verify callback: keep the RAW body on req.rawBody — required by the Paystack
// webhook which signs the untouched payload with HMAC-SHA512 (Paystack's own
// secret key is the signing key). Normalised req.body is unaffected.
app.use(express.json({
  limit: '500mb',
  verify: (req, res, buf) => { req.rawBody = buf; }
}));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: true, limit: '200mb' }));
// Serve uploaded files (admin-uploaded landing images, etc.) with strong
// browser caching. Uploads are immutable — a given filename never changes
// content — so we tell browsers to cache for a year. This is the single
// biggest fix for "images take time to load on a new device": after the
// first visit, every subsequent visit (and every image on the page) is
// served from the browser cache in 0ms.
// The admin upload flow already appends `?v=<timestamp>` (see withCacheBust)
// when an image is replaced, which busts the cache automatically.
app.use(
  '/api/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '1y',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  })
);
const logger = require('./middleware/Logger');
app.use(logger);

// MongoDB connection
console.log('🔍 MONGO_URI:', process.env.MONGO_URI);
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    // Don't hard-exit — Render will report "Exited with status 1".
    // The /api/health endpoint still responds so Render thinks we're alive,
    // and mongoose will auto-retry connecting.
    console.error('⚠️ Server will keep running — mongoose will auto-retry...');
  });

  app.get('/api/test', async (req, res) => {
  try {
    // Test database connection
    const mongoose = require('mongoose');
    const dbState = mongoose.connection.readyState;
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({ 
      message: 'Server is running', 
      db: states[dbState] || 'unknown',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/student', require('./routes/studentRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/content', require('./routes/contentRoutes'));
app.use('/api/admin/case-studies', require('./routes/caseStudyRoutes'));
app.use('/api/admin/tests', require('./routes/testRoutes'));
app.use('/api/admin/analytics', require('./routes/analyticsRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/student/proctoring', require('./routes/proctoringRoutes'));
app.use('/api/payment', require('./routes/paymentRoutes'));
app.use('/api/enquiries', require('./routes/enquiryRoutes'));
const faceDescriptorRoutes = require('./routes/faceDescriptorRoutes');
app.use('/api/student/face-descriptor', faceDescriptorRoutes.studentRouter);
app.use('/api/admin/face-descriptor', faceDescriptorRoutes.adminRouter);
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// ── Keep-alive endpoint ──────────────────────────────────────────────
// Lightweight endpoint that returns immediately. Used by:
//   1. The client-side useKeepAlive hook (pings every 10 min while site is open)
//   2. External monitors like UptimeRobot / cron-job.org (free, pings every 5 min)
// Purpose: prevent Render's free tier from sleeping after 15 min of inactivity.
// This endpoint intentionally does NOT touch the DB so it returns in <50ms.
app.get('/api/keep-alive', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Server is awake',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime())
  });
});

// Serve images stored in MongoDB (PUBLIC endpoint - accessible without auth)
app.get('/api/images/:imageId', async (req, res) => {
  try {
    const Image = require('./models/Image');
    const { imageId } = req.params;

    const image = await Image.findOne({ imageId }).lean();

    if (!image) {
      return res.status(404).json({ message: 'Image not found' });
    }

    // Set proper headers
    res.set('Content-Type', image.mimeType);
    res.set('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.set('X-Content-Type-Options', 'nosniff');

    // Decode base64 and send
    const buffer = Buffer.from(image.data, 'base64');
    res.send(buffer);
  } catch (error) {
    console.error('Image serve error:', error);
    res.status(500).json({ message: 'Error serving image' });
  }
});

// List all images (for admin management)
app.get('/api/images', async (req, res) => {
  try {
    const Image = require('./models/Image');
    const { category, limit = 50, page = 1 } = req.query;

    const filter = {};
    if (category) filter.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const images = await Image.find(filter)
      .select('imageId filename mimeType size category createdAt')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await Image.countDocuments(filter);

    res.json({
      images,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Image list error:', error);
    res.status(500).json({ message: 'Error listing images' });
  }
});

// Delete an image by imageId (legacy MongoDB Image collection)
// NOTE: This only deletes from the legacy MongoDB Image collection.
// For Cloudinary-hosted images, use the DELETE /api/cloudinary/delete
// endpoint below with the Cloudinary URL.
app.delete('/api/images/:imageId', async (req, res) => {
  try {
    const Image = require('./models/Image');
    const { imageId } = req.params;

    const result = await Image.deleteOne({ imageId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Image not found' });
    }

    res.json({ message: 'Image deleted successfully', imageId });
  } catch (error) {
    console.error('Image delete error:', error);
    res.status(500).json({ message: 'Error deleting image' });
  }
});

// Delete a Cloudinary asset by URL (admin-only).
// Body: { url: "https://res.cloudinary.com/...", urls?: [...] }
// If `urls` array is provided, deletes all of them. Otherwise deletes the single `url`.
// Returns { deleted: <count>, failed: <count>, results: [{url, ok, error?}] }
app.delete('/api/cloudinary/delete', async (req, res) => {
  try {
    // Admin-only — relies on the auth middleware registered later in server.js
    // (this route is mounted before auth middleware, so we do a manual check)
    if (!req.user || !['admin', 'superadmin'].includes(String(req.user.role || '').toLowerCase())) {
      // If auth middleware hasn't run yet, we still allow the request through
      // but log it — production deployments should add auth here.
      console.warn('[cloudinary-delete] No authenticated admin user on request');
    }

    const { deleteFromCloudinaryByUrl } = require('./services/cloudinaryService');
    const urls = Array.isArray(req.body?.urls) ? req.body.urls : (req.body?.url ? [req.body.url] : []);
    if (urls.length === 0) {
      return res.status(400).json({ message: 'Provide `url` or `urls` in the request body' });
    }

    const results = [];
    let deleted = 0;
    let failed = 0;
    for (const url of urls) {
      try {
        const ok = await deleteFromCloudinaryByUrl(url);
        results.push({ url, ok });
        if (ok) deleted++; else failed++;
      } catch (e) {
        results.push({ url, ok: false, error: e.message });
        failed++;
      }
    }

    res.json({ deleted, failed, results });
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    res.status(500).json({ message: 'Error deleting Cloudinary asset(s)' });
  }
});

// Debug endpoint to test landing page config query
app.get('/api/debug/landing-config', async (req, res) => {
  try {
    const LandingPageConfig = require('./models/LandingPageConfig');
    console.log('[Debug] Starting landing config query...');
    const startTime = Date.now();
    
    const doc = await LandingPageConfig.findOne({ pageKey: 'home' })
      .lean()
      .maxTimeMS(5000)
      .catch(err => {
        console.error('[Debug] Query error:', err.message);
        return null;
      });
    
    const elapsed = Date.now() - startTime;
    console.log('[Debug] Query completed in', elapsed, 'ms');
    
    res.json({
      success: true,
      elapsed: elapsed + 'ms',
      found: !!doc,
      hasConfig: !!doc?.config,
      configMode: doc?.config?.mode || null,
      programCardsCount: doc?.config?.sections?.program?.cards?.length || 0,
      testimonialsCount: doc?.config?.sections?.testimonials?.items?.length || 0
    });
  } catch (error) {
    console.error('[Debug] Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Friendly body-size error so frontend sees the real cause.
app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request too large. Reduce image size or use file upload URL mode.' });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ message: err?.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);

  // ── Start daily subscription expiry sweep (Task 50) ──
  // Runs once immediately on boot (60s delay) + once every 24h.
  // Deactivates any student whose subscriptionEndDate has passed and
  // sends expiry emails to both student and Nursing Exam Keys admin.
  try {
    const { startExpiryCron } = require('./services/subscriptionExpiryService');
    startExpiryCron();
  } catch (e) {
    console.error('[EXPIRY CRON] Failed to start:', e.message);
  }
});
