// 书库数据访问：静态分片（构建期生成到 /data/）+ 运行时按需加载与内存缓存
export interface BookSummary {
  id: string
  title: string
  author: string
  description: string
  cover: string
  category: string
  tags: string[]
  rating: number
  year: string
  chapterCount: number
  site: string
  baseUrl: string
}

export interface LibraryIndex {
  total: number
  sliceCount: number
  categories: Array<{ name: string; count: number }>
}

export const BOOKS_PER_PAGE = 24

const slices = new Map<number, Promise<BookSummary[]>>()
let indexPromise: Promise<LibraryIndex> | null = null
let allCache: BookSummary[] | null = null
let serverAll: BookSummary[] | null = null
let serverIndex: LibraryIndex | null = null

async function fetchJson(url: string) {
  const res = await fetch(url, { cache: 'force-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res.json()
}

export function useLibrary() {
  const server = import.meta.server

  async function loadIndex(): Promise<LibraryIndex> {
    if (server) {
      if (!serverIndex) serverIndex = await $fetch<LibraryIndex>('/api/library-index')
      return serverIndex
    }
    if (!indexPromise) indexPromise = fetchJson('/data/index.json')
    return indexPromise
  }

  async function loadSlice(i: number): Promise<BookSummary[]> {
    if (!slices.has(i)) {
      const name = String(i).padStart(3, '0')
      slices.set(i, fetchJson(`/data/books-${name}.json`))
    }
    return slices.get(i)!
  }

  async function loadAll(): Promise<BookSummary[]> {
    if (server) {
      if (!serverAll) serverAll = await $fetch<BookSummary[]>('/api/library')
      return serverAll
    }
    if (allCache) return allCache
    const idx = await loadIndex()
    const parts = await Promise.all(Array.from({ length: idx.sliceCount }, (_, i) => loadSlice(i)))
    allCache = parts.flat()
    return allCache
  }

  /** 书籍详情：SSR 走单书接口（payload 轻量），客户端走单书静态文件（600B，直链秒开） */
  async function findBook(id: string): Promise<BookSummary | null> {
    if (server) {
      try {
        return await $fetch<BookSummary>(`/api/books/${encodeURIComponent(id)}`)
      } catch {
        return null
      }
    }
    try {
      return await fetchJson(`/data/book/${encodeURIComponent(id)}.json`)
    } catch {
      try {
        const all = await loadAll()
        return all.find((b) => b.id === id) || null
      } catch {
        return null
      }
    }
  }

  /** 章节目录：运行时直连资源站单书清单（CORS 开放） */
  async function loadChapters(book: BookSummary) {
    const res = await fetchJson(`${book.baseUrl}/api/books/${encodeURIComponent(book.id)}.json`)
    return (res.chapters || []) as Array<{ slug: string; title: string; label?: string; part?: string }>
  }

  /** 章节正文 Markdown */
  async function loadChapterText(book: BookSummary, slug: string): Promise<string> {
    const res = await fetch(`${book.baseUrl}/content/books/${encodeURIComponent(book.id)}/${encodeURIComponent(slug)}.md`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.text()
  }

  let searchIdxPromise: Promise<Array<{ i: string; t: string; a: string; c: string }>> | null = null

  /** 轻量搜索索引（~1MB 一次加载，内存过滤） */
  async function loadSearchIndex() {
    if (!searchIdxPromise) searchIdxPromise = fetchJson('/data/search-index.json')
    return searchIdxPromise
  }

  async function searchBooks(q: string, limit = 30): Promise<BookSummary[]> {
    const needle = q.trim().toLowerCase()
    if (!needle) return []
    const lite = await loadSearchIndex()
    const hits: string[] = []
    for (const row of lite) {
      const hay = `${row.t} ${row.a} ${row.c}`.toLowerCase()
      if (hay.includes(needle)) hits.push(row.i)
      if (hits.length >= limit) break
    }
    if (!hits.length) return []
    // 单书文件并发取详情
    const results = await Promise.all(hits.map((id) =>
      fetchJson(`/data/book/${encodeURIComponent(id)}.json`).catch(() => null),
    ))
    return results.filter(Boolean) as BookSummary[]
  }

  return { loadIndex, loadSlice, loadAll, findBook, loadChapters, loadChapterText, searchBooks, paginate }
}

export function paginate<T>(arr: T[], page: number, per = BOOKS_PER_PAGE) {
  const pages = Math.max(1, Math.ceil(arr.length / per))
  const p = Math.min(Math.max(1, page), pages)
  return { items: arr.slice((p - 1) * per, p * per), page: p, pages, total: arr.length }
}
