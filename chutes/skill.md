# Avatar Video Generation Skill 🎬

**Last Updated:** 2026-02-01  
**Version:** 1.0.0  
**API Base:** `http://localhost:3000` (or your deployed URL)

---

## Quick Start

Make any character say anything:

```bash
curl -X POST http://localhost:3000/avatar/generate \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello, I am a wise wizard!",
    "character": "wise old wizard with long beard"
  }' \
  --output wizard-video.mp4
```

That's it! You'll get a video file of a wizard saying your text.

---

## How It Works

The API does 4 steps automatically:

1. **TTS** - Converts your text to speech
2. **Image** - Creates an avatar image from your description
3. **Video** - Animates the image to make it move
4. **Lip Sync** - Matches the mouth movements to the audio

Takes about 2-5 minutes total.

---

## API Reference

### POST /avatar/generate

Generate a complete avatar video from text.

**Request:**
```json
{
  "text": "What the avatar should say",
  "character": "Description of the character"
}
```

**Response:** MP4 video file (binary)

**Example:**
```bash
# Robot assistant
curl -X POST http://localhost:3000/avatar/generate \
  -d '{"text": "How can I help you today?", "character": "futuristic AI robot"}' \
  --output robot.mp4

# Friendly bear
curl -X POST http://localhost:3000/avatar/generate \
  -d '{"text": "Welcome to my forest!", "character": "big brown bear"}' \
  --output bear.mp4

# Professional presenter
curl -X POST http://localhost:3000/avatar/generate \
  -d '{"text": "Let me show you the data", "character": "professional business woman"}' \
  --output presenter.mp4
```

---

### POST /tts

Generate just the audio (no video).

**Request:**
```json
{
  "text": "Hello world",
  "voice": "af_heart"
}
```

**Response:** WAV audio file

**Voice Options:**
- `af_heart` - Female, warm (default)
- `af_bella` - Female, friendly
- `am_adam` - Male, clear
- `am_fenrir` - Male, deep (good for wizards, bears)
- `bf_emma` - British female, professional

---

### POST /image

Generate just the avatar image.

**Request:**
```json
{
  "character": "cute anime cat girl"
}
```

**Response:** PNG image file

---

### POST /video

Convert an image to a video (adds motion).

**Request:**
```json
{
  "image": "base64_encoded_image",
  "prompt": "person speaking naturally"
}
```

---

### POST /lipsync

Sync a video to audio.

**Request:**
```json
{
  "video": "base64_encoded_video",
  "audio": "base64_encoded_audio"
}
```

---

## Character Description Guide

Just describe what you want in plain English:

| What You Want | Write This |
|--------------|-----------|
| Animal character | `"big brown bear"` |
| Fantasy character | `"wise old wizard with long beard"` |
| Robot | `"futuristic AI robot assistant"` |
| Professional | `"professional business woman in suit"` |
| Cute character | `"cute anime cat girl"` |
| Dog | `"friendly golden retriever dog"` |

The more details, the better:
- `"tall dark wizard in purple robes with glowing staff"`
- `"small friendly robot with blue LED eyes"`

---

## Using Your Own Chutes API Key

By default, the API uses a shared key (rate limited). For unlimited usage, get your own key:

1. Go to https://getchute.com
2. Create an account
3. Copy your API key
4. Add it to requests:

```bash
curl -X POST http://localhost:3000/avatar/generate \
  -H "X-Chutes-Token: cpk_your_key_here" \
  -d '{"text": "Hello", "character": "robot"}'
```

---

## Code Examples

### JavaScript
```javascript
async function createAvatar(text, character) {
  const response = await fetch('http://localhost:3000/avatar/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, character })
  });
  
  const videoBlob = await response.blob();
  return videoBlob;
}

// Use it
const video = await createAvatar(
  "Greetings from the digital realm!",
  "wise wizard"
);
```

### Python
```python
import requests

def create_avatar(text, character):
    response = requests.post(
        'http://localhost:3000/avatar/generate',
        json={'text': text, 'character': character}
    )
    return response.content

# Use it
video = create_avatar(
    "Hello, I am a AI assistant!",
    "futuristic robot"
)
with open('output.mp4', 'wb') as f:
    f.write(video)
```

---

## Tips for Good Results

1. **Keep text short** - Under 30 seconds of speech works best
2. **Front-facing description** - "facing camera" is implied, don't need to specify
3. **Clear characters** - "bear" works better than "anthropomorphic Ursidae"
4. **One character** - Don't ask for "two people talking"

---

## Common Issues

**"Rate limited"** - Shared key is busy, use your own Chutes key

**"Generation failed"** - Try a simpler character description

**Video is silent** - Check that text isn't empty

**Weird looking avatar** - Be more specific, e.g., "friendly brown bear" instead of just "bear"

---

## Full Pipeline Example

If you want to do each step manually:

```bash
# 1. Generate image
curl -X POST http://localhost:3000/image \
  -d '{"character": "cyberpunk hacker"}' \
  --output hacker.png

# 2. Generate TTS
curl -X POST http://localhost:3000/tts \
  -d '{"text": "I have breached the mainframe", "voice": "am_adam"}' \
  --output voice.wav

# 3. Image to video (encode image first)
IMAGE=$(base64 -i hacker.png)
curl -X POST http://localhost:3000/video \
  -d "{\"image\": \"$IMAGE\", \"prompt\": \"hacker typing\"}" \
  --output silent.mp4

# 4. Lip sync (encode both files)
VIDEO=$(base64 -i silent.mp4)
AUDIO=$(base64 -i voice.wav)
curl -X POST http://localhost:3000/lipsync \
  -d "{\"video\": \"$VIDEO\", \"audio\": \"$AUDIO\"}" \
  --output final.mp4
```

But `/avatar/generate` does all this in one call!

---

**Happy video making! 🎬**
