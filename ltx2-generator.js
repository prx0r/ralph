#!/usr/bin/env node
/**
 * LTX-2 Video Generator
 * 
 * Usage:
 *   node ltx2-generator.js "your prompt here"
 *   
 * Or edit the PROMPT below and run:
 *   node ltx2-generator.js
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const ENDPOINT = 'https://chutes-ltx-2.chutes.ai/generate';

// Edit this or pass as command line argument
const DEFAULT_PROMPT = "A serene mountain landscape at sunset with golden light filtering through clouds, cinematic quality";

async function generateVideo(prompt) {
  const payload = {
    prompt: prompt,
    seed: Math.floor(Math.random() * 1000000),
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

  console.log('🎬 LTX-2 Video Generation');
  console.log('=========================\n');
  console.log(`Prompt: "${prompt}"\n`);

  let attempt = 0;
  let delay = 5000;

  while (true) {
    attempt++;
    console.log(`\n📡 Attempt ${attempt}`);
    console.log(`   Waiting ${(delay/1000).toFixed(1)}s...`);
    
    await new Promise(r => setTimeout(r, delay));

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 180000);
      
      const start = Date.now();
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeout);
      
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`   Status: ${res.status} (${elapsed}s)`);

      const text = await res.text();

      if (res.status === 429) {
        console.log('   ⚠️ Infrastructure at capacity');
        delay = Math.min(delay * 1.5, 60000);
        continue;
      }

      if (res.status >= 500) {
        console.log(`   ⚠️ Server error: ${text.substring(0, 100)}`);
        delay = Math.min(delay * 1.5, 60000);
        continue;
      }

      if (res.ok) {
        console.log('\n✅ SUCCESS!\n');
        
        try {
          const json = JSON.parse(text);
          console.log(JSON.stringify(json, null, 2));
          
          if (json.video_url || json.url) {
            console.log(`\n🎥 Video URL: ${json.video_url || json.url}`);
          }
          
          if (json.id || json.job_id) {
            console.log(`\n📝 Job ID: ${json.id || json.job_id}`);
          }
          
          return json;
        } catch (e) {
          console.log(`\n📦 Received binary data (${text.length} bytes)`);
          console.log('   (Likely the video file directly)');
          return { data: text };
        }
      }

      console.log(`   ❌ Unexpected: ${text.substring(0, 200)}`);
      
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('   ⏱️ Timeout (3min)');
      } else {
        console.log(`   ❌ ${err.message}`);
      }
      delay = Math.min(delay * 1.5, 60000);
    }
  }
}

// Run
const prompt = process.argv[2] || DEFAULT_PROMPT;
generateVideo(prompt).catch(console.error);
