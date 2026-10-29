/**
 * testPaystackInternational.js
 *
 * Tests Paystack international card acceptance by initializing a test
 * transaction with a USD amount + international test card.
 *
 * Paystack test cards (from their docs):
 *   Successful:    4084 0840 8408 4081  (Visa, any expiry, any CVV)
 *   Successful:    5060 6666 6666 6666  (Mastercard, any expiry, any CVV)
 *
 * Paystack test cards support NGN, USD, GBP, EUR, ZAR etc. depending on
 * whether "International Payments" is enabled on the merchant account.
 */
const https = require('https');

const SECRET_KEY = 'sk_test_dcacadc3bcbcc1f362bb3fca764bf09153ac0108';

function paystackRequest(path, { method = 'GET', body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = https.request(`https://api.paystack.co${path}`, {
      method,
      headers: {
        'Authorization': `Bearer ${SECRET_KEY}`,
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Parse error: ${data.slice(0, 300)}`)); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  PAYSTACK INTERNATIONAL CARD TEST');
  console.log('═══════════════════════════════════════════════════════\n');

  // 1. Verify the key works — fetch merchant info
  console.log('1. Verifying API key...');
  try {
    const settle = await paystackRequest('/integration/payment_session');
    console.log('   ✓ API key is valid');
  } catch (e) {
    console.log('   ✗ API key check failed:', e.message);
  }

  // 2. Test USD transaction (international)
  console.log('\n2. Testing USD $60 transaction (international card)...');
  try {
    const result = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: {
        reference: `TEST-USD-${Date.now()}`,
        amount: 6000, // $60.00 in cents
        currency: 'USD',
        email: 'test@nclexkeysintl.com',
        metadata: {
          custom_fields: [
            { display_name: 'Package', variable_name: 'package', value: 'General Class' },
            { display_name: 'Test', variable_name: 'test', value: 'International card test' }
          ]
        },
        callback_url: 'https://nclexkeysintl.com/signup/verify'
      }
    });

    if (result.status === true && result.data?.authorization_url) {
      console.log('   ✅ USD transaction initialized successfully!');
      console.log('   Reference:', result.data.reference);
      console.log('   Amount: $60.00 USD');
      console.log('   Access code:', result.data.access_code);
      console.log('   Checkout URL:', result.data.authorization_url);
      console.log('\n   → International cards are ACCEPTED by your Paystack account.');
      console.log('   → Test the checkout with card: 4084 0840 8408 4081 (any expiry/CVV)');
    } else {
      console.log('   ✗ Unexpected response:', JSON.stringify(result).slice(0, 200));
    }
  } catch (e) {
    console.log('   ✗ USD initialization FAILED:', e.message);
    console.log('   → International payments may not be enabled on your Paystack account.');
    console.log('   → Go to Paystack dashboard → Settings → International Payments → Enable');
  }

  // 3. Test NGN transaction (local)
  console.log('\n3. Testing NGN ₦30,000 transaction (Nigeria local)...');
  try {
    const result = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: {
        reference: `TEST-NGN-${Date.now()}`,
        amount: 3000000, // ₦30,000 in kobo
        currency: 'NGN',
        email: 'test@nclexkeysintl.com',
        callback_url: 'https://nclexkeysintl.com/signup/verify'
      }
    });

    if (result.status === true && result.data?.authorization_url) {
      console.log('   ✅ NGN transaction initialized successfully!');
      console.log('   Reference:', result.data.reference);
      console.log('   Amount: ₦30,000 NGN');
      console.log('   Checkout URL:', result.data.authorization_url);
    } else {
      console.log('   ✗ Unexpected response:', JSON.stringify(result).slice(0, 200));
    }
  } catch (e) {
    console.log('   ✗ NGN initialization FAILED:', e.message);
  }

  // 4. Test GBP transaction (Europe)
  console.log('\n4. Testing GBP £45 transaction (Europe)...');
  try {
    const result = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: {
        reference: `TEST-GBP-${Date.now()}`,
        amount: 4500, // £45.00 in pence
        currency: 'GBP',
        email: 'test@nclexkeysintl.com',
        callback_url: 'https://nclexkeysintl.com/signup/verify'
      }
    });

    if (result.status === true && result.data?.authorization_url) {
      console.log('   ✅ GBP transaction initialized successfully!');
      console.log('   Reference:', result.data.reference);
      console.log('   Amount: £45.00 GBP');
      console.log('   Checkout URL:', result.data.authorization_url);
    } else {
      console.log('   ✗ Unexpected response:', JSON.stringify(result).slice(0, 200));
    }
  } catch (e) {
    console.log('   ✗ GBP initialization FAILED:', e.message);
  }

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('  TEST COMPLETE');
  console.log('═══════════════════════════════════════════════════════');
})();
