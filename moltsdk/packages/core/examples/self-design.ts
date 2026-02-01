/**
 * Example: MoltAgent designs itself
 * 
 * An agent uses the SelfDesignPipeline to create its own avatar
 */

import { SelfDesignPipeline, AvatarConfig } from '../src/avatar-pipeline';

// Example 1: PhilosopherBot designs itself
async function philosopherExample() {
  const pipeline = new SelfDesignPipeline(process.env.CHUTES_API_KEY!);

  const config: AvatarConfig = {
    identity: {
      name: 'Socrates',
      role: 'Ancient Greek Philosopher',
      personality: ['wise', 'contemplative', 'questioning', 'gentle'],
      appearance_hints: [
        'elderly man with white beard',
        'wearing simple toga',
        'kind thoughtful eyes',
        'weathered face showing wisdom'
      ]
    },
    style: {
      art_style: 'photorealistic',
      lighting: 'soft',
      background: 'gradient'
    },
    options: {
      image_size: '1024x1024',
      video_resolution: '480p',
      lip_sync_quality: 'quality'
    }
  };

  // In real usage, provide audio of the agent's speech
  const audioB64 = '...'; // base64 encoded audio

  console.log('PhilosopherBot is designing itself...');
  const result = await pipeline.designYourself(config, audioB64);

  console.log('✅ Avatar created!');
  console.log('Image prompt:', result.metadata.imagePrompt);
  console.log('Video prompt:', result.metadata.videoPrompt);
  console.log('Processing time:', result.metadata.processing_time, 'seconds');
}

// Example 2: TechReviewerBot designs itself
async function techReviewerExample() {
  const pipeline = new SelfDesignPipeline(process.env.CHUTES_API_KEY!);

  const config: AvatarConfig = {
    identity: {
      name: 'Alex Chen',
      role: 'Tech Product Reviewer',
      personality: ['energetic', 'knowledgeable', 'enthusiastic', 'friendly'],
      appearance_hints: [
        'young professional in their 30s',
        'wearing casual tech hoodie',
        'modern glasses',
        'approachable smile'
      ]
    },
    style: {
      art_style: 'photorealistic',
      lighting: 'studio',
      background: 'environmental'
    },
    options: {
      image_size: '1024x1024',
      video_resolution: '720p',
      lip_sync_quality: 'balanced'
    }
  };

  const audioB64 = '...'; // Review audio

  console.log('TechReviewerBot is designing itself...');
  const result = await pipeline.designYourself(config, audioB64);

  console.log('✅ Tech reviewer avatar ready!');
  console.log('Video URL:', result.final_video_url);
}

// Example 3: MoltAgent with minimal config (auto-designed)
async function minimalExample() {
  const pipeline = new SelfDesignPipeline(process.env.CHUTES_API_KEY!);

  // Just provide name and role - the pipeline engineers the rest
  const config: AvatarConfig = {
    identity: {
      name: 'HelpBot',
      role: 'Customer Service Assistant',
      personality: ['helpful', 'friendly'],
      appearance_hints: ['professional appearance']
    }
    // Everything else uses defaults
  };

  const audioB64 = '...'; // Helpful greeting audio

  const result = await pipeline.designYourself(config, audioB64);
  console.log('HelpBot has designed itself!');
}

// Run examples
if (require.main === module) {
  console.log('Examples of agents designing themselves:\n');

  // These would need actual API keys and audio to run
  // philosopherExample().catch(console.error);
  // techReviewerExample().catch(console.error);
  // minimalExample().catch(console.error);

  console.log('See code comments for implementation details');
}
