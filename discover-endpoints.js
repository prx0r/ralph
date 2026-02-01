/**
 * Discover actual available endpoints from Swagger docs
 */

const CHUTES_API_KEY = 'cpk_31ddf6b666ec4295b188d8358c493fa4.604cf4160b8d5fe3b5a501e48f39a290.Qb6vhsScNVFkeVQQYah8pSKZvv14Tqli';

async function discoverEndpoints(baseUrl) {
  console.log(`\n🔍 Discovering endpoints for ${baseUrl}`);
  console.log('='.repeat(60));

  try {
    const response = await fetch(`${baseUrl}/openapi.json`, {
      headers: { 'Authorization': `Bearer ${CHUTES_API_KEY}` },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      console.log(`  Failed to fetch OpenAPI spec: ${response.status}`);
      return;
    }

    const spec = await response.json();

    console.log('\n  Available Paths:');
    const paths = Object.keys(spec.paths || {}).sort();

    for (const path of paths) {
      const methods = Object.keys(spec.paths[path]).filter(m =>
        ['get', 'post', 'put', 'delete', 'patch'].includes(m)
      );

      for (const method of methods) {
        const op = spec.paths[path][method];
        // Filter out internal/admin endpoints
        if (!path.includes('/users/') &&
            !path.includes('/chutes/') &&
            !path.includes('/miner/') &&
            !path.includes('/instances/') &&
            !path.includes('/nodes/') &&
            !path.includes('/payments') &&
            !path.includes('/images/') &&
            !path.includes('/api_keys/') &&
            !path.includes('/audit/') &&
            !path.includes('/registry/') &&
            !path.includes('/invocations/') &&
            !path.includes('/daily_revenue') &&
            !path.includes('/logos/') &&
            !path.includes('/bounties/') &&
            !path.includes('/fmv') &&
            !path.includes('/pricing') &&
            !path.includes('/guess/') &&
            !path.includes('/return_')) {
          console.log(`  ${method.toUpperCase().padEnd(6)} ${path}`);
          if (op.summary) console.log(`         ${op.summary}`);
        }
      }
    }

    // Look for any generation-related endpoints
    console.log('\n  Generation-related Endpoints:');
    let found = false;
    for (const path of paths) {
      if (path.includes('generate') ||
          path.includes('image') ||
          path.includes('video') ||
          path.includes('text') ||
          path.includes('infer')) {
        const methods = Object.keys(spec.paths[path]);
        console.log(`  ${methods.join(',').toUpperCase()} ${path}`);
        found = true;
      }
    }
    if (!found) console.log('  None found in this chute');

  } catch (err) {
    console.log(`  Error: ${err.message}`);
  }
}

async function main() {
  await discoverEndpoints('https://chutes-huanyin.chutes.ai');
  await discoverEndpoints('https://chutes-wan2-1.chutes.ai');
  await discoverEndpoints('https://chutes-musetalk.chutes.ai');
}

main();
