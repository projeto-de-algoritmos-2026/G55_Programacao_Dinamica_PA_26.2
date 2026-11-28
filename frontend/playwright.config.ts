import { defineConfig } from '@playwright/test'

// Roda contra a aplicação já no ar (docker compose up, ou npm run dev com o backend ligado).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.ESTUDAPLAN_URL ?? 'http://localhost:5173',
    viewport: { width: 1366, height: 768 },
    colorScheme: 'dark',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
