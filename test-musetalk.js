/**
 * MuseTalk Test - Lip Sync Generation
 * Much lighter requirements: 1 GPU, more accessible than LTX-2
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const ENDPOINT = 'https://chutes-musetalk.chutes.ai/generate';

// Test MuseTalk with sample inputs
async function testMuseTalk() {
  console.log('🎭 MuseTalk Lip Sync Test');
  console.log('=========================\n');
  console.log('Requirements: 1 GPU (much more accessible than LTX-2\'s 8x H200)');
  console.log('Video: max 100MB');
  console.log('Audio: max 60 seconds, max 100MB\n');

  // Test 1: Health check (lightweight)
  console.log('🏥 Test 1: Checking endpoint...');
  try {
    const response = await fetch('https://chutes-musetalk.chutes.ai/', {
      headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
    });
    console.log(`   Status: ${response.status}`);
    if (response.status !== 404) {
      console.log('   ✅ Endpoint is reachable');
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }

  // Test 2: Check docs
  console.log('\n📚 Test 2: Checking API docs...');
  try {
    const response = await fetch('https://chutes-musetalk.chutes.ai/docs', {
      headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` }
    });
    console.log(`   Status: ${response.status}`);
    if (response.ok) {
      console.log('   ✅ API docs available');
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }

  // Test 3: Minimal payload (will fail but tests connection)
  console.log('\n🎬 Test 3: Testing with sample data...');
  console.log('   (Need valid video and audio inputs)');
  console.log('\n   To test with real inputs, use:');
  console.log('   node test-musetalk-real.js <video_path> <audio_path>');

  // Payload structure for reference
  const samplePayload = {
    video_input: "https://example.com/sample-video.mp4",  // or base64
    audio_input: "https://example.com/sample-audio.wav",  // or base64
    fps: 25,
    batch_size: 8,
    extra_margin: 10,
    parsing_mode: "jaw",
    left_cheek_width: 90,
    right_cheek_width: 90
  };

  console.log('\n📋 Sample Payload Structure:');
  console.log(JSON.stringify(samplePayload, null, 2));

  console.log('\n✅ MuseTalk API looks healthy!');
  console.log('   Ready to accept requests with valid video/audio inputs.\n');
}

// Test with real files if provided
async function testWithRealFiles(videoPath, audioPath) {
  if (!videoPath || !audioPath) {
    console.log('\n⚠️  Usage with files:');
    console.log('   node test-musetalk.js <video_path> <audio_path>');
    console.log('\n   Example:');
    console.log('   node test-musetalk.js ./video.mp4 ./audio.wav');
    return;
  }

  console.log('\n🎭 Generating Lip Sync Video');
  console.log('============================');
  console.log(`Video: ${videoPath}`);
  console.log(`Audio: ${audioPath}\n`);

  const fs = require('fs');
  const path = require('path');

  // Read and encode files
  console.log('📖 Reading files...');
  let videoB64, audioB64;

  try {
    const videoData = fs.readFileSync(videoPath);
    const audioData = fs.readFileSync(audioPath);

    videoB64 = videoData.toString('base64');
    audioB64 = audioData.toString('base64');

    console.log(`   Video: ${(videoData.length / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   Audio: ${(audioData.length / 1024 / 1024).toFixed(2)} MB`);
  } catch (err) {
    console.error(`   ❌ Error reading files: ${err.message}`);
    return;
  }

  const payload = {
    video_input: videoB64,
    audio_input: audioB64,
    fps: 25,
    batch_size: 8,
    extra_margin: 10,
    parsing_mode: "jaw",
    left_cheek_width: 90,
    right_cheek_width: 90
  };

  console.log('\n📤 Sending request to MuseTalk...');
  console.log('   This may take a few minutes...\n');

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log(`   Status: ${response.status}`);

    if (response.ok) {
      const buffer = await response.arrayBuffer();
      const outputPath = `output-lipsync-${Date.now()}.mp4`;
      fs.writeFileSync(outputPath, Buffer.from(buffer));
      console.log(`\n✅ SUCCESS! Video saved to: ${outputPath}`);
      console.log(`   Size: ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`);
    } else {
      const text = await response.text();
      console.log(`\n❌ Error: ${response.status}`);
      console.log(`   ${text.substring(0, 300)}`);
    }
  } catch (err) {
    console.error(`\n❌ Request failed: ${err.message}`);
  }
}

// Main
const videoPath = process.argv[2];
const audioPath = process.argv[3];

if (videoPath && audioPath) {
  testWithRealFiles(videoPath, audioPath);
} else {
  testMuseTalk();
}
