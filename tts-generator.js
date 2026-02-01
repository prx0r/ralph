/**
 * TTS Generator using Chutes.ai Kokoro API
 * Generates audio from text for avatar videos
 */

const fs = require('fs');
const path = require('path');

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';
const TTS_ENDPOINT = 'https://chutes-kokoro.chutes.ai/speak';

// Available Kokoro voices
const VOICES = [
  // American female
  'af_heart', 'af_alloy', 'af_aoede', 'af_bella', 'af_jessica',
  'af_kore', 'af_nicole', 'af_nova', 'af_river', 'af_sarah', 'af_sky',
  // American male
  'am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam',
  'am_michael', 'am_onyx', 'am_puck', 'am_santa',
  // British female
  'bf_alice', 'bf_emma', 'bf_isabella', 'bf_lily',
  // British male
  'bm_daniel', 'bm_fable', 'bm_george', 'bm_lewis'
];

/**
 * Generate TTS audio from text
 */
async function generateTTS(text, options = {}) {
  console.log('🔊 Generating TTS audio...');
  console.log(`  Text: "${text.substring(0, 60)}${text.length > 60 ? '...' : ''}"`);

  const voice = options.voice || 'af_heart';
  const speed = options.speed || 1.0;

  const payload = {
    text: text,
    voice: voice,
    speed: speed
  };

  const response = await fetch(TTS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CHUTES_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`TTS failed: ${response.status} - ${error}`);
  }

  const buffer = await response.arrayBuffer();
  console.log(`  ✅ Audio generated: ${(buffer.byteLength / 1024).toFixed(2)} KB`);
  return Buffer.from(buffer);
}

/**
 * Generate TTS and save to file
 */
async function generateTTSFile(text, outputPath, options = {}) {
  const audioData = await generateTTS(text, options);
  fs.writeFileSync(outputPath, audioData);
  console.log(`  💾 Saved: ${outputPath}`);
  return outputPath;
}

/**
 * Pick a voice based on character type
 */
function pickVoiceForCharacter(characterType, gender = 'auto') {
  const lower = characterType.toLowerCase();

  // Character-based voice selection
  if (lower.includes('bear') || lower.includes('wizard') || lower.includes('old')) {
    return 'am_fenrir'; // Deep male voice
  }
  if (lower.includes('cat') || lower.includes('cute') || lower.includes('friendly')) {
    return 'af_bella'; // Warm female voice
  }
  if (lower.includes('robot') || lower.includes('ai')) {
    return 'am_adam'; // Clear male robotic
  }
  if (lower.includes('professional') || lower.includes('business')) {
    return 'bf_emma'; // Professional British
  }

  // Default
  return gender === 'male' ? 'am_adam' : 'af_heart';
}

module.exports = {
  generateTTS,
  generateTTSFile,
  pickVoiceForCharacter,
  VOICES
};

// CLI usage
if (require.main === module) {
  const text = process.argv[2];
  const outputPath = process.argv[3] || './output.wav';
  const voice = process.argv[4] || 'af_heart';

  if (!text) {
    console.log('🔊 TTS Generator\n');
    console.log('Usage:');
    console.log('  node tts-generator.js "<text>" [output.wav] [voice]\n');
    console.log('Examples:');
    console.log('  node tts-generator.js "Hello, I am a big brown bear" ./bear.wav');
    console.log('  node tts-generator.js "Welcome to the presentation" ./intro.wav bf_emma\n');
    console.log('Available voices:');
    console.log('  Female: af_heart, af_bella, bf_emma, bf_alice');
    console.log('  Male: am_adam, am_fenrir, bm_daniel, bm_george');
    process.exit(0);
  }

  generateTTSFile(text, outputPath, { voice })
    .then(() => console.log('\n✅ TTS complete!'))
    .catch(err => {
      console.error('\n❌ TTS failed:', err.message);
      process.exit(1);
    });
}
