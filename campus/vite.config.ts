import { fileURLToPath } from 'node:url';
import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { parse as parseYaml } from 'yaml';
import { remarkEjercicio } from './build/remark-ejercicio.ts';

const contentDir = fileURLToPath(new URL('../content', import.meta.url));

/**
 * `lesson.mdx?frontmatter` -> only the YAML frontmatter, as JSON. Lets the app
 * know every lesson's title and cards without bundling every lesson body.
 * The id gets a .js suffix so the mdx and react plugins leave it alone.
 */
function mdxFrontmatter(): Plugin {
  const prefix = '\0mdx-frontmatter:';
  return {
    name: 'mdx-frontmatter',
    enforce: 'pre',
    async resolveId(source, importer) {
      const m = source.match(/^(.*\.mdx)\?frontmatter(?:&.*)?$/);
      if (!m) return null;
      const resolved = await this.resolve(m[1], importer, { skipSelf: true });
      return resolved ? `${prefix}${resolved.id}.js` : null;
    },
    load(id) {
      if (!id.startsWith(prefix)) return null;
      const file = id.slice(prefix.length, -'.js'.length);
      this.addWatchFile(file);
      const yaml = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
      return `export default ${JSON.stringify(yaml ? parseYaml(yaml) : {})};`;
    },
  };
}

export default defineConfig({
  plugins: [
    mdxFrontmatter(),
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
