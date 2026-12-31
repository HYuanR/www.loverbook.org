<template>
  <div>
    <div v-if="pending" class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
    <div v-else-if="error || !book" class="lb-empty"><span uk-icon="warning" /> 书籍不存在或加载失败</div>
    <div v-else>
        <div class="lb-book-head">
          <div class="lb-cover"><img :src="book.cover" :alt="book.title" @error="onCoverError"></div>
          <div style="flex:1;min-width:0">
            <h1 style="font-size:24px;font-weight:700;margin:0 0 8px">{{ book.title }}</h1>
            <div class="lb-muted" style="margin-bottom:8px">{{ book.author }}<template v-if="book.year"> · {{ book.year }}</template><span v-if="book.rating" class="lb-rating"> · {{ book.rating }}</span></div>
            <p style="font-size:14.5px;line-height:1.7">{{ book.description }}</p>
            <div style="margin:8px 0 14px">
              <NuxtLink v-for="tag in book.tags" :key="tag" class="lb-chip" :to="`/search?q=${encodeURIComponent(tag)}`">{{ tag }}</NuxtLink>
            </div>
            <NuxtLink class="uk-button uk-button-primary" style="padding:8px 26px" :to="firstChapter ? `/books/${book.id}/${firstChapter.slug}` : ''">
              {{ t('开始阅读') }}<template v-if="book.chapterCount"> · {{ book.chapterCount }} 章</template>
            </NuxtLink>
          </div>
        </div>

        <div class="uk-margin-top">
          <h2 style="font-size:18px;font-weight:700">{{ t('章节目录') }}</h2>
          <div v-if="chaptersLoading" class="lb-loading"><span uk-spinner="ratio:1" /> 加载章节…</div>
          <div v-else-if="chapters.length" class="lb-chapter-list" style="border:1px solid var(--lb-line);border-radius:12px;padding:6px">
            <NuxtLink v-for="c in chapters" :key="c.slug" :to="`/books/${book.id}/${c.slug}`">
              <span>{{ c.label || c.title }}</span><span class="lb-cp">{{ c.part }}</span>
            </NuxtLink>
          </div>
          <div v-else class="lb-empty">{{ t('暂无内容') }}</div>
        </div>
      </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const bookId = computed(() => String(route.params.bookId || ''))
const { t } = useLocale()
const { findBook, loadChapters } = useLibrary()

const { data: book, pending, error } = await useAsyncData(`lb-book-${bookId.value}`, () => findBook(bookId.value))

const chapters = ref<Array<{ slug: string; title: string; label?: string; part?: string }>>([])
const chaptersLoading = ref(true)
const firstChapter = computed(() => chapters.value[0] || null)

onMounted(async () => {
  if (!book.value) { chaptersLoading.value = false; return }
  try {
    chapters.value = await loadChapters(book.value)
  } catch { /* 目录可重试 */ }
  chaptersLoading.value = false
})

useHead({ title: () => `${book.value?.title || '书籍详情'} - LoverBook` })
useSeoMeta({ description: () => `${book.value?.title || ''} ${book.value?.author || ''}。${book.value?.description || ''}` })

function onCoverError(e: Event) {
  const el = e.target as HTMLImageElement
  el.style.display = 'none'
}
</script>
