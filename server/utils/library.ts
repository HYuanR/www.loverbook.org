import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

function getResourceCacheDir() {
  return process.env.LOVERBOOK_RESOURCE_CACHE || join(tmpdir(), 'loverbook-resource-cache')
}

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

export function readLibrary(): BookSummary[] {
  return JSON.parse(readFileSync(join(getResourceCacheDir(), 'library', 'books.json'), 'utf8'))
}

export function readLibraryIndex() {
  return JSON.parse(readFileSync(join(getResourceCacheDir(), 'library', 'index.json'), 'utf8'))
}

export function readBook(id: string): BookSummary | null {
  return readLibrary().find((b) => b.id === id) || null
}
