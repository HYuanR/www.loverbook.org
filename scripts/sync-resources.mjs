#!/usr/bin/env node
/**
 * 从资源站拉取全部书籍元数据到系统临时缓存目录（LoverBook 目录本身不落数据）。
 * 资源站契约: book-resource-site/v1
 *   GET <base>/api/books.json        # summary 列表（id/title/author/cover/category/tags/rating/year/description）
 * 章节目录与正文运行时由前端直连资源站（CORS 开放）。
 *
 * 产物（临时目录）:
 *   library/books.json        # 全站合并 summary（含 resourceSite）
 *   library/index.json        # 分类索引（分类→计数、总数、站点数）
 *   public/ 分片              # 写入 nuxt 项目 public/data/ 供前端运行时读取
 *   routes.json               # 全量预渲染路由清单（详情页）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getResourceCacheDir } from '../config/resource-cache.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cacheDir = getResourceCacheDir()
const concurrency = Math.max(1, Number(process.env.SYNC_CONCURRENCY || 6))

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')) }
function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }) }

async function fetchWithRetry(url, attempts = 6) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } })
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
      return await res.json()
    } catch (error) {
      lastErr = error
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, Math.min(30000, 800 * (i + 1)) + Math.floor(Math.random() * 400)))
    }
  }
  throw lastErr
}

async function runPool(items, worker, limit = concurrency) {
  let index = 0
  const results = new Array(items.length)
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async function next() {
    while (true) {
      const i = index++
      if (i >= items.length) break
      results[i] = await worker(items[i], i)
    }
  }))
  return results
}

function clip(text, n) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n) : t
}

async function main() {
  const registry = readJson(path.join(root, 'config', 'resource-sites.json'))
  const sites = (registry.sites || []).filter((s) => s.enabled !== false && s.baseUrl)
  if (!sites.length) throw new Error('config/resource-sites.json has no enabled resource site')

  ensureDir(path.join(cacheDir, 'library'))

  const perSite = await runPool(sites, async (site) => {
    const base = site.baseUrl.replace(/\/+$/, '')
    const summaries = await fetchWithRetry(`${base}/api/books.json`)
    if (!Array.isArray(summaries)) throw new Error(`${site.id}: books.json not array`)
    console.log(`[sync] ${site.id}: ${summaries.length} books`)
    return { site, base, summaries }
  })

  const books = []
  const idSeen = new Map()
  for (const { site, base, summaries } of perSite) {
    for (const b of summaries) {
      if (!b || !b.id || idSeen.has(b.id)) continue
      idSeen.set(b.id, true)
      books.push({
        id: String(b.id),
        title: clip(b.title, 120),
        author: clip(b.author, 60) || '佚名',
        description: clip(b.description, 160),
        cover: /^https?:/i.test(b.cover || '') ? b.cover : `${base}${b.cover || `/assets/images/books/${b.id}.webp`}`,
        category: b.category || '未分类',
        tags: Array.isArray(b.tags) ? b.tags.slice(0, 6) : [],
        rating: Number(b.rating) || 0,
        year: clip(b.year, 20),
        chapterCount: Number(b.chapterCount) || 0,
        site: site.id,
        baseUrl: base,
      })
    }
  }

  // 分类索引
  const categories = new Map()
  for (const b of books) {
    const c = b.category || '未分类'
    categories.set(c, (categories.get(c) || 0) + 1)
  }
  const catIndex = [...categories.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }))

  fs.writeFileSync(path.join(cacheDir, 'library', 'books.json'), JSON.stringify(books), 'utf8')
  fs.writeFileSync(path.join(cacheDir, 'library', 'index.json'), JSON.stringify({
    total: books.length,
    sites: perSite.map((p) => ({ id: p.site.id, name: p.site.name, books: p.summaries.length })),
    categories: catIndex,
    generatedAt: new Date().toISOString(),
  }), 'utf8')

  // 全量详情页预渲染路由
  const routes = books.map((b) => `/books/${b.id}/`)
  fs.writeFileSync(path.join(cacheDir, 'library', 'routes.json'), JSON.stringify(routes), 'utf8')

  // 前端运行时数据：public/data/
  //  - books-NNN.json 分片（预渲染页兜底）
  //  - book/<id>.json 单书小文件（SPA 直链/阅读页快速取数）
  //  - search-index.json 轻量索引（id/title/author/category，内存过滤）
  const dataDir = path.join(root, 'public', 'data')
  ensureDir(dataDir)
  ensureDir(path.join(dataDir, 'book'))
  const SLICE = 400
  const sliceCount = Math.ceil(books.length / SLICE)
  for (let i = 0; i < sliceCount; i++) {
    const slice = books.slice(i * SLICE, (i + 1) * SLICE)
    fs.writeFileSync(path.join(dataDir, `books-${String(i).padStart(3, '0')}.json`), JSON.stringify(slice), 'utf8')
  }
  fs.writeFileSync(path.join(dataDir, 'index.json'), JSON.stringify({
    total: books.length,
    sliceCount,
    categories: catIndex,
  }), 'utf8')
  for (const b of books) {
    fs.writeFileSync(path.join(dataDir, 'book', `${encodeURIComponent(b.id)}.json`), JSON.stringify(b), 'utf8')
  }
  const lite = books.map((b) => ({ i: b.id, t: b.title, a: b.author, c: b.category }))
  fs.writeFileSync(path.join(dataDir, 'search-index.json'), JSON.stringify(lite), 'utf8')

  // sitemap.xml（全站详情页 + 分类 + 首页分页）
  const siteBase = 'https://www.loverbook.org'
  const today = new Date().toISOString().slice(0, 10)
  const BOOKS_PER_PAGE = 24
  const homePageRoutes = Array.from(
    { length: Math.max(0, Math.ceil(books.length / BOOKS_PER_PAGE) - 1) },
    (_, i) => `/page/${i + 2}/`,
  )
  const categoryRoutes = catIndex.flatMap(({ name, count }) => {
    const key = `/categories/${encodeURIComponent(name)}/`
    const pages = Math.max(1, Math.ceil(count / BOOKS_PER_PAGE))
    return [key, ...Array.from({ length: pages - 1 }, (_, i) => `/categories/${encodeURIComponent(name)}/page/${i + 2}/`)]
  })
  const urls = ['/', ...homePageRoutes, ...categoryRoutes, ...routes]
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + urls.map((u) => `  <url><loc>${siteBase}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')
    + '\n</urlset>\n'
  fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), sitemap, 'utf8')
  fs.writeFileSync(path.join(root, 'public', 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteBase}/sitemap.xml\n`, 'utf8')

  console.log(`[sync] DONE ${books.length} books, ${catIndex.length} categories, ${sliceCount} slices, ${urls.length} sitemap urls`)
}

main().catch((e) => { console.error(e); process.exit(1) })
