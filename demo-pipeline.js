/**
 * Demo: Smart Agent Self-Design Pipeline
 * Shows the full flow from simple description to prompts
 */

const { expandCharacterProfile, generatePrompts } = require('./smart-prompt-engine');

console.log('Smart Agent Self-Design Pipeline Demo');
console.log('=====================================\n');

// Example: The "big brown bear" request
const userInput = process.argv[2] || 'i want to be a big brown bear for my avatar';

console.log('User says:');
console.log(`  "${userInput}"\n`);

// Step 1: Expand to character profile
console.log('Step 1: Expanding to character profile...');
const profile = expandCharacterProfile(userInput);

console.log('\nGenerated Profile:');
console.log(`  Concept: ${profile.concept}`);
console.log(`  Subject: ${profile.subject}`);
console.log(`  Style: ${profile.style}`);
console.log(`  Appearance: ${profile.appearance.join(', ')}`);
console.log(`  Personality: ${profile.personality.join(', ')}`);
console.log(`  Pose: ${profile.pose}`);
console.log(`  Lighting: ${profile.lighting}`);

// Step 2: Generate prompts
console.log('\nStep 2: Generating AI prompts...\n');
const prompts = generatePrompts(profile);

console.log('IMAGE PROMPT (for Huanyin):');
console.log('-'.repeat(70));
console.log(prompts.image);
console.log('-'.repeat(70));

console.log('\nVIDEO PROMPT (for Wan2.2):');
console.log('-'.repeat(70));
console.log(prompts.video);
console.log('-'.repeat(70));

// Step 3: Show pipeline
console.log('\nStep 3: Pipeline Execution:');
console.log('  1. Send image prompt to Huanyin → Get avatar image');
console.log('  2. Send image + video prompt to Wan2.2 → Get animated video');
console.log('  3. Send video + audio to MuseTalk → Get lip-synced final video');

console.log('\nResult:');
console.log('  Your "big brown bear" is now a talking avatar!');
console.log('\nTo actually generate, run:');
console.log('  node smart-agent-pipeline.js "your description" ./your-audio.wav');
