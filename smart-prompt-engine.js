/**
 * Smart Prompt Engineering for Agent Self-Design
 * Takes simple natural language input and expands to professional prompts
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Simple input → Detailed character profile
function expandCharacterProfile(simpleDescription) {
  const lower = simpleDescription.toLowerCase();

  // Detect gender from description
  let gender = null;
  if (lower.includes('male') || lower.includes('man') || lower.includes('boy') || lower.includes('guy') || lower.includes('he') || lower.includes('his') || lower.includes('him')) {
    gender = 'male';
  } else if (lower.includes('female') || lower.includes('woman') || lower.includes('girl') || lower.includes('lady') || lower.includes('she') || lower.includes('her') || lower.includes('hers')) {
    gender = 'female';
  }

  // Detect character type
  let profile = {
    concept: simpleDescription,
    subject: '',
    gender: gender,
    appearance: [],
    personality: [],
    style: 'photorealistic',
    lighting: 'soft studio lighting',
    pose: 'facing camera, neutral expression',
    background: 'clean gradient background',
    details: []
  };

  // Parse common descriptors
  if (lower.includes('bear')) {
    profile.subject = 'anthropomorphic bear character';
    profile.appearance = ['thick brown fur', 'friendly round face', 'expressive dark eyes', 'small rounded ears'];
    profile.personality = ['warm', 'approachable', 'gentle giant'];
    profile.details = ['slight smile', 'well-groomed fur texture'];
  } 
  else if (lower.includes('cat') || lower.includes('feline')) {
    profile.subject = 'anthropomorphic cat character';
    profile.appearance = ['sleek fur', 'alert eyes', 'expressive whiskers', 'elegant features'];
    profile.personality = ['curious', 'sophisticated', 'observant'];
  }
  else if (lower.includes('dog') || lower.includes('pup')) {
    profile.subject = 'anthropomorphic dog character';
    profile.appearance = ['friendly face', 'expressive eyes', 'soft fur'];
    profile.personality = ['loyal', 'enthusiastic', 'friendly'];
  }
  else if (lower.includes('robot') || lower.includes('ai') || lower.includes('android')) {
    // Default robot to male if no gender specified, to match voice
    if (!profile.gender) profile.gender = 'male';
    profile.subject = `futuristic AI robot ${profile.gender} character`;
    profile.appearance = ['sleek metallic finish', 'LED accent lights', 'smooth faceplate', 'modern design'];
    profile.personality = ['intelligent', 'helpful', 'advanced'];
    profile.style = '3d render';
  }
  else if (lower.includes('wizard') || lower.includes('mage')) {
    profile.subject = 'wise wizard character';
    profile.appearance = ['flowing robes', 'long beard', 'kind eyes', 'mystical presence'];
    profile.personality = ['wise', 'mysterious', 'knowledgeable'];
    profile.lighting = 'dramatic magical lighting';
  }
  else {
    // Default: treat as human/character description
    profile.subject = 'character';
    profile.appearance = ['distinctive features', 'memorable appearance'];
    profile.personality = ['engaging', 'charismatic'];
  }

  // Extract color hints
  const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown', 'black', 'white', 'gray', 'golden', 'silver'];
  for (const color of colors) {
    if (lower.includes(color)) {
      profile.appearance.unshift(`${color} color scheme`);
      break;
    }
  }

  // Extract size hints
  if (lower.includes('big') || lower.includes('large') || lower.includes('huge')) {
    profile.appearance.push('impressive size', 'commanding presence');
  } else if (lower.includes('small') || lower.includes('tiny') || lower.includes('little')) {
    profile.appearance.push('petite size', 'cute proportions');
  }

  // Extract mood/atmosphere
  if (lower.includes('friendly') || lower.includes('nice') || lower.includes('kind')) {
    profile.personality.push('warm', 'welcoming');
    profile.pose = 'facing camera with warm smile';
  } else if (lower.includes('cool') || lower.includes('awesome')) {
    profile.personality.push('confident', 'stylish');
    profile.pose = 'facing camera with confident expression';
  } else if (lower.includes('cute') || lower.includes('adorable')) {
    profile.personality.push('endearing', 'charming');
    profile.pose = 'facing camera with innocent expression';
  }

  // Style overrides
  if (lower.includes('cartoon') || lower.includes('animated')) {
    profile.style = 'cartoon illustration';
  } else if (lower.includes('anime')) {
    profile.style = 'anime style';
  } else if (lower.includes('realistic') || lower.includes('photo')) {
    profile.style = 'photorealistic';
  } else if (lower.includes('pixel')) {
    profile.style = 'pixel art';
  }

  return profile;
}

// Generate prompts from profile
function generatePrompts(profile) {
  // Add gender to subject if specified
  const genderPrefix = profile.gender ? `${profile.gender} ` : '';

  // Image prompt (static portrait)
  const imagePrompt = `${profile.style} portrait of ${genderPrefix}${profile.subject}. ` +
    `Appearance: ${profile.appearance.join(', ')}. ` +
    `Personality: ${profile.personality.join(', ')}. ` +
    `${profile.pose}. ` +
    `${profile.lighting}, ${profile.background}, high quality, detailed, ` +
    `professional headshot, front-facing, suitable for lip sync animation. ` +
    (profile.details.length ? `Details: ${profile.details.join(', ')}.` : '');

  // Video prompt (motion description)
  const videoPrompt = `${profile.subject}, ${profile.personality.join(', ')}, ` +
    `speaking naturally with subtle head movements and facial expressions. ` +
    `Maintains eye contact with camera. Natural talking mouth motion. ` +
    `${profile.appearance.slice(0, 3).join(', ')}. ` +
    `Expressive but controlled movements. Professional presentation style.`;

  return {
    image: imagePrompt,
    video: videoPrompt,
    profile
  };
}

// Test the expansion
function testExpansion(inputs) {
  console.log('🎭 Smart Prompt Engineering Tests\n');
  console.log('='.repeat(70));

  for (const input of inputs) {
    console.log(`\n📝 Input: "${input}"`);
    console.log('-'.repeat(70));
    
    const profile = expandCharacterProfile(input);
    const prompts = generatePrompts(profile);
    
    console.log('\n📋 Character Profile:');
    console.log(`  Subject: ${profile.subject}`);
    console.log(`  Appearance: ${profile.appearance.join(', ')}`);
    console.log(`  Personality: ${profile.personality.join(', ')}`);
    console.log(`  Style: ${profile.style}`);
    
    console.log('\n🎨 Image Prompt:');
    console.log(`  ${prompts.image.substring(0, 150)}...`);
    
    console.log('\n🎬 Video Prompt:');
    console.log(`  ${prompts.video.substring(0, 150)}...`);
    
    console.log('\n' + '='.repeat(70));
  }
}

// Export for pipeline
module.exports = {
  expandCharacterProfile,
  generatePrompts
};

// Run tests if executed directly
if (require.main === module) {
  const testInputs = [
    "i want to be a big brown bear for my avatar",
    "a cute anime cat girl",
    "wise old wizard with a long beard",
    "futuristic AI robot assistant",
    "a friendly golden retriever dog",
    "cool cyberpunk hacker character"
  ];

  testExpansion(testInputs);
  console.log('\n✅ Prompt engineering system ready!');
}
