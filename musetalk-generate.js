/**
 * MuseTalk Generator - Working Version
 * Generates lip-synced video from your video + audio files
 */

const fs = require('fs');
const path = require('path');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const ENDPOINT = 'https://chutes-musetalk.chutes.ai/generate';

async function generateLipSync(videoPath, audioPath, options = {}) {
  console.log('🎭 MuseTalk Lip Sync Generator');
  console.log('================================\n');

  // Validate files exist
  if (!fs.existsSync(videoPath)) {
    console.error(`❌ Video file not found: ${videoPath}`);
    return;
  }
  if (!fs.existsSync(audioPath)) {
    console.error(`❌ Audio file not found: ${audioPath}`);
    return;
  }

  // Check file sizes
  const videoStats = fs.statSync(videoPath);
  const audioStats = fs.statSync(audioPath);
  const videoSizeMB = videoStats.size / (1024 * 1024);
  const audioSizeMB = audioStats.size / (1024 * 1024);

  console.log(`Video: ${path.basename(videoPath)} (${videoSizeMB.toFixed(2)} MB)`);
  console.log(`Audio: ${path.basename(audioPath)} (${audioSizeMB.toFixed(2)} MB)`);

  // Validate size limits
  if (videoSizeMB > 100) {
    console.error('❌ Video exceeds 100MB limit');
    return;
  }
  if (audioSizeMB > 100) {
    console.error('❌ Audio exceeds 100MB limit');
    return;
  }

  // Read and encode files
  console.log('\n📖 Encoding files to base64...');
  const videoData = fs.readFileSync(videoPath);
  const audioData = fs.readFileSync(audioPath);

  const videoB64 = videoData.toString('base64');
  const audioB64 = audioData.toString('base64');

  // Build payload
  const payload = {
    video_input: videoB64,
    audio_input: audioB64,
    fps: options.fps || 25,
    batch_size: options.batchSize || 8,
    extra_margin: options.extraMargin || 10,
    parsing_mode: options.parsingMode || 'jaw',
    left_cheek_width: options.leftCheekWidth || 90,
    right_cheek_width: options.rightCheekWidth || 90
  };

  console.log('\n📤 Sending to MuseTalk API...');
  console.log('   This can take 1-5 minutes depending on video length...');
  console.log('   Processing: face detection → audio analysis → lip sync → blending\n');

  const startTime = Date.now();

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CHUTES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n⏱️  Response received in ${elapsed}s`);
    console.log(`Status: ${response.status}`);

    if (response.ok) {
      // Get the video blob
      const arrayBuffer = await response.arrayBuffer();
      const outputPath = options.output || `musetalk-output-${Date.now()}.mp4`;

      fs.writeFileSync(outputPath, Buffer.from(arrayBuffer));

      const outputSizeMB = (arrayBuffer.byteLength / 1024 / 1024).toFixed(2);
      console.log('\n✅ SUCCESS!');
      console.log(`   Output saved: ${outputPath}`);
      console.log(`   Size: ${outputSizeMB} MB`);
      console.log(`   Processing time: ${elapsed}s`);

      return outputPath;
    } else {
      // Error response
      const text = await response.text();
      console.error('\n❌ Generation failed:');
      try {
        const error = JSON.parse(text);
        console.error(`   ${JSON.stringify(error, null, 2)}`);
      } catch {
        console.error(`   ${text.substring(0, 300)}`);
      }
    }
  } catch (err) {
    console.error(`\n❌ Request error: ${err.message}`);
  }
}

// CLI usage
const videoPath = process.argv[2];
const audioPath = process.argv[3];
const outputPath = process.argv[4];

if (!videoPath || !audioPath) {
  console.log('🎭 MuseTalk Lip Sync Generator\n');
  console.log('Usage:');
  console.log('  node musetalk-generate.js <video.mp4> <audio.wav> [output.mp4]\n');
  console.log('Requirements:');
  console.log('  - Video: MP4/AVI/MOV/MKV (max 100MB, face must be visible)');
  console.log('  - Audio: WAV/MP3/M4A/AAC (max 60 seconds, max 100MB)');
  console.log('\nOptions (via command line, edit script to change):');
  console.log('  fps: 25 (output frame rate)');
  console.log('  batch_size: 8 (inference batch size)');
  console.log('  extra_margin: 10 (face crop margin)');
  console.log('  parsing_mode: "jaw" (face blending mode: jaw/face/full)');
  console.log('  left_cheek_width: 90');
  console.log('  right_cheek_width: 90');
  console.log('\nExample:');
  console.log('  node musetalk-generate.js ./face-video.mp4 ./voice.wav ./output.mp4');
  process.exit(0);
}

// Run with options
generateLipSync(videoPath, audioPath, {
  output: outputPath
});
