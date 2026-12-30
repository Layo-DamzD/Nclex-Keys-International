const https = require('https');

// Load env from .env if present
try { require('dotenv').config(); } catch(e) {}

const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY;
const FLW_BASE = 'https://api.flutterwave.com/v3';

console.log('=== FLUTTERWAVE DIRECT API TEST ===');
console.log('Time:', new Date().toISOString());
console.log('FLW_SECRET_KEY set:', !!FLW_SECRET_KEY);
console.log('FLW_SECRET_KEY preview:', FLW_SECRET_KEY ? `${FLW_SECRET_KEY.slice(0,15)}...${FLW_SECRET_KEY.slice(-4)}` : 'NOT SET');
console.log('Is test secret key:', FLW_SECRET_KEY?.startsWith('FLWSESS_TEST-'));
console.log('Is live secret key:', FLW_SECRET_KEY?.startsWith('FLWSESS-') && !FLW_SECRET_KEY?.startsWith('FLWSESS_TEST-'));
console.log('');

// Test 1: Init a test payment (smallest amount - Nigeria general = ₦300)
const testPayload = {
  tx_ref: 'NCX-TEST-' + Date.now(),
  amount: '30000',
  currency: 'NGN',
  customer: {
    email: 'test+flutterwave@nclexkeysintl.com',
    phonenumber: '',
    name: 'Flutterwave Direct Test'
  },
  payment_options: 'card',
  redirect_url: 'https://nclexkeysintl.com/signup/verify?ref=test',
  customizations: {
    title: 'Nursing Exam Keys International Institute',
    description: 'Direct backend test — General Class — Nigeria tier',
    logo: 'https://nclexkeysintl.com/logo.png'
  }
};

const body = JSON.stringify(testPayload);

console.log('Test 1: POST /v3/payments (Nigeria General, ₦30,000 NGN)');
console.log('Payload:', JSON.stringify(testPayload, null, 2));
console.log('Calling Flutterwave...');

const req = https.request(`${FLW_BASE}/payments`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${FLW_SECRET_KEY}`,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('HTTP Status:', res.statusCode);
    try {
      const json = JSON.parse(data);
      console.log('Response:', JSON.stringify(json, null, 2));
      if (json.status === 'success' && json.data?.link) {
        console.log('');
        console.log('✅ SUCCESS! Payment link generated:');
        console.log(json.data.link);
        console.log('');
        console.log('Flutterwave is working correctly with the current secret key.');
      } else {
        console.log('');
        console.log('❌ FAILED — Flutterwave returned error:');
        console.log('Status:', json.status);
        console.log('Message:', json.message);
        if (json.code) console.log('Code:', json.code);
      }
    } catch(e) {
      console.log('Raw response:', data.slice(0, 1000));
      console.log('Parse error:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.log('❌ Network error:', e.message);
});

// 20s timeout
req.setTimeout(20000, () => {
  console.log('❌ Request timed out after 20s');
  req.destroy();
});

req.write(body);
req.end();
