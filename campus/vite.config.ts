import { fileURLToPath } from 'node:url';
import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { defineConfig } from 'vite';
import { remarkEjercicio } from './build/remark-ejercicio.ts';

const contentDir = fileURLToPath(new URL('../content', import.meta.url));

export default defineConfig({
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }], remarkGfm, remarkEjercicio],
        rehypePlugins: [
          [
            rehypeShiki,
            {
              themes: { light: 'github-light', dark: 'github-dark-dimmed' },
              defaultColor: false,
              langs: ['dart', 'bash', 'powershell', 'yaml', 'json'],
            },
          ],
        ],
      }),
    },
    react({ include: /\.(mdx|tsx?)$/ }),
    tailwindcss(),
    {
      // Vite only watches its own root; lessons live in ../content. Without this,
      // a new lesson file does not show up until the dev server restarts.
      name: 'watch-content',
      configureServer(server) {
        server.watcher.add(contentDir);
      },
    },
  ],
  resolve: {
    // Lessons live in ../content, outside this package: resolve their imports from here.
    dedupe: ['react', 'react-dom', '@mdx-js/react'],
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': contentDir,
    },
  },
  server: {
    port: 5180,
    strictPort: true,
    fs: { allow: ['..'] },
    proxy: {
      '/api': { target: 'http://127.0.0.1:3311', changeOrigin: false },
    },
  },
});
