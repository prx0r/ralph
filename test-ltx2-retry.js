/**
 * LTX-2 Generator with Retry Logic
 * Handles infrastructure capacity issues with exponential backoff
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const ENDPOINT = 'https://chutes-ltx-2.chutes.ai/generate';

async function generateVideo(payload, maxRetries = 10) {
  console.log('🎬 LTX-2 Video Generation');
  console.log('=========================\n');
  console.log(`Endpoint: ${ENDPOINT}`);
  console.log(`Payload: ${JSON.stringify(payload, null, 2)}\n`);

  let attempt = 0;
  let delay = 5000; // Start with 5 seconds

  while (attempt < maxRetries) {
    attempt++;
    console.log(`\n📡 Attempt ${attempt}/${maxRetries}`);
    console.log(`   Waiting ${delay/1000}s before request...`);

    await new Promise(resolve => setTimeout(resolve, delay));

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 180000); // 3 minute timeout

      const startTime = Date.now();
      const response = await fetch(ENDPOINT, {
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

      const text = await response.text();

      // Handle rate limiting / capacity issues
      if (response.status === 429) {
        console.log(`   ⚠️ Infrastructure at capacity`);
        if (text) {
          try {
            const json = JSON.parse(text);
            console.log(`   Detail: ${json.detail}`);
          } catch (e) {
            console.log(`   Response: ${text.substring(0, 100)}`);
          }
        }
        // Exponential backoff with jitter
        delay = Math.min(delay * 2 + Math.random() * 2000, 60000);
        console.log(`   Retrying in ${(delay/1000).toFixed(1)}s...`);
        continue;
      }

      // Handle server errors
      if (response.status >= 500) {
        console.log(`   ⚠️ Server error: ${response.status}`);
        console.log(`   Response: ${text.substring(0, 200)}`);
        delay = Math.min(delay * 1.5, 30000);
        continue;
      }

      // Success!
      if (response.ok) {
        console.log(`   ✅ Success!`);

        // Try to parse as JSON
        try {
          const json = JSON.parse(text);
          console.log('\n📥 Response:');
          console.log(JSON.stringify(json, null, 2));

          if (json.video_url || json.url) {
            console.log(`\n🎥 Video URL: ${json.video_url || json.url}`);
          }

          if (json.id || json.job_id) {
            const jobId = json.id || json.job_id;
            console.log(`\n📝 Job ID: ${jobId}`);
            console.log(`   Check status: curl -H "Authorization: Bearer ${CHUTES_API_KEY}" ${ENDPOINT.replace('/generate', '')}/jobs/${jobId}`);

            // Optional: poll for completion
            console.log('\n⏳ Polling for completion...');
            await pollForCompletion(jobId);
          }

          return json;
        } catch (e) {
          // Binary response (video file)
          console.log(`\n📦 Binary response received (${text.length} bytes)`);
          console.log('   This appears to be the video file itself!');
          return { data: text, size: text.length };
        }
      }

      // Other errors
      console.log(`   ❌ Error: ${response.status}`);
      console.log(`   Response: ${text.substring(0, 200)}`);

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log(`   ⏱️ Request timed out (3min)`);
      } else {
        console.log(`   ❌ Network error: ${error.message}`);
      }
      delay = Math.min(delay * 1.5, 30000);
    }
  }

  console.log('\n❌ Max retries reached. The chute is too busy.');
  console.log('   Try again later or at a less busy time.');
  return null;
}

async function pollForCompletion(jobId, maxPolls = 30) {
  const statusUrl = ENDPOINT.replace('/generate', `/jobs/${jobId}`);

  for (let i = 0; i < maxPolls; i++) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5 seconds

    try {
      const response = await fetch(statusUrl, {
        headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
      });

      if (!response.ok) {
        console.log(`   [Poll ${i+1}] Status check failed: ${response.status}`);
        continue;
      }

      const result = await response.json();
      const status = result.status || 'unknown';
      console.log(`   [Poll ${i+1}] Status: ${status}`);

      if (status === 'completed' || result.video_url || result.url) {
        console.log('\n✅ Video generation complete!');
        console.log(`   Video URL: ${result.video_url || result.url || result.output_url}`);
        return result;
      }

      if (status === 'failed') {
        console.log('\n❌ Job failed:', result.error || 'Unknown error');
        return null;
      }

    } catch (error) {
      console.log(`   [Poll ${i+1}] Error: ${error.message}`);
    }
  }

  console.log('\n⚠️ Polling timed out. Check manually:');
  console.log(`   curl -H "Authorization: Bearer ${CHUTES_API_KEY}" ${statusUrl}`);
}

// Main execution
(async () => {
  const payload = {
    prompt: "A serene mountain landscape at sunset, golden light filtering through clouds, cinematic quality",
    seed: 42,
    width: 768,
    height: 512,
    num_frames: 121,
    frame_rate: 25,
    num_inference_steps: 40,
    cfg_guidance_scale: 3,
    distilled: true,
    negative_prompt: "low-res, morphing, distortion, warping, flicker, jitter, stutter, shaky camera, erratic motion, temporal artifacts, frame blending, low quality, jpeg artifacts",
    enhance_prompt: false,
    loras: []
  };

  const result = await generateVideo(payload, 15);

  if (result) {
    console.log('\n✅ Done!');
  } else {
    console.log('\n❌ Failed to generate video');
  }
})();
