<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import 'assets/css/main.css'
import 'uikit/dist/css/uikit.min.css'

const { accent, init: initAccent } = useAccent()
const { init: initLocale } = useLocale()
const auth = useAuth()
const sync = useSync()

if (import.meta.client) {
  initAccent()
  initLocale()
  auth.loadMe().then(() => sync.start())
  // UIkit 图标只在启动时扫描一次 DOM；路由切换后对新增 [uk-icon] 重扫
  const router = useRouter()
  router.afterEach(() => {
    setTimeout(() => {
      const uk = (window as unknown as { UIkit?: { icon?: (el: Element) => void } }).UIkit
      if (uk?.icon) uk.icon(document.body)
    }, 30)
  })
}

useHead({
  bodyAttrs: {
    'data-lb-accent': accent,
  },
})
</script>
