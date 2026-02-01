/**
 * LTX-2 Test with Correct Chute ID
 * Using the API endpoint format: https://api.chutes.ai/chutes/{chute-id}/{path}
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const CHUTE_ID = '50252410-6428-58c3-97c8-463be8cfa64d';

// Possible endpoint formats
const ENDPOINTS = [
  // API format with chute ID
  `https://api.chutes.ai/chutes/${CHUTE_ID}/generate`,
  // Direct chute endpoint (might need username)
  `https://chutes-ltx-2.chutes.ai/generate`,
  // Alternative path formats
  `https://api.chutes.ai/v1/chutes/${CHUTE_ID}/generate`,
  `https://api.chutes.ai/chutes/${CHUTE_ID}/`,
  `https://api.chutes.ai/chutes/${CHUTE_ID}/text2video`,
];

async function testEndpoint(endpoint, payload) {
  console.log(`\n📡 Testing: ${endpoint}`);
  console.log(`   Payload: ${JSON.stringify(payload).substring(0, 80)}...`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout

    const startTime = Date.now();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

    clearTimeout(timeoutId);

    console.log(`   Status: ${response.status} (${elapsed}s)`);

    // Try to get response as text first
    const text = await response.text();

    if (!text) {
      console.log('   Response: (empty)');
      return { ok: response.ok, status: response.status, data: null };
    }

    // Try to parse as JSON
    try {
      const json = JSON.parse(text);
      console.log(`   Response: ${JSON.stringify(json, null, 2).substring(0, 300)}`);

      if (response.ok && (json.video_url || json.url || json.id || json.job_id)) {
        console.log('   ✅ SUCCESS! Got valid response');
        return { ok: true, status: response.status, data: json };
      }

      return { ok: response.ok, status: response.status, data: json };
    } catch (e) {
      // Not JSON, might be binary video data
      console.log(`   Response: (binary/data, length: ${text.length})`);
      if (response.ok && text.length > 1000) {
        console.log('   ✅ SUCCESS! Got binary data (likely video)');
      }
      return { ok: response.ok, status: response.status, data: text };
    }

  } catch (error) {
    if (error.name === 'AbortError') {
      console.log('   ⏱️ Timeout (>120s)');
    } else {
      console.log(`   ❌ Error: ${error.message}`);
    }
    return { ok: false, error: error.message };
  }
}

async function main() {
  console.log('🎬 LTX-2 Chute Testing - Correct Endpoint Format');
  console.log('=================================================\n');
  console.log(`Chute ID: ${CHUTE_ID}\n`);

  // Test payload based on the schema you provided
  const testPayload = {
    prompt: "A serene mountain landscape at sunset with golden light",
    seed: 42,
    width: 768,
    height: 512,
    num_frames: 121,
    frame_rate: 25,
    num_inference_steps: 40,
    cfg_guidance_scale: 3,
    distilled: true,
    enhance_prompt: false,
    negative_prompt: "low-res, morphing, distortion, warping, flicker, jitter, stutter",
    loras: []
  };

  // Simpler payload to try first
  const simplePayload = {
    prompt: "A cat playing with a ball",
    width: 768,
    height: 512,
    seed: 42
  };

  // Try different payloads
  const payloads = [
    { name: 'Simple', data: simplePayload },
    { name: 'Full', data: testPayload },
    { name: 'Minimal', data: { prompt: "test video", height: 512, width: 768 } }
  ];

  for (const endpoint of ENDPOINTS) {
    for (const payload of payloads) {
      const result = await testEndpoint(endpoint, payload.data);

      if (result.ok && result.data) {
        console.log('\n✅ FOUND WORKING ENDPOINT!');
        console.log(`   URL: ${endpoint}`);
        console.log(`   Payload type: ${payload.name}`);

        if (result.data.video_url || result.data.url) {
          console.log(`   Video URL: ${result.data.video_url || result.data.url}`);
        }

        if (result.data.id || result.data.job_id) {
          const jobId = result.data.id || result.data.job_id;
          console.log(`   Job ID: ${jobId}`);
          console.log(`   Check status: curl -H "Authorization: Bearer ${CHUTES_API_KEY}" https://api.chutes.ai/chutes/${CHUTE_ID}/jobs/${jobId}`);
        }

        return;
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log('\n❌ No working endpoint found');
  console.log('\nPossible issues:');
  console.log('- The chute may not be running (no infrastructure)');
  console.log('- The chute ID may be incorrect or have a different path');
  console.log('- The chute may require a different authentication method');
  console.log('- The chute may be for TEE (Trusted Execution Environment) only');
  console.log('\nTry checking:');
  console.log('- https://chutes.ai/app/chute/' + CHUTE_ID);
  console.log('- Your API key permissions');
}

// Health check
async function healthCheck() {
  console.log('🏥 Health Check');
  console.log('===============\n');

  // Try main API health
  try {
    const response = await fetch('https://api.chutes.ai/health', {
      headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
    });
    console.log(`api.chutes.ai/health: ${response.status}`);
  } catch (e) {
    console.log(`api.chutes.ai/health: ❌ ${e.message}`);
  }

  // Try chute-specific health
  try {
    const response = await fetch(`https://api.chutes.ai/chutes/${CHUTE_ID}/health`, {
      headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
    });
    console.log(`chute health: ${response.status}`);
  } catch (e) {
    console.log(`chute health: ❌ ${e.message}`);
  }

  console.log('');
}

(async () => {
  await healthCheck();
  await main();
})();
