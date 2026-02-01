/**
 * Self-Designing Agent Pipeline
 * Huanyin (Image) → Wan2.2 I2V (Video) → MuseTalk (Lip Sync)
 */

const fs = require('fs');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

const ENDPOINTS = {
  huanyin: 'https://chutes-hunyuan-image-3.chutes.ai/generate',
  wan22: 'https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate',
  musetalk: 'https://chutes-musetalk.chutes.ai/generate'
};

// Step 1: Generate avatar image with Huanyin
async function generateImage(prompt, options = {}) {
  console.log('🎨 Generating avatar image...');

  const payload = {
    prompt,
    seed: options.seed || null,
    size: options.size || '1024x1024',
    steps: options.steps || 20
  };

  const response = await fetch(ENDPOINTS.huanyin, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Image generation failed: ${response.status} - ${error}`);
  }

  const buffer = await response.arrayBuffer();
  console.log(`✅ Image generated: ${(buffer.byteLength / 1024).toFixed(2)} KB`);
  return Buffer.from(buffer);
}

// Step 2: Convert image to video with Wan2.2
async function imageToVideo(imageB64, prompt, options = {}) {
  console.log('🎬 Converting image to video...');

  const payload = {
    prompt,
    image: imageB64,
    fps: options.fps || 16,
    frames: options.frames || 81,
    resolution: options.resolution || '480p',
    fast: options.fast !== false,
    guidance_scale: options.guidance_scale || 1,
    guidance_scale_2: options.guidance_scale_2 || 1,
    seed: options.seed || null
  };

  const response = await fetch(ENDPOINTS.wan22, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Video generation failed: ${response.status} - ${error}`);
  }

  const buffer = await response.arrayBuffer();
  console.log(`✅ Video generated: ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`);
  return Buffer.from(buffer);
}

// Step 3: Lip sync with MuseTalk
async function lipSync(videoB64, audioB64, options = {}) {
  console.log('🎭 Applying lip sync...');

  const payload = {
    video_input: videoB64,
    audio_input: audioB64,
    fps: options.fps || 25,
    batch_size: options.batch_size || 8,
    extra_margin: options.extra_margin || 10,
    parsing_mode: options.parsing_mode || 'jaw',
    left_cheek_width: options.left_cheek_width || 90,
    right_cheek_width: options.right_cheek_width || 90
  };

  const response = await fetch(ENDPOINTS.musetalk, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Lip sync failed: ${response.status} - ${error}`);
  }

  const buffer = await response.arrayBuffer();
  console.log(`✅ Lip sync complete: ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`);
  return Buffer.from(buffer);
}

// Full pipeline: Avatar image → Video → Lip sync
async function createAvatarVideo(config) {
  const {
    imagePrompt,
    videoPrompt,
    audioPath,
    outputPath = 'output-avatar.mp4',
    saveIntermediate = false,
    imageOptions = {},
    videoOptions = {},
    lipSyncOptions = {}
  } = config;

  console.log('🚀 Starting Agent Self-Design Pipeline\n');
  console.log(`Image: ${imagePrompt.substring(0, 60)}...`);
  console.log(`Video: ${videoPrompt.substring(0, 60)}...`);
  console.log(`Audio: ${audioPath}`);
  console.log('');

  // Step 1: Generate avatar image
  const imageData = await generateImage(imagePrompt, imageOptions);
  const imageB64 = imageData.toString('base64');

  if (saveIntermediate) {
    const imagePath = `${outputPath}.avatar.png`;
    fs.writeFileSync(imagePath, imageData);
    console.log(`   Saved: ${imagePath}\n`);
  }

  // Step 2: Image to video
  const videoData = await imageToVideo(imageB64, videoPrompt, videoOptions);
  const videoB64 = videoData.toString('base64');

  if (saveIntermediate) {
    const videoPath = `${outputPath}.silent.mp4`;
    fs.writeFileSync(videoPath, videoData);
    console.log(`   Saved: ${videoPath}\n`);
  }

  // Step 3: Lip sync
  const audioData = fs.readFileSync(audioPath);
  const audioB64 = audioData.toString('base64');

  const finalVideo = await lipSync(videoB64, audioB64, lipSyncOptions);

  // Save final video
  fs.writeFileSync(outputPath, finalVideo);
  console.log(`\n🎉 Final avatar video saved: ${outputPath}`);
  console.log(`   Size: ${(finalVideo.length / 1024 / 1024).toFixed(2)} MB`);

  return outputPath;
}

// CLI
const imagePrompt = process.argv[2];
const videoPrompt = process.argv[3];
const audioPath = process.argv[4];
const outputPath = process.argv[5] || 'output-avatar.mp4';

if (!imagePrompt || !videoPrompt || !audioPath) {
  console.log('🚀 Agent Self-Designing Pipeline\n');
  console.log('Pipeline: Huanyin Image → Wan2.2 Video → MuseTalk Lip Sync\n');
  console.log('Usage:');
  console.log('  node agent-pipeline.js <image_prompt> <video_prompt> <audio_file> [output.mp4]\n');
  console.log('Options:');
  console.log('  image_prompt    Description for avatar image (Huanyin)');
  console.log('  video_prompt    Description for video animation (Wan2.2)');
  console.log('  audio_file      Path to audio file (WAV/MP3) for lip sync');
  console.log('  output.mp4      Output path (default: output-avatar.mp4)\n');
  console.log('Examples:');
  console.log('  # Create a philosopher avatar');
  console.log('  node agent-pipeline.js \\\');
  console.log('    "A wise philosopher with kind eyes, portrait, soft lighting" \\\');
  console.log('    "The philosopher speaking thoughtfully" \\\');
  console.log('    ./philosophy-speech.wav \\\');
  console.log('    ./philosopher.mp4');
  console.log('');
  console.log('  # Create a tech presenter');
  console.log('  node agent-pipeline.js \\\');
  console.log('    "Professional tech presenter, energetic, modern studio, 4k" \\\');
  console.log('    "The presenter explaining enthusiastically with hand gestures" \\\');
  console.log('    ./tech-review.wav');
  process.exit(0);
}

// Validate audio file
if (!fs.existsSync(audioPath)) {
  console.error(`❌ Audio file not found: ${audioPath}`);
  process.exit(1);
}

// Run pipeline
const config = {
  imagePrompt,
  videoPrompt,
  audioPath,
  outputPath,
  saveIntermediate: true,
  imageOptions: {
    size: '1024x1024',
    steps: 20
  },
  videoOptions: {
    resolution: '480p',
    frames: 81,
    fps: 16,
    fast: true
  },
  lipSyncOptions: {
    fps: 25,
    batch_size: 8,
    parsing_mode: 'jaw'
  }
};

createAvatarVideo(config).catch(err => {
  console.error('\n❌ Pipeline failed:', err.message);
  process.exit(1);
});
