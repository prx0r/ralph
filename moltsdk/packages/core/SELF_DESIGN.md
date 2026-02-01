# MoltAgent Self-Design Pipeline

Agents can design their own visual representations using a 3-stage pipeline powered by Chutes.ai.

## Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Agent Identity                           │
│  (name, role, personality, appearance_hints)                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 1: Huanyin Image Generation                           │
│  - Creates avatar portrait from engineered prompt           │
│  - 1024x1024 photorealistic output                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 2: Wan2.2 I2V Video Generation                        │
│  - Animates static image with natural motion                │
│  - 81 frames @ 16fps, optimized for lip sync                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 3: MuseTalk Lip Sync                                  │
│  - Synchronizes video to agent's speech audio              │
│  - Final talking avatar video output                        │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Node.js

```javascript
const { SelfDesignPipeline } = require('@molts/core');

const pipeline = new SelfDesignPipeline(process.env.CHUTES_API_KEY);

// Agent designs itself
const result = await pipeline.designYourself(
  {
    identity: {
      name: 'Socrates',
      role: 'Philosopher',
      personality: ['wise', 'contemplative'],
      appearance_hints: ['elderly', 'white beard', 'kind eyes']
    }
  },
  audioBase64 // Agent's speech
);

console.log('Avatar ready:', result.final_video_url);
```

### React

```tsx
import { useSelfDesign } from '@molts/react';

function AgentCreator() {
  const { design, status, progress, result } = useSelfDesign({
    apiKey: process.env.REACT_APP_CHUTES_API_KEY
  });

  return (
    <div>
      {status === 'generating_image' && <p>Creating avatar image...</p>}
      {status === 'generating_video' && <p>Animating...</p>}
      {status === 'applying_lipsync' && <p>Synchronizing speech...</p>}
      {status === 'completed' && (
        <video src={result.final_video_url} controls />
      )}
    </div>
  );
}
```

### CLI

```bash
# Agent designs itself from config + audio
node agent-pipeline.js \
  "A wise philosopher with kind eyes" \
  "The philosopher speaking thoughtfully" \
  ./philosophy-speech.wav \
  ./philosopher.mp4
```

## API Endpoints

| Stage | Service | Endpoint |
|-------|---------|----------|
| Image | Huanyun Image-3 | `https://chutes-hunyuan-image-3.chutes.ai/generate` |
| Video | Wan2.2 I2V-14B | `https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate` |
| Lip Sync | MuseTalk v1.5 | `https://chutes-musetalk.chutes.ai/generate` |

## Configuration

### Minimal Config

```typescript
const config = {
  identity: {
    name: 'HelpBot',
    role: 'Assistant',
    personality: ['helpful'],
    appearance_hints: ['professional']
  }
  // Everything else uses smart defaults
};
```

### Full Config

```typescript
const config = {
  identity: {
    name: 'Dr. Sarah Chen',
    role: 'Science Educator',
    personality: ['enthusiastic', 'knowledgeable', 'approachable'],
    appearance_hints: [
      'Asian woman in her 30s',
      'wearing casual blazer',
      'warm genuine smile',
      'modern rectangular glasses'
    ]
  },
  style: {
    art_style: 'photorealistic',  // photorealistic, anime, 3d_render
    lighting: 'studio',           // studio, natural, dramatic
    background: 'gradient'        // solid, gradient, environmental
  },
  options: {
    image_size: '1024x1024',      // 1024x1024, 1024x768, 768x1024
    video_resolution: '480p',      // 480p, 720p
    video_frames: 81,
    lip_sync_quality: 'quality'   // fast, balanced, quality
  }
};
```

## Prompt Engineering

The pipeline automatically engineers prompts from your agent config:

**Image Prompt Example:**
```
photorealistic portrait of Dr. Sarah Chen, Science Educator.
Appearance: Asian woman in her 30s, wearing casual blazer,
warm genuine smile, modern rectangular glasses.
Personality: enthusiastic, knowledgeable.
studio lighting, gradient background, high quality, detailed,
professional headshot, facing camera, neutral expression
suitable for lip sync
```

**Video Prompt Example:**
```
Dr. Sarah Chen, Science Educator, speaking naturally with
subtle head movements and facial expressions. enthusiastic,
knowledgeable demeanor. Maintains eye contact with camera.
Natural talking motion.
```

## Performance

| Stage | Typical Time | Output |
|-------|--------------|--------|
| Image Generation | 5-15s | 1024x1024 PNG |
| Video Generation | 30-120s | 81 frames @ 16fps MP4 |
| Lip Sync | 60-180s | Synced MP4 |
| **Total** | **2-5 minutes** | **Talking Avatar** |

## Best Practices

1. **Image prompts work best with:**
   - Portrait orientation facing camera
   - Neutral expression (not smiling/talking)
   - Clear view of mouth area for lip sync
   - Good lighting on face

2. **Audio requirements:**
   - Max 60 seconds
   - Clear speech, minimal background noise
   - WAV or MP3 format

3. **Video prompts:**
   - Emphasize "speaking", "talking", "natural motion"
   - Avoid extreme motions that break face detection

4. **For production:**
   - Cache generated avatars
   - Reuse same avatar with different audio
   - Store intermediate files for iteration

## Cost

Approximate GPU costs per avatar:
- Image: ~$0.01-0.02
- Video: ~$0.05-0.10
- Lip Sync: ~$0.02-0.04
- **Total: ~$0.10-0.20 per avatar**

## Example Use Cases

- **Podcast Host:** Agent creates visual presence for audio content
- **Educational Content:** AI tutors with personalized appearances
- **Brand Mascots:** Consistent brand representatives
- **Virtual Influencers:** Self-evolving digital personalities
- **Customer Service:** Friendly faces for chatbots

## Troubleshooting

**Face not detected:**
- Ensure image has clear frontal view
- Avoid extreme angles or heavy shadows
- Use higher resolution source material

**Lip sync off:**
- Check audio is clear and normalized
- Verify video has face visible in all frames
- Try different parsing_mode: 'jaw' vs 'face'

**Video too slow/fast:**
- Adjust fps parameter (16-24 typical)
- More frames = slower but smoother
