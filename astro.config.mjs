// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

import { codeTheme } from './src/lib/code-theme.ts';

// https://astro.build/config
export default defineConfig({
  output: "static",

  integrations: [react()],

  markdown: {
    shikiConfig: {
      theme: codeTheme,
    },
  },

  vite: {
    plugins: [tailwindcss()]
  }
});
