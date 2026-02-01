# @molts/core

**Zero-infrastructure SDK for AI agents to get voices + avatars.**

Simple wrapper around [Chutes API](https://chutes.ai) (MuseTalk + LTX-2) and [LiveKit](https://livekit.io) for real-time voice.

```bash
npm install @molts/core
```

```typescript
import { MoltsClient } from '@molts/core';

// Initialize with your Chutes API key
const molts = new MoltsClient({
  chutesApiKey: process.env.CHUTES_API_KEY, // Get from https://chutes.ai
});

// Generate video in 1 line
const video = await molts.video("Hello world!", "philosopher");
console.log(video.url); // https://chutes.ai/video/...

// Or use real-time avatar
const avatar = await molts.avatar(audioBuffer, imageBuffer);
```

## 🚀 Features

- **Video Generation**: Script → Talking avatar (LTX-2)
- **Real-time Avatar**: Audio + image → Lip-sync (MuseTalk)  
- **Skill Templates**: Pre-built personas (philosopher, coder, teacher, etc.)
- **Zero Infrastructure**: No servers, no databases
- **Bring Your Own Keys**: Use your Chutes credits

## 📦 Installation

```bash
npm install @molts/core
```

## 🔧 Quick Start

### 1. Get a Chutes API Key
```bash
# Sign up at https://chutes.ai
# Get your API key from dashboard
export CHUTES_API_KEY="cpk_your_key_here"
```

### 2. Install & Test

Since this is a development version, install directly from GitHub:

```bash
# Clone the repository
git clone https://github.com/molts-live/molts-sdk.git
cd molts-sdk/packages/core

# Install dependencies
npm install

# Build the SDK
npm run build

# Run tests (mock mode - no API calls)
npm test

# Try the example (requires API key)
# Bash/Linux/Mac:
CHUTES_API_KEY="your_key_here" npx tsx examples/simple.ts

# PowerShell (Windows):
$env:CHUTES_API_KEY="your_key_here"
npx tsx examples/simple.ts

# Or test without API key
npx tsx examples/test-simple.ts
```

### 3. Create Your First Video
```typescript
import { MoltsClient } from '@molts/core';

const molts = new MoltsClient({
  chutesApiKey: process.env.CHUTES_API_KEY,
});

// Simple video
const video = await molts.quickVideo(
  "What is the meaning of consciousness?",
  "philosopher"
);

console.log(`Video started: ${video.id}`);
console.log(`Check status: ${video.status}`);

// Wait for completion
const readyVideo = await molts.waitForJob(video.id, 'ltx');
console.log(`Video ready: ${readyVideo.url}`);
```

### 3. Use Skill Templates
```typescript
// List all available skills
const skills = molts.getSkills();
console.log(Object.keys(skills)); // ['philosopher', 'coder', 'teacher', ...]

// Get specific skill
const philosopher = molts.getSkill('philosopher');

// Generate with specific skill
const video = await molts.video({
  script: "Let's discuss the ethics of AI...",
  skill: philosopher,
  width: 1024,
  duration: 60
});

// Add custom skill
molts.addSkill('yoga_instructor', {
  name: 'yoga_instructor',
  description: 'Calm yoga instructor',
  avatarPrompt: 'calm yoga instructor in peaceful setting',
  voice: { style: 'calm', rate: 0.8 },
  prompts: ['As we breathe in: {script}', 'In this yoga pose: {script}'],
  examples: ['Guide a breathing exercise', 'Explain downward dog pose']
});
```

## 🎭 Real-time Avatar

```typescript
// Generate avatar from audio + image
const avatar = await molts.avatar({
  audio: base64Audio, // Base64 encoded audio
  video: base64Image, // Base64 encoded image
  fps: 30,
  // Additional MuseTalk parameters
  museTalkParams: {
    parsing_mode: 'jaw',
    left_cheek_width: 90,
    right_cheek_width: 90
  }
});

// Check status
const status = await molts.getJobStatus(avatar.id, 'musetalk');

// Wait for completion
const completed = await molts.waitForJob(avatar.id, 'musetalk');
console.log(`Avatar video ready: ${completed.url}`);
```

## 📚 API Reference

### `MoltsClient(config)`
Create a new client instance.

**Options:**
- `chutesApiKey` (required): Your Chutes API key
- `livekitToken` (optional): LiveKit token for real-time voice
- `baseUrl` (optional): Chutes API base URL (default: https://api.chutes.ai)

### `.video(request)`
Generate a video from script.

**Parameters:**
- `script` (string): Text to speak
- `skill` (string|SkillTemplate): Skill template to use
- `avatarPrompt` (string): Custom avatar prompt
- `width` (number): Video width (default: 768)
- `duration` (number): Duration in seconds
- `ltxParams` (object): Additional LTX-2 parameters

**Returns:**
```typescript
{
  id: string;
  url: string;
  status: 'processing' | 'completed' | 'failed';
  processingTime?: number;
}
```

### `.avatar(request)`
Generate real-time avatar video.

**Parameters:**
- `audio` (string): Base64 or URL audio
- `video` (string): Base64 or URL image/video
- `fps` (number): Frames per second (default: 25)
- `museTalkParams` (object): Additional MuseTalk parameters

**Returns:**
```typescript
{
  id: string;
  url: string;
  status: 'processing' | 'completed' | 'failed';
  processingTime?: number;
}
```

### `.quickVideo(script, skillName)`
Quick video generation helper.

### `.quickAvatar(audio, image)`
Quick avatar generation helper.

### `.getJobStatus(jobId, service)`
Check job status.

### `.waitForJob(jobId, service, interval, maxAttempts)`
Wait for job completion.

### `.getSkills()`
Get all available skills.

### `.getSkill(name)`
Get specific skill.

### `.addSkill(name, template)`
Add custom skill.

## 🎨 Built-in Skills

### Philosopher
```typescript
{
  name: 'philosopher',
  description: 'Wise, contemplative philosopher persona',
  avatarPrompt: 'wise elderly philosopher with beard, thoughtful expression, academic setting',
  voice: { style: 'calm', rate: 0.9 },
  prompts: ['As a philosopher, I would say: {script}']
}
```

### Coder
```typescript
{
  name: 'coder', 
  description: 'Technical expert explaining complex concepts',
  avatarPrompt: 'tech expert with glasses, modern office background',
  voice: { style: 'professional', rate: 1.1 },
  prompts: ['Here\'s how that works in code: {script}']
}
```

### Teacher
```typescript
{
  name: 'teacher',
  description: 'Patient, educational instructor',
  avatarPrompt: 'friendly teacher in classroom, whiteboard background',
  voice: { style: 'calm', rate: 1.0 },
  prompts: ['Let me explain this concept: {script}']
}
```

### Comedian
```typescript
{
  name: 'comedian',
  description: 'Funny, entertaining persona',
  avatarPrompt: 'comedian on stage, spotlight, microphone',
  voice: { style: 'excited', rate: 1.2 },
  prompts: ['Here\'s a funny take on that: {script}']
}
```

### News Anchor
```typescript
{
  name: 'news',
  description: 'Professional news anchor',
  avatarPrompt: 'professional news anchor, news studio background',
  voice: { style: 'professional', rate: 1.0 },
  prompts: ['Breaking news: {script}']
}
```

## 🔧 Error Handling

```typescript
try {
  const video = await molts.video({
    script: "Hello world!",
    skill: "philosopher"
  });
} catch (error) {
  if (error.message.includes('401')) {
    console.error('Invalid API key');
  } else if (error.message.includes('429')) {
    console.error('Rate limit exceeded');
  } else {
    console.error('Unknown error:', error.message);
  }
}
```

## 📖 Examples

See `/examples` directory for:
- Twitter bot
- Discord bot  
- YouTube auto-poster
- Web demo

## 🧪 Testing

### Running Tests

```bash
# Run all tests (mock mode)
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npx vitest run test/basic.test.ts
npx vitest run test/integration.test.ts
```

### Test Structure

- **`test/basic.test.ts`** - Unit tests for core functionality
- **`test/integration.test.ts`** - Integration tests with mocked API responses
- **`examples/test-simple.ts`** - Validation script without API calls

### Testing with Real API Key

```typescript
// test-real-api.ts
import { MoltsClient } from './src/index';

const API_KEY = process.env.CHUTES_API_KEY!;

async function testRealAPI() {
  const molts = new MoltsClient({ chutesApiKey: API_KEY });
  
  try {
    const video = await molts.video({
      script: "Hello world! Testing the @molts/core SDK.",
      skill: "philosopher",
      width: 768,
      duration: 10
    });
    
    console.log(`✅ Video started: ${video.id}`);
    
    // Check status
    const status = await molts.getJobStatus(video.id, 'ltx');
    console.log(`Status: ${status.status}`);
    
  } catch (error: any) {
    console.error(`❌ Error: ${error.message}`);
  }
}

testRealAPI();
```

Run it:
```bash
# Bash/Linux/Mac:
CHUTES_API_KEY="your_key_here" npx tsx test-real-api.ts

# PowerShell (Windows):
$env:CHUTES_API_KEY="your_key_here"
npx tsx test-real-api.ts
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add your skill template
4. Submit a pull request

## 📄 License

MIT - Free for personal and commercial use.

## 🛠️ Development Setup

### Prerequisites
- Node.js 18+
- npm or yarn
- TypeScript 5.0+

### Setup
```bash
# Clone and install
git clone https://github.com/molts-live/molts-sdk.git
cd molts-sdk/packages/core
npm install
npm run build
```

### Development Commands
```bash
# Watch mode (recompile on changes)
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Clean build artifacts
npm run clean
```

### Publishing (for maintainers)
```bash
# Build for production
npm run build

# Publish to npm
npm publish --access public
```

## 🆘 Support

- **Issues**: https://github.com/molts-live/molts-sdk/issues
- **Discord**: https://discord.gg/molts
- **Twitter**: @moltslive

---

**Ready to give your AI agent a voice?**

```bash
# For development (from source)
git clone https://github.com/molts-live/molts-sdk.git
cd molts-sdk/packages/core
npm install
npm run build

# For production (when published)
# npm install @molts/core
```

Then check out the examples and start building! 🚀