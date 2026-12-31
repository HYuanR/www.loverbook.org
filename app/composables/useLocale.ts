// 12 主题色点 + 5 语言切换（localStorage 持久化）
const ACCENTS = ['indigo', 'blue', 'teal', 'green', 'amber', 'red', 'rose', 'violet', 'cyan', 'slate', 'fuchsia', 'lime']

const LOCALES: Record<string, Record<string, string>> = {
  'zh-CN': {},
  'zh-TW': {
    '全部书籍': '全部書籍', '分类': '分類', '搜索': '搜尋', '消息': '訊息', '账号': '帳號',
    '我的书架': '我的書架', '登录': '登入', '注册': '註冊', '退出': '登出', '首页': '首頁',
    '上一章': '上一章', '下一章': '下一章', '返回目录': '返回目錄', '开始阅读': '開始閱讀',
    '章节目录': '章節目錄', '暂无内容': '暫無內容', '登录后可使用消息与收藏': '登入後可使用訊息與收藏',
    '未读': '未讀', '在线': '在線', '阅读': '閱讀', '第': '第', '页': '頁',
  },
  en: {
    '全部书籍': 'All Books', '分类': 'Categories', '搜索': 'Search', '消息': 'Messages', '账号': 'Account',
    '我的书架': 'My Shelf', '登录': 'Sign in', '注册': 'Sign up', '退出': 'Sign out', '首页': 'Home',
    '上一章': 'Previous', '下一章': 'Next', '返回目录': 'Contents', '开始阅读': 'Start reading',
    '章节目录': 'Chapters', '暂无内容': 'Nothing here yet', '登录后可使用消息与收藏': 'Sign in to use messages & favorites',
    '未读': 'unread', '在线': 'online', '阅读': 'Read', '第': 'Page ', '页': '',
  },
  ja: {
    '全部书籍': 'すべての本', '分类': 'カテゴリ', '搜索': '検索', '消息': 'メッセージ', '账号': 'アカウント',
    '我的书架': 'マイ本棚', '登录': 'ログイン', '注册': '登録', '退出': 'ログアウト', '首页': 'ホーム',
    '上一章': '前の章', '下一章': '次の章', '返回目录': '目次へ', '开始阅读': '読み始める',
    '章节目录': '目次', '暂无内容': 'まだ何もありません', '登录后可使用消息与收藏': 'ログインでメッセージと收藏を利用可能',
    '未读': '未読', '在线': 'オンライン', '阅读': '読む', '第': '', '页': 'ページ',
  },
  ko: {
    '全部书籍': '모든 책', '分类': '카테고리', '搜索': '검색', '消息': '메시지', '账号': '계정',
    '我的书架': '내 서재', '登录': '로그인', '注册': '회원가입', '退出': '로그아웃', '首页': '홈',
    '上一章': '이전 장', '下一章': '다음 장', '返回目录': '목차로', '开始阅读': '읽기 시작',
    '章节目录': '목차', '暂无内容': '아직 내용이 없습니다', '登录后可使用消息与收藏': '로그인 후 메시지와 즐겨찾기를 사용할 수 있습니다',
    '未读': '읽지 않음', '在线': '온라인', '阅读': '읽기', '第': '', '页': '페이지',
  },
}

export function useLocale() {
  const locale = useState('lb-locale', () => 'zh-CN')

  function t(key: string) {
    const dict = LOCALES[locale.value]
    return (dict && dict[key]) || key
  }

  function setLocale(next: string) {
    if (import.meta.client) localStorage.setItem('lb_locale', next)
    locale.value = next
  }

  function init() {
    if (import.meta.client) {
      locale.value = localStorage.getItem('lb_locale') || 'zh-CN'
    }
  }

  return { locale, t, setLocale, init, locales: Object.keys(LOCALES) }
}

export function useAccent() {
  const accent = useState('lb-accent', () => 'indigo')

  function setAccent(next: string) {
    if (import.meta.client) localStorage.setItem('lb_accent', next)
    accent.value = next
  }

  function init() {
    if (import.meta.client) {
      accent.value = localStorage.getItem('lb_accent') || 'indigo'
    }
  }

  return { accent, setAccent, init, accents: ACCENTS }
}
