// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';

import { codeTheme } from './src/lib/code-theme.ts';
import { buildSidebar } from './src/lib/sidebar.ts';

// https://astro.build/config
export default defineConfig({
  // The public address, so Starlight can build the sitemap.
  site: "https://landing-page-summarize-embedded.hbui7915.workers.dev",
  output: "static",

  integrations: [
    // Starlight lays out the lesson and chapter pages only (src/pages/bai/).
    // The home page, /styleguide and 404 stay plain Astro pages.
    starlight({
      title: "STM32F103 Blue Pill",
      favicon: "/favicon.svg",
      locales: {
        root: { label: "Tiếng Việt", lang: "vi" },
      },
      sidebar: buildSidebar(new URL("./", import.meta.url)),
      customCss: ["./src/styles/starlight.css"],
      // Our 404 page stays.
      disable404Route: true,
      // Chapters are rendered by our own loader, never by Starlight's
      // Markdown pipeline, so its code-block renderer is not needed.
      expressiveCode: false,
      components: {
        ThemeProvider: "./src/components/starlight/ThemeProvider.astro",
        ThemeSelect: "./src/components/starlight/ThemeSelect.astro",
        MarkdownContent: "./src/components/starlight/MarkdownContent.astro",
        PageTitle: "./src/components/starlight/PageTitle.astro",
        SiteTitle: "./src/components/starlight/SiteTitle.astro",
      },
      head: [
        {
          tag: "link",
          attrs: {
            rel: "preload",
            href: "/fonts/be-vietnam-pro-latin-400-normal.woff2",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
        },
        {
          tag: "link",
          attrs: {
            rel: "preload",
            href: "/fonts/be-vietnam-pro-vietnamese-400-normal.woff2",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
        },
      ],
    }),
    react(),
  ],

  markdown: {
    shikiConfig: {
      theme: codeTheme,
    },
  },

  vite: {
    plugins: [tailwindcss()]
  }
});
