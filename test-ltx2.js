/**
 * Simple LTX-2 Test Script
 * Run with: node test-ltx2.js
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const LTX_BASE_URL = 'https://chutes-ltx-2.chutes.ai';

async function generateLTXVideo() {
  console.log('🎬 Testing LTX-2 Video Generation');
  console.log('==================================\n');

  const requestBody = {
    prompt: "A serene landscape with mountains at sunset, cinematic lighting, 4k quality",
    width: 768,
    height: 512,
    seed: Math.floor(Math.random() * 1000000),
    num_frames: 121,
    frame_rate: 25,
    num_inference_steps: 40,
    cfg_guidance_scale: 3,
    distilled: true,
    negative_prompt: "low-res, morphing, distortion, warping, flicker, jitter, stutter, shaky camera, erratic motion, temporal artifacts, frame blending, low quality, jpeg artifacts",
    enhance_prompt: false,
    loras: []
  };

  console.log('📤 Request Payload:');
  console.log(JSON.stringify(requestBody, null, 2));
  console.log('\n⏳ Sending request to LTX-2...\n');

  try {
    const response = await fetch(`${LTX_BASE_URL}/generate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    console.log(`📡 Response Status: ${response.status}`);

    const responseText = await response.text();
    console.log('\n📥 Raw Response:');
    console.log(responseText);

    if (!response.ok) {
      console.error(`\n❌ Error: ${response.status}`);
      console.error('Response:', responseText);
      return;
    }

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      console.log('\n⚠️ Response is not JSON (might be binary video data)');
      return;
    }

    console.log('\n✅ Success! Response:');
    console.log(JSON.stringify(result, null, 2));

    // Check if we got a video URL or need to poll
    if (result.video_url || result.url) {
      console.log(`\n🎥 Video URL: ${result.video_url || result.url}`);
    }

    if (result.job_id || result.id) {
      const jobId = result.job_id || result.id;
      console.log(`\n📝 Job ID: ${jobId}`);
      console.log(`   You can check status with: curl -H "Authorization: Bearer ${CHUTES_API_KEY}" ${LTX_BASE_URL}/jobs/${jobId}`);

      // Optionally poll for status
      console.log('\n⏳ Polling for completion (every 5 seconds)...');
      await pollForCompletion(jobId);
    }

  } catch (error) {
    console.error('\n❌ Request failed:', error.message);
  }
}

async function pollForCompletion(jobId, maxAttempts = 20) {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, 5000));

    try {
      const response = await fetch(`${LTX_BASE_URL}/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`
        }
      });

      const result = await response.json();
      console.log(`   [Attempt ${i + 1}] Status: ${result.status || 'unknown'}`);

      if (result.status === 'completed' || result.video_url || result.url) {
        console.log('\n✅ Video is ready!');
        console.log(`   URL: ${result.video_url || result.url || result.output_url}`);
        return result;
      }

      if (result.status === 'failed') {
        console.log('\n❌ Job failed:', result.error);
        return null;
      }

    } catch (error) {
      console.log(`   [Attempt ${i + 1}] Error checking status: ${error.message}`);
    }
  }

  console.log('\n⚠️ Polling timed out. Check manually with:');
  console.log(`   curl -H "Authorization: Bearer ${CHUTES_API_KEY}" ${LTX_BASE_URL}/jobs/${jobId}`);
}

// Test health endpoint first
async function testHealth() {
  console.log('🏥 Testing Health Endpoint...');
  try {
    const response = await fetch(`${LTX_BASE_URL}/health`, {
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`
      }
    });
    console.log(`   Health check: ${response.status === 200 ? '✅ OK' : '⚠️ ' + response.status}`);
    if (response.ok) {
      const text = await response.text();
      console.log(`   Response: ${text}`);
    }
  } catch (error) {
    console.log(`   Health check: ❌ ${error.message}`);
  }
  console.log('');
}

// Run the test
(async () => {
  await testHealth();
  await generateLTXVideo();
})();
