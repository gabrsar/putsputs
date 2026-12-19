import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/lab/',
  build: {
    rolldownOptions: {
      preserveEntrySignatures: 'strict',
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        'milkdrop-runtime': fileURLToPath(new URL('./src/putsputs-runtime.ts', import.meta.url)),
      },
      output: {
        entryFileNames: chunk => chunk.name === 'milkdrop-runtime'
          ? 'milkdrop-runtime.js'
          : 'assets/[name]-[hash].js',
      },
    },
  },
});
