import { defineConfig } from '@playwright/test';

export default defineConfig({
  globalSetup: './postgres-setup.js',
  testDir: '.',
  workers: 1,
  testMatch: '**/*.spec.js',
  outputDir: './test-results',
  reporter: 'list',
});
