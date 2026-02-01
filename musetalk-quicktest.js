/**
 * Quick MuseTalk Test - Just hit the endpoint
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

async function quickTest() {
  console.log('⚡ Quick MuseTalk Endpoint Test\n');

  const tests = [
    {
      name: 'No payload (should fail validation)',
      payload: {}
    },
    {
      name: 'Dummy URLs (should fail download)',
      payload: {
        video_input: 'https://example.com/video.mp4',
        audio_input: 'https://example.com/audio.wav'
      }
    },
    {
      name: 'Invalid base64 (should fail decode)',
      payload: {
        video_input: 'invalid_base64!!!',
        audio_input: 'invalid_base64!!!'
      }
    }
  ];

  for (const test of tests) {
    console.log(`\n🧪 ${test.name}`);
    console.log('Payload:', JSON.stringify(test.payload));

    try {
      const response = await fetch('https://chutes-musetalk.chutes.ai/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CHUTES_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(test.payload)
      });

      console.log(`Status: ${response.status}`);

      const text = await response.text();
      if (text) {
        try {
          const json = JSON.parse(text);
          console.log('Response:', JSON.stringify(json, null, 2).substring(0, 300));
        } catch {
          console.log('Response:', text.substring(0, 200));
        }
      }

      // If we get here, the endpoint is working (even if validation fails)
      if (response.status === 400 || response.status === 422) {
        console.log('✅ Endpoint is active and validating inputs!');
      } else if (response.status === 429 || response.status >= 500) {
        console.log('⚠️ Infrastructure issue (same as LTX-2)');
        break;
      }

    } catch (err) {
      console.log(`❌ Error: ${err.message}`);
    }

    await new Promise(r => setTimeout(r, 1000));
  }
}

quickTest();
