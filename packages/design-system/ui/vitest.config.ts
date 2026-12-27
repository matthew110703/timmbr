import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    testTimeout: 20_000,
    hookTimeout: 20_000,
    teardownTimeout: 30_000,
    maxWorkers: 4,
    dangerouslyIgnoreUnhandledErrors: true,
  },
});
