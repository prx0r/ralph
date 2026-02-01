/**
 * Test actual generation endpoints for Huanyin and Wan2.1
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Test image generation with Huanyin
async function testHuanyin() {
  console.log('🎨 Testing Huanyin Image Generation');
  console.log('====================================\n');

  const payloads = [
    { prompt: "A portrait of a friendly AI assistant", width: 1024, height: 1024 },
    { prompt: "A portrait of a friendly AI assistant", width: 512, height: 512, num_inference_steps: 20 },
    { text: "A portrait of a friendly AI assistant" },
    { inputs: "A portrait of a friendly AI assistant" }
  ];

  for (let i = 0; i < payloads.length; i++) {
    console.log(`\nTest ${i + 1}: ${JSON.stringify(payloads[i]).substring(0, 60)}...`);

    try {
      const response = await fetch('https://chutes-huanyin.chutes.ai/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payloads[i]),
        signal: AbortSignal.timeout(30000)
      });

      console.log(`  Status: ${response.status}`);

      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType?.includes('image')) {
          console.log('  ✅ Success! Got image');
          return { success: true, endpoint: 'https://chutes-huanyin.chutes.ai/generate', payload: payloads[i] };
        } else {
          const text = await response.text();
          console.log(`  Response: ${text.substring(0, 200)}`);
        }
      } else {
        const text = await response.text();
        console.log(`  Error: ${text.substring(0, 200)}`);
      }
    } catch (err) {
      console.log(`  Error: ${err.message}`);
    }
  }

  return { success: false };
}

// Test video generation with Wan2.1
async function testWan21() {
  console.log('\n\n🎬 Testing Wan2.1 Video Generation');
  console.log('===================================\n');

  const payloads = [
    { prompt: "A person talking", resolution: "832*480", steps: 10, frames: 81 },
    { prompt: "A person talking", width: 832, height: 480, num_frames: 81 },
    { text: "A person talking", num_frames: 81 },
    { inputs: "A person talking" }
  ];

  const endpoints = [
    'https://chutes-wan2-1.chutes.ai/text2video',
    'https://chutes-wan2-1.chutes.ai/generate',
    'https://chutes-wan2-1.chutes.ai/video'
  ];

  for (const endpoint of endpoints) {
    console.log(`\nEndpoint: ${endpoint}`);

    for (let i = 0; i < payloads.length; i++) {
      console.log(`  Test ${i + 1}: ${JSON.stringify(payloads[i]).substring(0, 50)}...`);

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${CHUTES_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payloads[i]),
          signal: AbortSignal.timeout(30000)
        });

        console.log(`    Status: ${response.status}`);

        if (response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType?.includes('video')) {
            console.log('    ✅ Success! Got video');
            return { success: true, endpoint, payload: payloads[i] };
          } else {
            const text = await response.text();
            console.log(`    Response: ${text.substring(0, 200)}`);
            if (text.includes('generating') || text.includes('processing')) {
              return { success: true, endpoint, payload: payloads[i], async: true };
            }
          }
        } else {
          const text = await response.text();
          console.log(`    Error: ${text.substring(0, 150)}`);
        }
      } catch (err) {
        console.log(`    Error: ${err.message}`);
      }

      await new Promise(r => setTimeout(r, 1000));
    }
  }

  return { success: false };
}

// Run tests
(async () => {
  console.log('🔍 Testing Chute Generation Endpoints\n');

  const huanyin = await testHuanyin();
  const wan21 = await testWan21();

  console.log('\n\n📊 RESULTS');
  console.log('==========');
  console.log(`Huanyin: ${huanyin.success ? '✅' : '❌'}`);
  if (huanyin.success) {
    console.log(`  Endpoint: ${huanyin.endpoint}`);
    console.log(`  Payload: ${JSON.stringify(huanyin.payload)}`);
  }

  console.log(`Wan2.1: ${wan21.success ? '✅' : '❌'}`);
  if (wan21.success) {
    console.log(`  Endpoint: ${wan21.endpoint}`);
    console.log(`  Payload: ${JSON.stringify(wan21.payload)}`);
  }

  if (huanyin.success && wan21.success) {
    console.log('\n🎉 All endpoints working! Ready to build pipeline.');
  }
})();
