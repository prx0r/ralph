/**
 * Find available Wan2.1 chutes for video generation
 * (Since LTX-2 is down)
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Possible Wan2.1 endpoints
const WAN21_ENDPOINTS = [
  'https://chutes-wan2-1.chutes.ai',
  'https://chutes-wan21.chutes.ai',
  'https://chutes-wan-2-1.chutes.ai',
  'https://wan2-1.chutes.ai',
  'https://wan21.chutes.ai',
];

async function testWan21() {
  console.log('🔍 Checking for Wan2.1 Video Generation Chutes');
  console.log('===============================================\n');

  for (const baseUrl of WAN21_ENDPOINTS) {
    console.log(`\n📡 Testing: ${baseUrl}`);
    
    try {
      // Test if endpoint exists
      const response = await fetch(`${baseUrl}/docs`, {
        headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` },
        signal: AbortSignal.timeout(10000)
      });

      if (response.ok) {
        console.log('   ✅ API docs available!');
        console.log(`   URL: ${baseUrl}/docs`);
        
        // Try a minimal generation test
        console.log('   Testing generation endpoint...');
        const genResponse = await fetch(`${baseUrl}/generate`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${CHUTES_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            prompt: "test",
            resolution: "832*480",
            steps: 10,
            frames: 81
          }),
          signal: AbortSignal.timeout(30000)
        });

        console.log(`   Generation test: ${genResponse.status}`);
        
        if (genResponse.ok || genResponse.status === 400) {
          console.log('   ✅ Endpoint is active!');
          return baseUrl;
        } else if (genResponse.status === 429 || genResponse.status >= 500) {
          console.log('   ⚠️  Infrastructure issues (like LTX-2)');
        }
      } else {
        console.log(`   Status: ${response.status}`);
      }
    } catch (err) {
      if (err.name === 'TimeoutError') {
        console.log('   ⏱️  Timeout');
      } else {
        console.log(`   ❌ ${err.message}`);
      }
    }
  }

  console.log('\n❌ No working Wan2.1 chutes found');
  console.log('\nAlternatives for video:');
  console.log('1. Use HeyGen API (you have code in worker/src/heygen.js)');
  console.log('2. Use Tavus (you have it in the project)');
  console.log('3. Record your own video with a phone/webcam');
  console.log('4. Use RunwayML or other video generation services');
  console.log('5. Check chutes.ai marketplace for other video chutes');
  return null;
}

testWan21();
