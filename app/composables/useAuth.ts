// LoverBook API（api.loverbook.org）客户端：注册/登录/会话/消息/通知/同步
export const API_BASE = 'https://api.loverbook.org'

const TOKEN_KEY = 'lb_token'

export interface LbUser {
  id: number
  username: string
  nickname?: string
  avatar_id?: number
  avatar_url?: string
}

function token(): string {
  if (import.meta.server) return ''
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function useAuth() {
  const user = useState<LbUser | null>('lb-user', () => null)

  async function request(path: string, opts: Record<string, unknown> = {}) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(opts.headers as object || {}) }
    const t = token()
    if (t) headers.Authorization = `Bearer ${t}`
    const res = await $fetch<{ code: number; message?: string; data?: unknown }>(path, {
      baseURL: API_BASE,
      method: opts.method as never || 'GET',
      body: opts.body as never,
      headers,
    })
    if (res.code !== 0) throw new Error(res.message || '请求失败')
    return res.data
  }

  async function loadMe() {
    if (import.meta.server || !token()) return
    try {
      user.value = (await request('/v1/auth/me')) as LbUser
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      user.value = null
    }
  }

  async function login(username: string, password: string) {
    const data = await request('/v1/auth/login', { method: 'POST', body: { username, password } }) as { token: string; user: LbUser }
    localStorage.setItem(TOKEN_KEY, data.token)
    user.value = data.user
    return data.user
  }

  async function register(username: string, password: string, nickname?: string) {
    const data = await request('/v1/auth/register', { method: 'POST', body: { username, password, nickname } }) as { token: string; user: LbUser }
    localStorage.setItem(TOKEN_KEY, data.token)
    user.value = data.user
    return data.user
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    user.value = null
  }

  function avatarUrl(u: LbUser | null | undefined, letter = 'L') {
    if (u?.avatar_url) return u.avatar_url
    const id = ((Number(u?.id) || 1) % 200) + 1
    const s = String(id).padStart(4, '0')
    return `https://static.loverbook.org/avatars/${s}.webp`
  }

  return { user, token, request, loadMe, login, register, logout, avatarUrl }
}

/** 2~3 秒随机轮询：未读消息/通知/在线数 */
export function useSync() {
  const auth = useAuth()
  const sync = useState('lb-sync', () => ({ unread_total: 0, unread_notifications: 0, online_count: 0 }))
  let timer: ReturnType<typeof setTimeout> | null = null

  async function poll() {
    if (import.meta.server || document.hidden) return
    try {
      const data = await auth.request(`/v1/sync?t=${Date.now()}`)
      sync.value = {
        unread_total: Number(data.unread_total || 0),
        unread_notifications: Number(data.unread_notifications || 0),
        online_count: Number(data.online_count || 0),
      }
    } catch { /* 忽略单次失败 */ }
  }

  function start() {
    if (import.meta.server || timer) return
    const loop = () => { poll().finally(() => { timer = setTimeout(loop, 2000 + Math.floor(Math.random() * 1000)) }) }
    loop()
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll() })
  }

  return { sync, start, poll }
}
