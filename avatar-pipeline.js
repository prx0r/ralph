/**
 * Simple Avatar Pipeline: Audio → MuseTalk (needs existing video)
 * 
 * This script creates a lip-synced video using MuseTalk.
 * You need to provide:
 * 1. A video file with a face (can be real footage or AI-generated)
 * 2. An audio file (speech)
 */

const fs = require('fs');
const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

/**
 * Step 1: Generate lip-synced video with MuseTalk
 */
async function museTalkLipSync(videoPath, audioPath, outputPath = 'output-lipsync.mp4') {
  console.log('🎭 MuseTalk Lip Sync');
  console.log('===================\n');

  // Validate files
  if (!fs.existsSync(videoPath)) {
    console.error(`❌ Video not found: ${videoPath}`);
    return null;
  }
  if (!fs.existsSync(audioPath)) {
    console.error(`❌ Audio not found: ${audioPath}`);
    return null;
  }

  const videoStats = fs.statSync(videoPath);
  const audioStats = fs.statSync(audioPath);
  
  console.log(`Input Video: ${videoPath} (${(videoStats.size/1024/1024).toFixed(2)} MB)`);
  console.log(`Input Audio: ${audioPath} (${(audioStats.size/1024/1024).toFixed(2)} MB)`);

  // Read and encode
  console.log('\n📖 Encoding...');
  const videoB64 = fs.readFileSync(videoPath).toString('base64');
  const audioB64 = fs.readFileSync(audioPath).toString('base64');

  // Call MuseTalk
  console.log('\n📤 Sending to MuseTalk (this takes 1-5 mins)...');
  
  const start = Date.now();
  const response = await fetch('https://chutes-musetalk.chutes.ai/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      video_input: videoB64,
      audio_input: audioB64,
      fps: 25,
      batch_size: 8,
      extra_margin: 10,
      parsing_mode: 'jaw',
      left_cheek_width: 90,
      right_cheek_width: 90
    })
  });

  const elapsed = ((Date.now() - start) / 1000 / 60).toFixed(1);
  console.log(`\n⏱️  Done in ${elapsed} minutes`);

  if (!response.ok) {
    const error = await response.text();
    console.error(`❌ Failed: ${error.substring(0, 200)}`);
    return null;
  }

  // Save output
  const buffer = await response.arrayBuffer();
  fs.writeFileSync(outputPath, Buffer.from(buffer));
  
  console.log(`✅ Saved: ${outputPath} (${(buffer.byteLength/1024/1024).toFixed(2)} MB)`);
  return outputPath;
}

// CLI
const video = process.argv[2];
const audio = process.argv[3];
const output = process.argv[4] || 'output-lipsync.mp4';

if (!video || !audio) {
  console.log('🎭 MuseTalk Avatar Pipeline\n');
  console.log('Usage:');
  console.log('  node avatar-pipeline.js <video.mp4> <audio.wav> [output.mp4]\n');
  console.log('Workflow:');
  console.log('  1. Get/create a video with a face');
  console.log('     - Record yourself');
  console.log('     - Use AI-generated video (Wan2.1, etc)');
  console.log('     - Download stock footage');
  console.log('  2. Get/create audio');
  console.log('     - Record your voice');
  console.log('     - Use TTS (ElevenLabs, OpenAI, etc)');
  console.log('  3. Run this script to lip-sync them\n');
  console.log('Example:');
  console.log('  node avatar-pipeline.js ./avatar.mp4 ./speech.wav ./final.mp4');
  process.exit(0);
}

museTalkLipSync(video, audio, output);
