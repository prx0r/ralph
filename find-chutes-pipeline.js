/**
 * Find all Chutes needed for Agent Self-Design Pipeline
 * Huanyin (Image) → Wan2.1 (Video) → MuseTalk (Lip Sync)
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

// Possible endpoints for each chute
const CHUTES_TO_FIND = {
  'Huanyin (Image Gen)': [
    'https://chutes-huanyin.chutes.ai',
    'https://chutes-huan-yin.chutes.ai',
    'https://huanyin.chutes.ai',
    'https://huan-yin.chutes.ai',
  ],
  'Wan2.1 (Video Gen)': [
    'https://chutes-wan2-1.chutes.ai',
    'https://chutes-wan21.chutes.ai',
    'https://wan2-1.chutes.ai',
    'https://wan21.chutes.ai',
  ],
  'MuseTalk (Lip Sync)': [
    'https://chutes-musetalk.chutes.ai',
    'https://musetalk.chutes.ai',
  ]
};

async function testChute(name, urls) {
  console.log(`\n🔍 ${name}`);
  console.log('='.repeat(50));

  for (const url of urls) {
    try {
      // Test if endpoint responds
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${url}/docs`, {
        headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` },
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (response.ok) {
        console.log(`  ✅ ${url}`);
        console.log(`     Status: ${response.status} - API docs available`);
        return url;
      } else {
        console.log(`  ⚠️  ${url} - Status ${response.status}`);
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log(`  ⏱️  ${url} - Timeout`);
      } else {
        console.log(`  ❌ ${url} - ${err.message}`);
      }
    }
  }
  return null;
}

async function main() {
  console.log('🔎 Finding Chutes for Self-Designing Agent Pipeline');
  console.log('====================================================\n');
  console.log('Pipeline: Huanyin → Wan2.1 → MuseTalk\n');

  const results = {};

  for (const [name, urls] of Object.entries(CHUTES_TO_FIND)) {
    results[name] = await testChute(name, urls);
  }

  console.log('\n' + '='.repeat(50));
  console.log('📊 RESULTS');
  console.log('='.repeat(50));

  let allFound = true;
  for (const [name, url] of Object.entries(results)) {
    if (url) {
      console.log(`✅ ${name}: ${url}`);
    } else {
      console.log(`❌ ${name}: NOT FOUND`);
      allFound = false;
    }
  }

  if (allFound) {
    console.log('\n🎉 All chutes found! Ready to build pipeline.');
  } else {
    console.log('\n⚠️  Some chutes missing. Need to find alternatives.');
    console.log('\nNext steps:');
    console.log('1. Check chutes.ai marketplace for public chutes');
    console.log('2. Try different naming conventions');
    console.log('3. Consider deploying your own chutes');
  }

  return results;
}

main();
