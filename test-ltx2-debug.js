/**
 * LTX-2 Debug Script - Try different endpoints and approaches
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Different possible endpoints to try
const ENDPOINTS = [
  'https://chutes-ltx-2.chutes.ai/generate',
  'https://chutes-ltx-video.chutes.ai/generate',
  'https://chutes-ltx.chutes.ai/generate',
  'https://ltx-2.chutes.ai/generate',
  'https://ltx-video.chutes.ai/generate',
];

// Try a minimal request to each endpoint
async function testEndpoints() {
  console.log('🔍 Testing LTX-2 Endpoints');
  console.log('===========================\n');

  const minimalPayload = {
    prompt: "A cat playing with a ball",
    height: 512,
    width: 768
  };

  for (const endpoint of ENDPOINTS) {
    console.log(`\n📡 Testing: ${endpoint}`);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(minimalPayload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      console.log(`   Status: ${response.status}`);

      const text = await response.text();
      if (text) {
        console.log(`   Response: ${text.substring(0, 200)}${text.length > 200 ? '...' : ''}`);
      }

      if (response.ok) {
        console.log('   ✅ This endpoint works!');
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('   ⏱️ Timeout (30s)');
      } else {
        console.log(`   ❌ Error: ${error.message}`);
      }
    }
  }
}

// Try the API listing endpoint to see available chutes
async function listChutes() {
  console.log('\n\n📋 Trying to list available chutes...');

  try {
    const response = await fetch('https://api.chutes.ai/v1/chutes', {
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`
      }
    });

    console.log(`   Status: ${response.status}`);

    if (response.ok) {
      const data = await response.json();
      console.log('   Available chutes:', JSON.stringify(data, null, 2));
    } else {
      const text = await response.text();
      console.log(`   Response: ${text}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
}

// Try the main API endpoint format
async function tryWithDelay() {
  console.log('\n\n⏳ Trying with different payload formats...');

  const formats = [
    // Format 1: Minimal
    { prompt: "test", height: 512, width: 768 },
    // Format 2: With required fields from schema
    { prompt: "test" },
    // Format 3: Full payload
    {
      seed: 42,
      loras: [],
      width: 768,
      height: 512,
      images: [],
      prompt: "A cat playing with a ball of yarn",
      pipeline: null,
      distilled: true,
      image_b64: null,
      image_url: null,
      video_b64: null,
      video_url: null,
      frame_rate: 25,
      num_frames: 121,
      enhance_prompt: false,
      image_strength: 1,
      video_strength: 1,
      negative_prompt: "low-res, morphing, distortion",
      image_frame_index: 0,
      cfg_guidance_scale: 3,
      num_inference_steps: 40
    }
  ];

  for (let i = 0; i < formats.length; i++) {
    console.log(`\n   Format ${i + 1}: ${JSON.stringify(formats[i]).substring(0, 60)}...`);

    try {
      const response = await fetch('https://chutes-ltx-2.chutes.ai/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formats[i])
      });

      console.log(`   Status: ${response.status}`);
      const text = await response.text();
      console.log(`   Response: ${text.substring(0, 100)}${text.length > 100 ? '...' : ''}`);

      if (response.ok) {
        console.log('   ✅ SUCCESS!');
        break;
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }

    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

// Run all tests
(async () => {
  await testEndpoints();
  await listChutes();
  await tryWithDelay();

  console.log('\n\n📚 Notes:');
  console.log('- "No infrastructure available" means the chute needs to be deployed/started');
  console.log('- Check https://chutes.ai for the correct chute name and status');
  console.log('- Some chutes may require specific activation or have usage limits');
})();
