<template>
  <div class="lb-shell">
    <!-- 移动端顶栏 -->
    <div class="lb-topbar">
      <button class="uk-button uk-button-default uk-padding-remove" style="border:none" @click="drawer = !drawer" aria-label="菜单">
        <span uk-icon="menu" uk-ratio="1.2" />
      </button>
      <NuxtLink to="/" style="display:flex;align-items:center;gap:8px;text-decoration:none;color:var(--lb-fg)">
        <img src="/brand/logo.webp" alt="LoverBook" style="width:26px;height:26px">
        <b style="font-size:15px">LoverBook</b>
      </NuxtLink>
      <span style="margin-left:auto" class="lb-muted" v-if="auth.user.value">
        <span uk-icon="user"></span> {{ displayName }}
      </span>
      <NuxtLink v-else to="/account" class="uk-button uk-button-primary uk-text-bold" style="padding:5px 16px">登录</NuxtLink>
    </div>

    <!-- 侧边栏 -->
    <aside class="lb-sidebar" :class="{ 'lb-open': drawer }">
      <div class="lb-side-hero" :style="{ backgroundImage: bingUrl ? `url(${bingUrl})` : 'linear-gradient(135deg, var(--lb-accent-weak), #fff)' }">
        <NuxtLink to="/account" class="lb-hero-avatar" v-if="auth.user.value">
          <img :src="auth.avatarUrl(auth.user.value)" alt="" style="width:100%;height:100%;object-fit:cover">
        </NuxtLink>
        <NuxtLink to="/account" class="lb-hero-avatar" v-else>L</NuxtLink>
        <span class="lb-hero-name">{{ auth.user.value ? displayName : t('登录') }} · {{ t('我的书架') }}</span>
      </div>

      <nav class="lb-menu">
        <NuxtLink to="/" @click="drawer = false"><span uk-icon="home" /> {{ t('首页') }} · {{ t('全部书籍') }}</NuxtLink>
        <NuxtLink to="/search" @click="drawer = false"><span uk-icon="search" /> {{ t('搜索') }}</NuxtLink>
        <NuxtLink to="/messages" @click="drawer = false"><span uk-icon="comments" /> {{ t('消息') }}
          <span v-if="sync.sync.value.unread_total > 0" class="uk-badge lb-badge">{{ sync.sync.value.unread_total > 99 ? '99+' : sync.sync.value.unread_total }}</span>
        </NuxtLink>
        <NuxtLink to="/account" @click="drawer = false"><span uk-icon="user" /> {{ t('账号') }}</NuxtLink>
        <NuxtLink to="/about" @click="drawer = false"><span uk-icon="info" /> 关于</NuxtLink>
      </nav>

      <div class="lb-swatches">
        <span v-for="c in accents" :key="c" class="lb-swatch" :data-active="c === accent.value ? '1' : '0'"
          :style="{ background: SWATCH_COLORS[c] }" :title="c" @click="setAccent(c)" />
      </div>
      <div class="lb-lang">
        <button v-for="l in locales" :key="l" :data-active="l === locale.value ? '1' : '0'" @click="setLocale(l)">{{ LANG_LABEL[l] }}</button>
      </div>
      <div style="margin-top:auto; padding:0 16px 14px" class="lb-muted">
        <div style="font-size:12px">© 2026 LoverBook</div>
        <div style="font-size:12px" v-if="sync.sync.value.online_count">{{ sync.sync.value.online_count }} {{ t('在线') }}</div>
      </div>
    </aside>
    <div class="lb-mask" :class="{ 'lb-open': drawer }" @click="drawer = false" />

    <main class="lb-main">
      <slot />
    </main>

    <!-- 移动端底部 tabbar -->
    <nav class="lb-tabbar">
      <NuxtLink to="/"><span uk-icon="home" />{{ t('首页') }}</NuxtLink>
      <NuxtLink to="/search"><span uk-icon="search" />{{ t('搜索') }}</NuxtLink>
      <NuxtLink to="/messages">
        <span uk-icon="comments" />{{ t('消息') }}
        <span v-if="sync.sync.value.unread_total > 0" class="uk-badge" style="position:absolute;top:-4px;right:-2px">{{ sync.sync.value.unread_total > 99 ? '99+' : sync.sync.value.unread_total }}</span>
      </NuxtLink>
      <NuxtLink to="/account"><span uk-icon="user" />{{ t('账号') }}</NuxtLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
const auth = useAuth()
const sync = useSync()
const { t, locale, setLocale, locales } = useLocale()
const { accent, setAccent, accents } = useAccent()

const drawer = ref(false)
const bingUrl = ref('')

const SWATCH_COLORS: Record<string, string> = {
  indigo: '#4f46e5', blue: '#2563eb', teal: '#0d9488', green: '#16a34a', amber: '#d97706', red: '#dc2626',
  rose: '#e11d48', violet: '#7c3aed', cyan: '#0891b2', slate: '#475569', fuchsia: '#c026d3', lime: '#65a30d',
}
const LANG_LABEL: Record<string, string> = { 'zh-CN': '简体', 'zh-TW': '繁體', en: 'EN', ja: '日本語', ko: '한국어' }

const displayName = computed(() => auth.user.value?.nickname || auth.user.value?.username || '')

onMounted(async () => {
  try {
    const data = await $fetch<{ url: string }>('https://api.loverbook.org/v1/bing-daily')
    bingUrl.value = data.url
  } catch { /* 头图可缺省 */ }
})
</script>
