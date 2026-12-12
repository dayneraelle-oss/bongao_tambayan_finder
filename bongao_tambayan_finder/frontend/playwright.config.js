import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:5055',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'python tests/browser_server.py',
    cwd: '../backend',
    url: 'http://127.0.0.1:5055/health',
    reuseExistingServer: false,
  },
});
