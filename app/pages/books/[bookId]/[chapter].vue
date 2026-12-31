<template>
  <div class="lb-reader">
    <div class="lb-reader-progress" :style="{ width: progress + '%' }" />
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
      <NuxtLink v-if="book" :to="`/books/${book.id}/`" class="lb-muted" style="text-decoration:none"><span uk-icon="chevron-left" /> {{ t('返回目录') }}</NuxtLink>
      <b v-if="chapter" style="font-size:17px;margin-left:4px">{{ chapter.label || chapter.title }}</b>
    </div>

    <ClientOnly>
      <div v-if="loading && !rendered" class="lb-loading"><span uk-spinner="ratio:1" /> 正在加载正文…</div>
      <div v-else-if="errorText" class="lb-empty">
        <span uk-icon="warning" /><div style="margin:8px 0">{{ errorText }}</div>
        <button class="uk-button uk-button-primary" @click="retry">重试</button>
      </div>
      <!-- 正文先流式插入，渲染完成前也可读 -->
      <div ref="streamEl" class="lb-reader-body lb-stream" />
      <div class="lb-reader-nav" v-if="chapter">
        <NuxtLink v-if="prevSlug" class="uk-button uk-button-default" :to="`/books/${bookId}/${prevSlug}`">{{ t('上一章') }}</NuxtLink>
        <NuxtLink class="uk-button uk-button-default" :to="`/books/${bookId}/`">{{ t('返回目录') }}</NuxtLink>
        <NuxtLink v-if="nextSlug" class="uk-button uk-button-primary" :to="`/books/${bookId}/${nextSlug}`">{{ t('下一章') }}</NuxtLink>
      </div>
      <template #fallback>
        <div class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const bookId = computed(() => String(route.params.bookId || ''))
const slug = computed(() => String(route.params.chapter || ''))
const { t } = useLocale()
const { findBook, loadChapters, loadChapterText } = useLibrary()

const book = ref<Awaited<ReturnType<typeof findBook>>>(null)
const chapters = ref<Array<{ slug: string; title: string; label?: string; part?: string }>>([])
const chapter = computed(() => chapters.value.find((c) => c.slug === slug.value) || null)
const loading = ref(true)
const errorText = ref('')
const progress = ref(0)
const streamEl = ref<HTMLElement | null>(null)
let rendered = false

const idx = computed(() => chapters.value.findIndex((c) => c.slug === slug.value))
const prevSlug = computed(() => (idx.value > 0 ? chapters.value[idx.value - 1].slug : ''))
const nextSlug = computed(() => (idx.value >= 0 && idx.value < chapters.value.length - 1 ? chapters.value[idx.value + 1].slug : ''))

function renderMarkdown(text: string) {
  // marked 在客户端动态 import，正文为纯文本章节（书站源数据为受控公版内容）
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string)}</p>`)
    .join('\n')
}

async function boot() {
  loading.value = true
  errorText.value = ''
  try {
    if (!book.value) book.value = await findBook(bookId.value)
    if (!book.value) throw new Error('BOOK_NOT_FOUND')
    if (!chapters.value.length) chapters.value = await loadChapters(book.value)
    const streamEl0 = streamEl.value
    // 流式：按段落到达即插入
    const res = await fetch(`${book.value.baseUrl}/content/books/${encodeURIComponent(bookId.value)}/${encodeURIComponent(slug.value)}.md`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const reader = res.body?.getReader()
    const target = streamEl0
    if (reader && target) {
      const decoder = new TextDecoder()
      let buf = ''
      let received = 0
      let totalBytes = Number(res.headers.get('content-length')) || 0
      target.innerHTML = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
        if (totalBytes > 0) progress.value = Math.min(99, Math.round((received / totalBytes) * 100))
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() || ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed) target.insertAdjacentHTML('beforeend', `<p>${trimmed.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string)}</p>`)
        }
      }
      if (buf.trim()) target.insertAdjacentHTML('beforeend', `<p>${buf.trim().replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string)}</p>`)
      progress.value = 100
      rendered = true
    } else {
      const text = await res.text()
      if (streamEl.value) streamEl.value.innerHTML = renderMarkdown(text)
      progress.value = 100
      rendered = true
    }
  } catch (e) {
    errorText.value = e instanceof Error ? e.message : '加载失败'
  }
  loading.value = false
}

function retry() { boot() }

onMounted(boot)
watch(slug, () => { if (import.meta.client) { rendered = false; boot() } })

useHead({ title: () => `${chapter.value?.label || chapter.value?.title || '阅读'} · ${book.value?.title || ''} - LoverBook` })
</script>
