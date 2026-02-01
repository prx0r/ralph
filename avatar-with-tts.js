/**
 * Avatar Pipeline with TTS Integration
 * Text → TTS → Image → Video → Lip Sync
 */

const fs = require('fs');
const { expandCharacterProfile, generatePrompts } = require('./smart-prompt-engine');
const { generateTTSFile, pickVoiceForCharacter } = require('./tts-generator');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

const ENDPOINTS = {
  huanyin: 'https://chutes-hunyuan-image-3.chutes.ai/generate',
  wan22: 'https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate',
  musetalk: 'https://chutes-musetalk.chutes.ai/generate'
};

/**
 * Step 1: Generate TTS audio
 */
async function generateAudio(text, characterType, outputDir) {
  console.log('\n🔊 Step 1: Generating TTS audio...');

  const voice = pickVoiceForCharacter(characterType);
  const audioPath = `${outputDir}/audio.wav`;

  await generateTTSFile(text, audioPath, { voice });

  console.log(`  Voice: ${voice}`);
  return audioPath;
}

/**
 * Step 2: Generate avatar image
 */
async function generateImage(profile) {
  console.log('\n🎨 Step 2: Generating avatar image...');

  const prompts = generatePrompts(profile);
  console.log('  Prompt:', prompts.image.substring(0, 80) + '...');

  const payload = {
    prompt: prompts.image,
    size: '1024x1024',
    steps: 20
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
  console.log(`  ✅ Image generated: ${(buffer.byteLength / 1024).toFixed(2)} KB`);
  return Buffer.from(buffer);
}

/**
 * Step 3: Convert image to video
 */
async function imageToVideo(imageB64, profile) {
  console.log('\n🎬 Step 3: Converting image to video...');

  const prompts = generatePrompts(profile);
  console.log('  Prompt:', prompts.video.substring(0, 80) + '...');

  const payload = {
    prompt: prompts.video,
    image: imageB64,
    fps: 16,
    frames: 81,
    resolution: '480p',
    fast: true,
    guidance_scale: 1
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
  console.log(`  ✅ Video generated: ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`);
  return Buffer.from(buffer);
}

/**
 * Step 4: Lip sync video with audio
 */
async function lipSync(videoB64, audioPath) {
  console.log('\n🎭 Step 4: Applying lip sync...');

  const audioData = fs.readFileSync(audioPath);
  const audioB64 = audioData.toString('base64');

  const payload = {
    video_input: videoB64,
    audio_input: audioB64,
    fps: 25,
    batch_size: 8,
    extra_margin: 10,
    parsing_mode: 'jaw',
    left_cheek_width: 90,
    right_cheek_width: 90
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
  console.log(`  ✅ Lip sync complete: ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`);
  return Buffer.from(buffer);
}

/**
 * Full pipeline: Text + Description → Avatar video
 */
async function createAvatarWithTTS(text, description, outputPath = './avatar-video.mp4') {
  console.log('🚀 Avatar Pipeline with TTS');
  console.log('============================\n');
  console.log(`Description: "${description}"`);
  console.log(`Text: "${text}"`);
  console.log(`Output: ${outputPath}\n`);

  const outputDir = outputPath.replace('.mp4', '');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Step 1: Generate TTS
  const audioPath = await generateAudio(text, description, outputDir);

  // Step 2: Create character profile
  console.log('\n🧠 Analyzing character description...');
  const profile = expandCharacterProfile(description);
  console.log(`  Subject: ${profile.subject}`);
  console.log(`  Style: ${profile.style}`);

  // Step 3: Generate image
  const imageData = await generateImage(profile);
  const imagePath = `${outputDir}/avatar.png`;
  fs.writeFileSync(imagePath, imageData);
  const imageB64 = imageData.toString('base64');

  // Step 4: Image to video
  const videoData = await imageToVideo(imageB64, profile);
  const videoPath = `${outputDir}/silent.mp4`;
  fs.writeFileSync(videoPath, videoData);
  const videoB64 = videoData.toString('base64');

  // Step 5: Lip sync
  const finalVideo = await lipSync(videoB64, audioPath);
  fs.writeFileSync(outputPath, finalVideo);

  // Cleanup temp files
  fs.unlinkSync(audioPath);
  fs.unlinkSync(videoPath);

  console.log('\n' + '='.repeat(50));
  console.log('🎉 Avatar video created!');
  console.log('='.repeat(50));
  console.log(`Output: ${outputPath}`);
  console.log(`Avatar: ${profile.subject}`);
  console.log(`Size: ${(finalVideo.length / 1024 / 1024).toFixed(2)} MB`);

  return {
    outputPath,
    profile,
    files: {
      image: imagePath,
      finalVideo: outputPath
    }
  };
}

// CLI
const text = process.argv[2];
const description = process.argv[3];
const outputPath = process.argv[4] || './avatar-video.mp4';

if (!text || !description) {
  console.log('🚀 Avatar Pipeline with TTS\n');
  console.log('Usage:');
  console.log('  node avatar-with-tts.js "<text>" "<description>" [output.mp4]\n');
  console.log('Examples:');
  console.log('  node avatar-with-tts.js "Hello, I am a big brown bear!" "big brown bear"');
  console.log('  node avatar-with-tts.js "Welcome to the presentation" "professional business woman" ./presentation.mp4\n');
  console.log('Flow:');
  console.log('  1. Generate TTS audio from text');
  console.log('  2. Generate avatar image from description');
  console.log('  3. Animate image to video');
  console.log('  4. Lip sync video to audio');
  process.exit(0);
}

createAvatarWithTTS(text, description, outputPath)
  .then(() => console.log('\n✅ Complete!'))
  .catch(err => {
    console.error('\n❌ Pipeline failed:', err.message);
    process.exit(1);
  });
