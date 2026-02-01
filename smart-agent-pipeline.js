/**
 * Smart Agent Self-Design Pipeline
 * "I want to be a big brown bear" → Full avatar video
 */

const fs = require('fs');
const { expandCharacterProfile, generatePrompts } = require('./smart-prompt-engine');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

const ENDPOINTS = {
  huanyin: 'https://chutes-hunyuan-image-3.chutes.ai/generate',
  wan22: 'https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate',
  musetalk: 'https://chutes-musetalk.chutes.ai/generate'
};

/**
 * Step 1: Generate avatar image with smart prompts
 */
async function generateSmartImage(profile) {
  console.log('\n🎨 Step 1: Generating avatar image...');
  
  const prompts = generatePrompts(profile);
  
  console.log('  Smart prompt:', prompts.image.substring(0, 80) + '...');
  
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
 * Step 2: Convert image to video
 */
async function imageToVideo(imageB64, profile) {
  console.log('\n🎬 Step 2: Converting image to video...');
  
  const prompts = generatePrompts(profile);
  
  console.log('  Motion prompt:', prompts.video.substring(0, 80) + '...');
  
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
 * Step 3: Lip sync with MuseTalk
 */
async function lipSync(videoB64, audioB64) {
  console.log('\n🎭 Step 3: Applying lip sync...');
  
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
 * Full smart pipeline: Simple description → Avatar video
 */
async function smartAvatarPipeline(simpleDescription, audioPath, outputPath = 'smart-avatar.mp4') {
  console.log('🚀 Smart Agent Self-Design Pipeline');
  console.log('====================================\n');
  console.log(`"${simpleDescription}"`);
  console.log(`Audio: ${audioPath}`);
  console.log(`Output: ${outputPath}\n`);

  // Validate audio
  if (!fs.existsSync(audioPath)) {
    throw new Error(`Audio file not found: ${audioPath}`);
  }

  // Step 1: Expand simple description to character profile
  console.log('🧠 Analyzing character description...');
  const profile = expandCharacterProfile(simpleDescription);
  
  console.log('\n  Character Profile:');
  console.log(`  - Subject: ${profile.subject}`);
  console.log(`  - Style: ${profile.style}`);
  console.log(`  - Appearance: ${profile.appearance.slice(0, 3).join(', ')}`);
  console.log(`  - Personality: ${profile.personality.join(', ')}`);

  const prompts = generatePrompts(profile);
  
  console.log('\n  Full Image Prompt:');
  console.log(`  "${prompts.image}"`);
  
  console.log('\n  Full Video Prompt:');
  console.log(`  "${prompts.video}"`);

  // Step 2: Generate image
  const imageData = await generateSmartImage(profile);
  const imageB64 = imageData.toString('base64');
  
  // Save intermediate (optional)
  const imagePath = `${outputPath}.avatar.png`;
  fs.writeFileSync(imagePath, imageData);
  console.log(`  Saved: ${imagePath}`);

  // Step 3: Image to video
  const videoData = await imageToVideo(imageB64, profile);
  const videoB64 = videoData.toString('base64');
  
  // Save intermediate (optional)
  const videoPath = `${outputPath}.silent.mp4`;
  fs.writeFileSync(videoPath, videoData);
  console.log(`  Saved: ${videoPath}`);

  // Step 4: Lip sync
  const audioData = fs.readFileSync(audioPath);
  const audioB64 = audioData.toString('base64');
  
  const finalVideo = await lipSync(videoB64, audioB64);

  // Save final
  fs.writeFileSync(outputPath, finalVideo);
  
  console.log('\n' + '='.repeat(50));
  console.log('🎉 Avatar created successfully!');
  console.log('='.repeat(50));
  console.log(`Avatar: ${profile.subject}`);
  console.log(`Style: ${profile.style}`);
  console.log(`Output: ${outputPath}`);
  console.log(`Size: ${(finalVideo.length / 1024 / 1024).toFixed(2)} MB`);
  console.log('');
  console.log('Your agent can now use this avatar for:');
  console.log('  - Video responses');
  console.log('  - Live streaming');
  console.log('  - Social media content');
  console.log('  - Presentations');

  return {
    profile,
    prompts,
    outputPath,
    files: {
      image: imagePath,
      silentVideo: videoPath,
      finalVideo: outputPath
    }
  };
}

// CLI
const description = process.argv[2];
const audioPath = process.argv[3];
const outputPath = process.argv[4] || 'smart-avatar.mp4';

if (!description || !audioPath) {
  console.log('🚀 Smart Agent Self-Design Pipeline\n');
  console.log('Usage:');
  console.log('  node smart-agent-pipeline.js <description> <audio_file> [output.mp4]\n');
  console.log('Examples:');
  console.log('  node smart-agent-pipeline.js "i want to be a big brown bear" ./growl.wav');
  console.log('  node smart-agent-pipeline.js "a cute anime cat girl" ./meow.wav ./cat.mp4');
  console.log('  node smart-agent-pipeline.js "wise old wizard" ./spell.wav ./wizard.mp4\n');
  console.log('Description tips:');
  console.log('  - Animals: bear, cat, dog, wolf, fox, etc.');
  console.log('  - Characters: wizard, robot, pirate, ninja, etc.');
  console.log('  - Styles: anime, cartoon, realistic, 3d render');
  console.log('  - Traits: cute, cool, friendly, mysterious, etc.\n');
  process.exit(0);
}

// Run pipeline
smartAvatarPipeline(description, audioPath, outputPath)
  .then(result => {
    console.log('\n✅ Pipeline complete!');
  })
  .catch(err => {
    console.error('\n❌ Pipeline failed:', err.message);
    process.exit(1);
  });
