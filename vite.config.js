import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    watch: { ignored: ['**/android/**', '**/artifacts/**', '**/dist/**', '**/.toolchain/**', '**/screenshots/**'] },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
  },
});
