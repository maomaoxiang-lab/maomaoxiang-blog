import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 站点域名（影响 canonical / hreflang / RSS 绝对链接）
export default defineConfig({
  site: 'https://blog.maomaoxiang.com',
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'zh-CN',
        locales: { 'zh-CN': 'zh-CN', en: 'en' },
      },
      // 与 Base.astro 的 hreflang 注释保持一致，补齐 x-default，避免语言集群信号冲突
      serialize(item) {
        if (!item.links?.length) return item;
        const zh = item.links.find((l) => (l.hreflang ?? l.lang) === 'zh-CN');
        if (zh && !item.links.some((l) => (l.hreflang ?? l.lang) === 'x-default')) {
          item.links.push({ lang: 'x-default', url: zh.url });
        }
        return item;
      },
      // RSS 和 sitemap 自身不需要出现在站点地图里
      filter: (page) => !page.includes('/rss.xml') && !page.includes('/sitemap'),
    }),
  ],
  i18n: {
    locales: ['zh-CN', 'en'],
    defaultLocale: 'zh-CN',
    routing: { prefixDefaultLocale: false },
  },
  markdown: {
    shikiConfig: { theme: 'github-dark', wrap: true },
  },
});
