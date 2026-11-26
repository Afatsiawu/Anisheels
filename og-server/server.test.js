import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';

let server;
let baseUrl;

before(async () => {
  const port = 3210 + Math.floor(Math.random() * 500);
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], {
    env: {
      ...process.env,
      PORT: String(port),
      SUPABASE_URL: 'http://127.0.0.1:1',
      SUPABASE_ANON_KEY: 'test-key',
      SITE_URL: baseUrl,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Server did not start')), 15000);
    server.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('OG server listening')) {
        clearTimeout(timeout);
        resolve();
      }
    });
    server.on('error', reject);
    server.on('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Server exited with code ${code}`));
    });
  });
});

after(() => {
  server?.kill();
});

test('health endpoint responds', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /OG preview service is running/);
});

test('invalid product IDs are rejected', async () => {
  const response = await fetch(`${baseUrl}/product/not-a-number`, { redirect: 'manual' });
  assert.equal(response.status, 400);
});

test('unavailable products redirect to the storefront', async () => {
  const response = await fetch(`${baseUrl}/product/1`, { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), `${baseUrl}/product/1`);
});
