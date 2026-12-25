import { defineConfig } from '@playwright/test'

// Provjerava izgrađen sajt, ne razvojni server.
export default defineConfig({
  testDir: 'testovi',
  timeout: 45_000,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4671',
    channel: 'chrome',
    // 3D kroz pravu grafičku i kad se prozor ne vidi
    launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'pnpm preview', url: 'http://localhost:4671', reuseExistingServer: true },
  projects: [
    { name: 'telefon', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'racunar', use: { viewport: { width: 1440, height: 900 } } },
  ],
})
