import { defineConfig } from '@playwright/test'
import os from 'os'
import path from 'path'

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: path.join(os.tmpdir(), 'offport-playwright-results'),
  timeout: 45000,
  expect: {
    timeout: 10000
  },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: path.join(os.tmpdir(), 'offport-playwright-report') }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:9000',
    channel: process.env.PW_CHANNEL || 'chrome',
    headless: true,
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  }
})
