import { defineConfig } from '@playwright/test';

const baseURL = process.env.E2E_WEB_URL || 'http://localhost:5173';
let parsedURL;

try {
  parsedURL = new URL(baseURL);
} catch {
  throw new Error('E2E_WEB_URL must be a valid local URL.');
}

if (!['localhost', '127.0.0.1'].includes(parsedURL.hostname)) {
  throw new Error('Browser tests are restricted to localhost or 127.0.0.1.');
}

if (String(process.env.NODE_ENV || '').toLowerCase() === 'production') {
  throw new Error('Browser tests cannot run when NODE_ENV is production.');
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: 'line',
  use: {
    baseURL,
    browserName: 'chromium',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
