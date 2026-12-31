import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import sass from 'sass';

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Keep these legacy scripts in classic-script scope and in HTML order.
function bundleUtilityScripts() {
  let publicDir;
  return {
    name: 'bundle-utility-scripts',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_, bundle) {
      const page = bundle['index.html'];
      if (!page) return;
      const tag = /<script src="(\/Utilities\/[\w.-]+\.js)"><\/script>/g;
      // Only combine adjacent scripts so other page scripts keep their order.
      page.source = String(page.source).replace(
        /(?:<script src="\/Utilities\/[\w.-]+\.js"><\/script>\s*){2,}/g,
        group => {
          const source = Array.from(group.matchAll(tag), ([, path]) =>
            readFileSync(resolve(publicDir, '.' + path), 'utf8')
          ).join('\n;\n');
          const hash = createHash('sha256').update(source).digest('hex').slice(0, 16);
          const fileName = `assets/utilities-${hash}.js`;
          this.emitFile({ type: 'asset', fileName, source });
          return `<script src="/${fileName}"></script>\n`;
        }
      );
    },
  };
}

export default defineConfig({
  plugins: [vue(), bundleUtilityScripts()],
  base: '/', // Replace 'your-repo-name' with your actual repo name
  server: {
    proxy: {
      '/api': 'http://localhost:3000', // Redirect /api requests to the backend
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        implementation: sass,
      },
    },
  },
});
