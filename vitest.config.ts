import { defineConfig } from 'vitest/config'

// Testes: regras do Firestore (contra o emulador, npm run test:rules) e lógica pura em src/.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    testTimeout: 15000,
    fileParallelism: false,
  },
})
