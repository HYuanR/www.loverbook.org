<template>
  <div>
    <h1 class="lb-page-title">{{ t('搜索') }}</h1>
    <form class="uk-search uk-search-default uk-width-1-1" style="max-width:560px" @submit.prevent="doSearch">
      <span uk-search-icon />
      <input v-model="q" class="uk-search-input" type="search" :placeholder="`${t('搜索')}：书名 / 作者 / 分类`" autofocus>
    </form>

    <div v-if="searched" class="uk-margin-top">
      <div v-if="loading" class="lb-loading"><span uk-spinner="ratio:1" /> 搜索中…</div>
      <div v-else-if="results.length" class="lb-book-grid">
        <NuxtLink v-for="b in results" :key="b.id" class="lb-book-card" :to="`/books/${b.id}/`">
          <div class="lb-cover"><img :src="b.cover" :alt="b.title" loading="lazy" decoding="async"></div>
          <div class="lb-bt">{{ b.title }}</div>
          <div class="lb-ba">{{ b.author }}<span v-if="b.rating" class="lb-rating"> · {{ b.rating }}</span></div>
        </NuxtLink>
      </div>
      <div v-else class="lb-empty"><span uk-icon="search" /><div>{{ t('暂无内容') }}「{{ lastQ }}」</div></div>
    </div>

    <div v-else class="uk-margin-top">
      <h2 style="font-size:16px;font-weight:700">热门分类</h2>
      <div>
        <NuxtLink v-for="c in hotCategories" :key="c.name" class="lb-chip" :to="`/categories/${encodeURIComponent(c.name)}/`">{{ c.name }} {{ c.count }}</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { t } = useLocale()
const { loadIndex, searchBooks } = useLibrary()

const q = ref(String(route.query.q || ''))
const lastQ = ref('')
const loading = ref(false)
const searched = ref(false)
const results = ref<Awaited<ReturnType<typeof searchBooks>>>([])

const hotCategories = ref<Array<{ name: string; count: number }>>([])
onMounted(async () => {
  try {
    const idx = await loadIndex()
    hotCategories.value = (idx.categories || []).slice(0, 24)
  } catch { /* 可缺省 */ }
  if (q.value) doSearch()
})

async function doSearch() {
  lastQ.value = q.value.trim()
  if (!lastQ.value) { searched.value = false; return }
  router.replace({ query: { q: lastQ.value } })
  searched.value = true
  loading.value = true
  try {
    results.value = await searchBooks(lastQ.value)
  } catch { results.value = [] }
  loading.value = false
}

useHead({ title: () => `${t('搜索')} - LoverBook` })
</script>
