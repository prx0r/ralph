// chutes-client.js
async function generateTTS(text, voice, apiKey) {
  const response = await fetch('https://chutes-kokoro.chutes.ai/speak', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text, voice, speed: 1.0 })
  });
  return Buffer.from(await response.arrayBuffer());
}

async function generateImage(character, apiKey) {
  const prompt = `Professional portrait of ${character}, front-facing, suitable for lip sync animation, high quality, detailed`;
  
  const response = await fetch('https://chutes-hunyuan-image-3.chutes.ai/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt, size: '1024x1024', steps: 20 })
  });
  return Buffer.from(await response.arrayBuffer());
}

async function imageToVideo(imageBuffer, character, apiKey) {
  const imageB64 = imageBuffer.toString('base64');
  const prompt = `${character}, speaking naturally with subtle head movements and facial expressions`;
  
  const response = await fetch('https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      image: imageB64,
      prompt,
      fps: 16,
      frames: 81,
      resolution: '480p',
      fast: true
    })
  });
  return Buffer.from(await response.arrayBuffer());
}

async function lipSync(videoBuffer, audioBuffer, apiKey) {
  const response = await fetch('https://chutes-musetalk.chutes.ai/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      video_input: videoBuffer.toString('base64'),
      audio_input: audioBuffer.toString('base64'),
      fps: 25,
      batch_size: 8,
      extra_margin: 10,
      parsing_mode: 'jaw'
    })
  });
  return Buffer.from(await response.arrayBuffer());
}