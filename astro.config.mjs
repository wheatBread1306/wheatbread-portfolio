import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkToc from 'remark-toc';

export default defineConfig({
  site: 'https://wheatbread.dev',
  markdown: {
    processor: unified({
      remarkPlugins: [[remarkToc, { heading: '目次', maxDepth: 3, tight: true }]],
    }),
  },
});
