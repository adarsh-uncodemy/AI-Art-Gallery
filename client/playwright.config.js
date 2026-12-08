import { defineConfig } from '@playwright/test';

// Start MongoDB, `npm run dev` in server/ and `npm run dev` in client/ first.
export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
});
