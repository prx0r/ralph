/**
 * Pipeline: Tavus → MuseTalk
 * Uses Tavus for initial avatar, MuseTalk for custom lip-sync
 */

const fs = require('fs');
const path = require('path');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Step 1: Generate avatar with Tavus (you need API key)
async function createTavusVideo(tavusApiKey, personaId, script) {
  console.log('🎭 Step 1: Generating with Tavus...');

  const response = await fetch('https://tavusapi.com/v2/videos', {
    method: 'POST',
    headers: {
      'X-API-Key': tavusApiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      persona_id: personaId,
      script: script,
      context: ''
    })
  });

  if (!response.ok) {
    throw new Error(`Tavus failed: ${response.status}`);
  }

  const data = await response.json();
  console.log(`   Video ID: ${data.video_id}`);
  console.log('   Waiting for completion...');

  // Poll for completion
  let videoData;
  for (let i = 0; i < 60; i++) {
    await new Promise(r => setTimeout(r, 5000));

    const statusRes = await fetch(`https://tavusapi.com/v2/videos/${data.video_id}`, {
      headers: { 'X-API-Key': tavusApiKey }
    });

    videoData = await statusRes.json();
    console.log(`   [${i+1}] Status: ${videoData.status}`);

    if (videoData.status === 'completed') {
      console.log(`   ✅ Video ready: ${videoData.download_url}`);
      return videoData.download_url;
    }
    if (videoData.status === 'failed') {
      throw new Error('Tavus video generation failed');
    }
  }

  throw new Error('Timeout waiting for Tavus');
}

// Step 2: Download video
async function downloadVideo(url, outputPath) {
  console.log('\n📥 Step 2: Downloading video...');

  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  fs.writeFileSync(outputPath, Buffer.from(buffer));

  console.log(`   Saved: ${outputPath}`);
  return outputPath;
}

// Step 3: Lip sync with MuseTalk
async function museTalkLipSync(videoPath, audioPath, outputPath) {
  console.log('\n🎬 Step 3: MuseTalk lip sync...');

  const videoData = fs.readFileSync(videoPath);
  const audioData = fs.readFileSync(audioPath);

  const response = await fetch('https://chutes-musetalk.chutes.ai/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      video_input: videoData.toString('base64'),
      audio_input: audioData.toString('base64'),
      fps: 25,
      batch_size: 8,
      extra_margin: 10,
      parsing_mode: 'jaw',
      left_cheek_width: 90,
      right_cheek_width: 90
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`MuseTalk failed: ${error}`);
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(outputPath, Buffer.from(buffer));

  console.log(`   ✅ Lip-sync complete: ${outputPath}`);
  return outputPath;
}

// Full pipeline
async function runPipeline({ tavusKey, personaId, script, customAudioPath, outputPath }) {
  console.log('🚀 Tavus → MuseTalk Pipeline\n');

  try {
    // Step 1: Get video from Tavus
    const videoUrl = await createTavusVideo(tavusKey, personaId, script);

    // Step 2: Download it
    const tempVideo = path.join(__dirname, `temp-${Date.now()}.mp4`);
    await downloadVideo(videoUrl, tempVideo);

    // Step 3: MuseTalk with custom audio
    await museTalkLipSync(tempVideo, customAudioPath, outputPath);

    // Cleanup
    fs.unlinkSync(tempVideo);

    console.log('\n✅ Pipeline complete!');
    console.log(`Output: ${outputPath}`);

  } catch (err) {
    console.error('\n❌ Pipeline failed:', err.message);
  }
}

// CLI
const tavusKey = process.argv[2];
const personaId = process.argv[3];
const script = process.argv[4];
const audioPath = process.argv[5];
const outputPath = process.argv[6] || 'output.mp4';

if (!tavusKey || !personaId || !script || !audioPath) {
  console.log('Tavus → MuseTalk Pipeline\n');
  console.log('Usage:');
  console.log('  node pipeline-tavus-musetalk.js <tavus_key> <persona_id> <script> <custom_audio.wav> [output.mp4]\n');
  console.log('Prerequisites:');
  console.log('  - Tavus API key (get from tavus.io)');
  console.log('  - Tavus persona ID (create at tavus.io)');
  console.log('  - Custom audio file (WAV/MP3, < 60 sec)');
  console.log('\nWhy this pipeline?');
  console.log('  1. Tavus generates realistic avatar video');
  console.log('  2. MuseTalk re-syncs with YOUR custom audio');
  console.log('  3. Result: Avatar + your exact audio\n');
  process.exit(0);
}

runPipeline({ tavusKey, personaId, script, customAudioPath: audioPath, outputPath });
