import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getResourceCacheDir } from './config/resource-cache.mjs'

interface BookSummary {
  id: string
  title: string
  author: string
  category: string
}

const cacheDir = getResourceCacheDir()
const booksFile = join(cacheDir, 'library', 'books.json')
if (!existsSync(booksFile)) {
  throw new Error('Missing resource cache. Run `node scripts/sync-resources.mjs` first (or npm run generate).')
}
const books: BookSummary[] = JSON.parse(readFileSync(booksFile, 'utf8'))

const BOOKS_PER_PAGE = 24
const categoryCounts = new Map<string, number>()
for (const b of books) {
  const c = b.category || '未分类'
  categoryCounts.set(c, (categoryCounts.get(c) || 0) + 1)
}
const categories = [...categoryCounts.keys()]

const bookRoutes = books.map((b) => `/books/${b.id}/`)
const homePageRoutes = Array.from(
  { length: Math.max(0, Math.ceil(books.length / BOOKS_PER_PAGE) - 1) },
  (_, i) => `/page/${i + 2}/`,
)
const categoryRoutes = categories.flatMap((c) => {
  const key = `/categories/${encodeURIComponent(c)}/`
  const pages = Math.max(1, Math.ceil((categoryCounts.get(c) || 0) / BOOKS_PER_PAGE))
  return [key, ...Array.from({ length: pages - 1 }, (_, i) => `/categories/${encodeURIComponent(c)}/page/${i + 2}/`)]
})

export default defineNuxtConfig({
  compatibilityDate: '2026-12-31',
  devtools: { enabled: false },
  alias: {
    '~resource-cache': cacheDir,
  },
  vite: {
    server: {
      fs: { allow: [process.cwd(), cacheDir] },
    },
  },
  app: {
    pageTransition: false,
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: 'LoverBook - 爱好读书者与探索者',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'LoverBook，爱好读书者与探索者的线上书房：在线阅读一万部经典书籍。' },
        { name: 'theme-color', content: '#ffffff' },
        { property: 'og:site_name', content: 'LoverBook' },
        { property: 'og:title', content: 'LoverBook - 爱好读书者与探索者' },
        { property: 'og:locale', content: 'zh_CN' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/brand/favicon-32.png' },
        { rel: 'apple-touch-icon', href: '/brand/apple-touch-icon.png' },
      ],
    },
  },
  experimental: {
    prerenderErrorPages: [404],
  },
  nitro: {
    preset: 'github_pages',
    prerender: {
      routes: [
        '/',
        ...homePageRoutes,
        ...categoryRoutes,
        ...bookRoutes,
        '/search/',
        '/messages/',
        '/account/',
        '/about/',
      ],
      crawlLinks: true,
      failOnError: true,
    },
  },
})
