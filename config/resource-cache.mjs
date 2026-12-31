import os from 'node:os'
import path from 'node:path'

export function getResourceCacheDir() {
  return process.env.LOVERBOOK_RESOURCE_CACHE || path.join(os.tmpdir(), 'loverbook-resource-cache')
}
