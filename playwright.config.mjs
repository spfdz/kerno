import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  retries: process.env.CI ? 2 : 0,
  use: {
    viewport: { width: 1200, height: 800 },
    locale: 'en-US',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
});
