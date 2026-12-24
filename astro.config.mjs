// @ts-check
import { defineConfig } from 'astro/config';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';

// After each build, write dist/sw.js with every built file listed, so the whole app works with no
// signal after the first visit. The cache name changes whenever any file changes.
/** @returns {import('astro').AstroIntegration} */
function serviceWorker() {
  return {
    name: 'service-worker',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        const skip = new Set(['sw.js', '_headers', 'og.jpg', 'fonts/OFL.txt', 'robots.txt']);
        const all = await readdir(root, { withFileTypes: true, recursive: true });
        const files = all.filter((e) => e.isFile()).map((e) => relative(root, join(e.parentPath, e.name)).split(sep).join('/')).sort();
        const hash = createHash('sha256');
        const urls = [];
        for (const rel of files) {
          if (skip.has(rel)) continue;
          hash.update(rel).update(await readFile(join(root, rel)));
          urls.push('/' + rel.replace(/(^|\/)index\.html$/, '$1'));
        }
        const page = await readFile(join(root, 'index.html'), 'utf8');
        const parts = urls.filter((url) => url.startsWith('/_astro/') && page.includes(url));
        if (!parts.some((url) => url.endsWith('.js'))) throw new Error('The page names no script, so sw.js could not tell one version from another');
        const template = await readFile(new URL('./src/sw.template.js', import.meta.url), 'utf8');
        await writeFile(join(root, 'sw.js'), template.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__URLS__', JSON.stringify(urls)).replace('__PARTS__', JSON.stringify(parts)));
      },
    },
  };
}

export default defineConfig({
  site: 'https://prepper.bysnstudio.com',
  trailingSlash: 'always',
  integrations: [serviceWorker()],
});
