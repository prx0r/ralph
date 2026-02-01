/**
 * Test TTS workflow - Quick validation without full pipeline
 */

const { generateTTSFile, pickVoiceForCharacter, VOICES } = require('./tts-generator');

async function testTTS() {
  console.log('🧪 Testing TTS Workflow\n');
  console.log('========================\n');

  // Test voice selection
  console.log('🎭 Voice Selection Tests:');
  const characters = [
    'big brown bear',
    'cute anime cat girl',
    'futuristic robot',
    'professional business woman',
    'wise old wizard'
  ];

  for (const char of characters) {
    const voice = pickVoiceForCharacter(char);
    console.log(`  "${char}" → ${voice}`);
  }

  // Test TTS generation
  console.log('\n🔊 TTS Generation Test:');
  const testText = "Hello! I am your avatar, ready to speak.";

  try {
    const outputPath = './test-tts-output.wav';
    await generateTTSFile(testText, outputPath, { voice: 'af_heart' });
    console.log('\n✅ TTS test complete! Check:', outputPath);
  } catch (err) {
    console.error('\n❌ TTS test failed:', err.message);
  }
}

// Run test
testTTS().catch(console.error);
