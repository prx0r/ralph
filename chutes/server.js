const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');
const app = express();

app.use(express.json());

// Serve static files (index.html, etc.)
app.use(express.static('.'));

// Serve skill page at root
app.get('/', (req, res) => {
  const indexPath = path.join(__dirname, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.json({ message: 'Avatar Video API', docs: '/skill.md', health: '/health' });
  }
});

// Your shared Chutes key for testing
const SHARED_CHUTES_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4...';

const CHUTES_ENDPOINTS = {
  tts: 'https://chutes-kokoro.chutes.ai/speak',
  image: 'https://chutes-hunyuan-image-3.chutes.ai/generate',
  video: 'https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate',
  lipsync: 'https://chutes-musetalk.chutes.ai/generate'
};

// Get Chutes token (user's or shared)
function getChutesToken(req) {
  const auth = req.headers['x-chutes-token'] || req.headers['authorization'];
  if (auth?.startsWith('Bearer ')) {
    return auth.substring(7);
  }
  // Fallback to shared key
  return SHARED_CHUTES_KEY;
}

// POST /avatar/generate - Full pipeline
app.post('/avatar/generate', async (req, res) => {
  const { text, character, voice = 'auto' } = req.body;
  const chutesKey = getChutesToken(req);
  
  try {
    // Step 1: Generate TTS
    const audioBuffer = await generateTTS(text, voice, chutesKey);
    
    // Step 2: Generate image from character description
    const imageBuffer = await generateImage(character, chutesKey);
    
    // Step 3: Image to video
    const videoBuffer = await imageToVideo(imageBuffer, character, chutesKey);
    
    // Step 4: Lip sync
    const finalVideo = await lipSync(videoBuffer, audioBuffer, chutesKey);
    
    // Return as base64 or upload to R2/CDN
    res.json({
      success: true,
      video: finalVideo.toString('base64'),
      format: 'mp4',
      character: character,
      duration: estimateDuration(text)
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      hint: 'Check your Chutes token or use shared key'
    });
  }
});

// POST /tts - Just audio
app.post('/tts', async (req, res) => {
  const { text, voice = 'af_heart', speed = 1.0 } = req.body;
  const chutesKey = getChutesToken(req);
  
  const response = await fetch(CHUTES_ENDPOINTS.tts, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${chutesKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text, voice, speed })
  });
  
  const audioBuffer = Buffer.from(await response.arrayBuffer());
  
  res.set('Content-Type', 'audio/wav');
  res.send(audioBuffer);
});

// POST /image - Just avatar image
app.post('/image', async (req, res) => {
  const { character, size = '1024x1024' } = req.body;
  const chutesKey = getChutesToken(req);
  
  const prompt = buildImagePrompt(character);
  
  const response = await fetch(CHUTES_ENDPOINTS.image, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${chutesKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt, size, steps: 20 })
  });
  
  const imageBuffer = Buffer.from(await response.arrayBuffer());
  
  res.set('Content-Type', 'image/png');
  res.send(imageBuffer);
});

// POST /video - Image to video
app.post('/video', async (req, res) => {
  const { image, prompt, fps = 16, frames = 81 } = req.body;
  const chutesKey = getChutesToken(req);
  
  const response = await fetch(CHUTES_ENDPOINTS.video, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${chutesKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      image,
      prompt: prompt || 'person speaking naturally',
      fps,
      frames,
      resolution: '480p',
      fast: true
    })
  });
  
  const videoBuffer = Buffer.from(await response.arrayBuffer());
  
  res.set('Content-Type', 'video/mp4');
  res.send(videoBuffer);
});

// POST /lipsync - Lip sync video
app.post('/lipsync', async (req, res) => {
  const { video, audio, fps = 25 } = req.body;
  const chutesKey = getChutesToken(req);
  
  const response = await fetch(CHUTES_ENDPOINTS.lipsync, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${chutesKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      video_input: video,
      audio_input: audio,
      fps,
      batch_size: 8,
      extra_margin: 10,
      parsing_mode: 'jaw'
    })
  });
  
  const videoBuffer = Buffer.from(await response.arrayBuffer());
  
  res.set('Content-Type', 'video/mp4');
  res.send(videoBuffer);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'molts-avatar-api',
    endpoints: [
      'POST /avatar/generate - Create video from text+character',
      'POST /tts - Text to speech',
      'POST /image - Generate avatar image',
      'POST /video - Image to video animation',
      'POST /lipsync - Sync video to audio'
    ]
  });
});

// Serve skill.md content
app.get('/skill', (req, res) => {
  const skillPath = path.join(__dirname, 'skill.md');
  if (fs.existsSync(skillPath)) {
    res.set('Content-Type', 'text/markdown');
    res.sendFile(skillPath);
  } else {
    res.status(404).json({ error: 'skill.md not found' });
  }
});

app.listen(3000, () => {
  console.log('Avatar API running on http://localhost:3000');
});