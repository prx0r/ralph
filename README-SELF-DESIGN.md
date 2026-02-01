# Smart Agent Self-Design Pipeline

Transform simple descriptions like "i want to be a big brown bear" into fully animated, lip-synced avatar videos.

## 🎯 Quick Start

### Demo (No API calls)

```bash
# See how "big brown bear" gets expanded to professional prompts
node demo-pipeline.js "i want to be a big brown bear"
```

### Generate Real Avatar (requires audio file)

```bash
# Create a brown bear avatar
node smart-agent-pipeline.js \
  "i want to be a big brown bear" \
  ./my-voice-recording.wav \
  ./brown-bear-avatar.mp4
```

## 🔄 Pipeline Flow

```
User Input: "i want to be a big brown bear"
         ↓
┌─────────────────────────────────────┐
│  Smart Prompt Engineering           │
│  - Detects: bear, brown, big        │
│  - Expands to full character profile│
└────────────────────┬────────────────┘
                     ↓
┌─────────────────────────────────────┐
│  Generated Profile:                 │
│  - Subject: anthropomorphic bear    │
│  - Appearance: brown fur, big, etc  │
│  - Personality: warm, approachable  │
│  - Style: photorealistic            │
└────────────────────┬────────────────┘
                     ↓
┌─────────────────────────────────────┐
│  Step 1: Huanyin Image              │
│  "photorealistic portrait of..."    │
└────────────────────┬────────────────┘
                     ↓
┌─────────────────────────────────────┐
│  Step 2: Wan2.2 I2V Video           │
│  "bear speaking naturally with..."  │
└────────────────────┬────────────────┘
                     ↓
┌─────────────────────────────────────┐
│  Step 3: MuseTalk Lip Sync          │
│  Sync to your audio file            │
└────────────────────┬────────────────┘
                     ↓
         Final: brown-bear-avatar.mp4
```

## 🎨 Supported Character Types

### Animals
- Bears (big, brown, polar, panda)
- Cats (cute, sleek, wild)
- Dogs (golden retriever, husky, etc.)
- Wolves, foxes, rabbits, etc.

### Fantasy
- Wizards (old, wise, mysterious)
- Warriors (brave, strong)
- Elves, dwarves, dragons

### Sci-Fi
- Robots (futuristic, AI, androids)
- Aliens, cyborgs

### Humans
- Any description works!
- Professions: doctor, teacher, chef
- Styles: anime, realistic, cartoon

## 💡 Input Examples

```bash
# Animals
node smart-agent-pipeline.js "a cute anime cat girl" ./voice.wav
node smart-agent-pipeline.js "wise old owl professor" ./lecture.wav
node smart-agent-pipeline.js "friendly golden retriever" ./podcast.wav

# Fantasy
node smart-agent-pipeline.js "mysterious dark wizard" ./spell.wav
node smart-agent-pipeline.js "brave female knight" ./speech.wav

# Sci-Fi
node smart-agent-pipeline.js "futuristic AI assistant" ./welcome.wav
node smart-agent-pipeline.js "cyberpunk hacker character" ./code-review.wav

# Humans
node smart-agent-pipeline.js "professional business woman" ./pitch.wav
node smart-agent-pipeline.js "friendly young teacher" ./lesson.wav
```

## 🛠️ How It Works

### 1. Smart Expansion

Simple input gets analyzed:
```javascript
"i want to be a big brown bear"
```

Becomes structured profile:
```javascript
{
  subject: "anthropomorphic bear character",
  appearance: [
    "brown color scheme",
    "thick brown fur",
    "friendly round face",
    "expressive dark eyes",
    "impressive size"
  ],
  personality: ["warm", "approachable", "gentle giant"],
  style: "photorealistic",
  pose: "facing camera with warm smile",
  lighting: "soft studio lighting"
}
```

### 2. Prompt Engineering

Profile becomes professional prompts:

**Image Prompt:**
```
photorealistic portrait of anthropomorphic bear character. 
Appearance: brown color scheme, thick brown fur, friendly round face, 
expressive dark eyes, impressive size. Personality: warm, approachable, 
gentle giant. facing camera with warm smile. soft studio lighting, 
clean gradient background, high quality, detailed, professional headshot, 
front-facing, suitable for lip sync animation.
```

**Video Prompt:**
```
anthropomorphic bear character, warm, approachable, gentle giant, 
speaking naturally with subtle head movements and facial expressions. 
Maintains eye contact with camera. Natural talking mouth motion.
```

### 3. Generation

3 API calls in sequence:
1. **Huanyin** → Static avatar image
2. **Wan2.2** → Animated silent video
3. **MuseTalk** → Lip-synced final video

## 📁 Output Files

For input `brown bear` with output `bear.mp4`:

```
bear.mp4.avatar.png    # Intermediate: static image
bear.mp4.silent.mp4    # Intermediate: silent video
bear.mp4               # Final: lip-synced avatar video
```

## 🎛️ Advanced Usage

### Programmatic API

```javascript
const { smartAvatarPipeline } = require('./smart-agent-pipeline');

const result = await smartAvatarPipeline(
  "i want to be a wise owl professor",
  "./lecture.wav",
  "./owl-prof.mp4"
);

console.log(result.profile);   // Character profile used
console.log(result.prompts);   // Generated prompts
console.log(result.files);     // Output file paths
```

### Custom Prompt Engineering

```javascript
const { expandCharacterProfile, generatePrompts } = require('./smart-prompt-engine');

// Get the expanded profile
const profile = expandCharacterProfile("a cyberpunk ninja");

// Modify it
profile.style = 'anime';
profile.lighting = 'dramatic neon';

// Generate custom prompts
const prompts = generatePrompts(profile);
```

## ⏱️ Timing & Costs

| Stage | Time | Cost (Approx) |
|-------|------|---------------|
| Image (Huanyin) | 5-15s | $0.01 |
| Video (Wan2.2) | 30-120s | $0.05-0.10 |
| Lip Sync (MuseTalk) | 60-180s | $0.02-0.04 |
| **Total** | **2-5 min** | **~$0.10-0.15** |

## 🎤 Audio Requirements

- **Format:** WAV, MP3, M4A, AAC, OGG
- **Max duration:** 60 seconds
- **Max file size:** 100MB
- **Quality:** Clear speech, minimal background noise
- **Tip:** Record in quiet space for best lip sync

## 🎨 Style Options

The pipeline auto-detects and applies styles:

| Keyword | Style Applied |
|---------|--------------|
| anime | anime style |
| cartoon | cartoon illustration |
| realistic, photo | photorealistic |
| 3d, render | 3d render |
| pixel | pixel art |

## 🐛 Troubleshooting

**"Audio file not found"**
- Check the path to your audio file
- Use absolute path if unsure: `C:\Users\...\audio.wav`

**Face not detected**
- Some characters (animals, robots) work better than others
- Try adding "humanoid" or "anthropomorphic" to description
- Ensure generated image has clear face area

**Lip sync looks off**
- Use clearer audio with less background noise
- Try shorter audio clips (10-30 seconds)
- MuseTalk works best with frontal face views

## 🔮 Future Ideas

- [ ] Style presets (corporate, casual, fantasy, sci-fi)
- [ ] Batch generation (create multiple variants)
- [ ] Voice cloning integration (ElevenLabs)
- [ ] Real-time preview before generation
- [ ] Community prompt gallery
- [ ] Save/load character profiles

## 📦 Files

| File | Purpose |
|------|---------|
| `smart-prompt-engine.js` | Core prompt expansion logic |
| `smart-agent-pipeline.js` | Full generation pipeline |
| `demo-pipeline.js` | Demo without API calls |
| `agent-pipeline.js` | Original manual pipeline |
