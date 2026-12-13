import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
// @ts-expect-error Node维护脚本在Vite配置中复用，无产品包依赖。
import { browserDataPlugin } from './scripts/browser-plugin.mjs';
export default defineConfig({
  base: './',
  plugins: [browserDataPlugin(fileURLToPath(new URL('.', import.meta.url)))],
  build: {
    outDir: '.build/site',
    emptyOutDir: true,
    // 共享依赖按加载时机收拢。文件预览首开原图时不再同时请求几十个细碎模块。
    // 先划分入口静态依赖，避免图引擎经 Markdown 清理库被提前带入首页。
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'reader', tags: ['$initial'], priority: 100 },
            {
              name: 'mermaid-engine',
              test: /[/\\]mermaid[/\\]dist[/\\]mermaid\.core\.mjs$/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});
