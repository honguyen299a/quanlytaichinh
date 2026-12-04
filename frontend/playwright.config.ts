import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './e2e', workers: 1, timeout: 45000, reporter: 'list', use: { baseURL: process.env.FRONTEND_URL || 'http://127.0.0.1:4200', headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', viewport: { width: 1440, height: 1100 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' } });
