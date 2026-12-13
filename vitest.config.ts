import { defineConfig } from 'vitest/config'

// Testes das regras do Firestore: correm contra o emulador (npm run test:rules).
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 15000,
    fileParallelism: false,
  },
})
