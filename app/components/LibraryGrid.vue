<template>
  <div>
    <h1 class="lb-page-title">{{ heading }} <span class="lb-muted" style="font-size:14px;font-weight:400">{{ total }} 本</span></h1>

    <div class="uk-margin-bottom" style="display:flex;gap:8px;flex-wrap:wrap">
      <NuxtLink class="lb-chip" :class="{ 'router-link-active': !category }" to="/">全部</NuxtLink>
      <NuxtLink v-for="c in topCategories" :key="c.name" class="lb-chip"
        :class="{ 'router-link-active': c.name === category }"
        :to="`/categories/${encodeURIComponent(c.name)}/`">{{ c.name }} {{ c.count }}</NuxtLink>
    </div>

    <div v-if="pending" class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
    <div v-else-if="error" class="lb-empty"><span uk-icon="warning" /> 加载失败，请刷新重试</div>
    <div v-else class="lb-book-grid">
      <NuxtLink v-for="b in items" :key="b.id" class="lb-book-card" :to="`/books/${b.id}/`">
        <div class="lb-cover"><img :src="b.cover" :alt="b.title" loading="lazy" decoding="async" @error="onCoverError($event, b)"></div>
        <div class="lb-bt">{{ b.title }}</div>
        <div class="lb-ba">{{ b.author }}<span v-if="b.rating" class="lb-rating"> · {{ b.rating }}</span></div>
      </NuxtLink>
    </div>

    <div v-if="!pending && !error" class="lb-pagination">
      <NuxtLink v-if="page > 1" :to="pagelink(page - 1)">上一页</NuxtLink>
      <span class="lb-muted" style="padding:6px 4px">{{ page }} / {{ pages }}</span>
      <NuxtLink v-if="page < pages" :to="pagelink(page + 1)">下一页</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ category?: string; page?: number }>()
const { t } = useLocale()
const { loadIndex, loadAll, paginate } = useLibrary()

const currentPage = computed(() => Math.max(1, Number(props.page) || 1))
const index = useAsyncData('lb-library-index', () => loadIndex())
const total = computed(() => index.data.value?.total ?? 0)
const topCategories = computed(() => (index.data.value?.categories || []).slice(0, 18))
const heading = computed(() => (props.category ? `${props.category} · ${t('分类')}` : t('全部书籍')))

const { data, pending, error } = await useAsyncData(
  `lb-books-${props.category || 'all'}-${currentPage.value}`,
  async () => {
    const all = await loadAll()
    const filtered = props.category ? all.filter((b) => b.category === props.category) : all
    return paginate(filtered, currentPage.value)
  },
)
const items = computed(() => data.value?.items || [])
const pages = computed(() => data.value?.pages || 1)

function pagelink(p: number) {
  if (props.category) return p === 1 ? `/categories/${encodeURIComponent(props.category)}/` : `/categories/${encodeURIComponent(props.category)}/page/${p}/`
  return p === 1 ? '/' : `/page/${p}/`
}

function onCoverError(e: Event, b: { title: string }) {
  const el = e.target as HTMLImageElement
  el.style.display = 'none'
  el.parentElement?.insertAdjacentHTML('beforeend', `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--lb-accent);font-weight:700;font-size:22px">${b.title.slice(0, 1)}</div>`)
}
</script>
