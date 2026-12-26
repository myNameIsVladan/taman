import { defineConfig } from 'vitest/config'

// testovi sa stotinama nasumičnih kuhinja traju duže kad je računar zauzet
export default defineConfig({ test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 } })
