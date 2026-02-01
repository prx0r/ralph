/**
 * Final LTX-2 Tests - Everything we can try
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Test 1: Absolute minimal payload
async function testMinimal() {
  console.log('\n🧪 TEST 1: Absolute Minimal Payload');
  console.log('====================================');

  const payload = {
    prompt: "A cat",
    width: 768,
    height: 512
  };

  try {
    const response = await fetch('https://chutes-ltx-2.chutes.ai/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log(`Status: ${response.status}`);

    if (response.ok) {
      const blob = await response.blob();
      console.log(`✅ SUCCESS! Received ${blob.size} bytes (video file)`);
      return true;
    } else {
      const text = await response.text();
      console.log(`Response: ${text.substring(0, 200)}`);
    }
  } catch (err) {
    console.log(`Error: ${err.message}`);
  }
  return false;
}

// Test 2: Try with distilled explicitly false (uses two_stage - might be faster to start)
async function testTwoStage() {
  console.log('\n🧪 TEST 2: Two-Stage Pipeline (distilled: false)');
  console.log('=================================================');

  const payload = {
    prompt: "A simple test video",
    width: 768,
    height: 512,
    distilled: false,  // Force two_stage pipeline
    num_frames: 41,    // Minimal frames
    num_inference_steps: 10  // Minimal steps
  };

  try {
    const response = await fetch('https://chutes-ltx-2.chutes.ai/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log(`Status: ${response.status}`);

    if (response.ok) {
      const blob = await response.blob();
      console.log(`✅ SUCCESS! Received ${blob.size} bytes`);
      return true;
    } else {
      const text = await response.text();
      console.log(`Response: ${text.substring(0, 200)}`);
    }
  } catch (err) {
    console.log(`Error: ${err.message}`);
  }
  return false;
}

// Test 3: Check if chute has any alternative endpoints
async function checkChuteInfo() {
  console.log('\n🧪 TEST 3: Check Chute Metadata');
  console.log('=================================');

  const urls = [
    'https://api.chutes.ai/v1/chutes/50252410-6428-58c3-97c8-463be8cfa64d',
    'https://api.chutes.ai/chutes/50252410-6428-58c3-97c8-463be8cfa64d/info',
    'https://chutes-ltx-2.chutes.ai/',
    'https://chutes-ltx-2.chutes.ai/docs',
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
      });
      console.log(`${url}: ${response.status}`);
      if (response.ok) {
        const text = await response.text();
        console.log(`  Response: ${text.substring(0, 300)}`);
      }
    } catch (err) {
      console.log(`${url}: ${err.message}`);
    }
  }
}

// Test 4: Rapid retry with minimal delay
async function rapidRetry() {
  console.log('\n🧪 TEST 4: Rapid Retry (5 attempts, 2s delay)');
  console.log('===============================================');

  const payload = {
    prompt: "Test",
    width: 768,
    height: 512
  };

  for (let i = 0; i < 5; i++) {
    try {
      console.log(`  Attempt ${i + 1}/5...`);
      const response = await fetch('https://chutes-ltx-2.chutes.ai/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const blob = await response.blob();
        console.log(`  ✅ SUCCESS on attempt ${i + 1}! ${blob.size} bytes`);
        return true;
      } else if (response.status === 429 || response.status >= 500) {
        console.log(`  Status ${response.status}, retrying...`);
        await new Promise(r => setTimeout(r, 2000));
      } else {
        const text = await response.text();
        console.log(`  Status ${response.status}: ${text.substring(0, 100)}`);
        break;
      }
    } catch (err) {
      console.log(`  Error: ${err.message}`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  return false;
}

// Run all tests
(async () => {
  console.log('🔥 FINAL LTX-2 TEST SUITE');
  console.log('Chute ID: 50252410-6428-58c3-97c8-463be8cfa64d');
  console.log('Requires: 8x H200 GPUs (very expensive hardware)');
  console.log('');

  await checkChuteInfo();
  const success1 = await testMinimal();
  if (success1) return;

  const success2 = await testTwoStage();
  if (success2) return;

  const success4 = await rapidRetry();
  if (success4) return;

  console.log('\n❌ ALL TESTS FAILED');
  console.log('\nThis confirms the chute has NO running instances.');
  console.log('The owner needs to deploy/start the chute.');
  console.log('\nPossible solutions:');
  console.log('1. Wait for owner response');
  console.log('2. Try at different times (early morning US hours may be less busy)');
  console.log('3. Check if owner requires TEE (Trusted Execution Environment) access');
  console.log('4. Look for alternative LTX-2 chutes on chutes.ai marketplace');
  console.log('5. Deploy your own LTX-2 chute (requires significant GPU credits)');
})();
