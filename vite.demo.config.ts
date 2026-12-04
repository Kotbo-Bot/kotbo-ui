import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// bunx vite build -c vite.demo.config.ts --outDir <dossier>
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [
    svelte({
      compilerOptions: {
        // runes partout sauf dans node_modules (lucide-svelte est encore en syntaxe legacy)
        runes: ({ filename }) => (filename.includes('node_modules') ? undefined : true)
      }
    })
  ],
  build: { emptyOutDir: true }
});
