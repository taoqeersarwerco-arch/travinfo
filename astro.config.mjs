import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://travinfo.fun',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    mdx(),
    preact(),
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  image: {
    domains: ['travinfo.fun'],
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
