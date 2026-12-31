<template>
  <div>
    <h1 class="lb-page-title">{{ t('账号') }}</h1>
    <ClientOnly>
      <!-- 已登录：账号中心 -->
      <div v-if="auth.user.value" style="max-width:560px">
        <div style="display:flex;gap:16px;align-items:center;margin-bottom:20px">
          <span class="lb-msg-avatar" style="width:64px;height:64px;flex:0 0 64px">
            <img :src="auth.avatarUrl(auth.user.value)" alt="">
          </span>
          <div>
            <div style="font-size:18px;font-weight:700">{{ auth.user.value.nickname || auth.user.value.username }}</div>
            <div class="lb-muted" style="font-size:13px">@{{ auth.user.value.username }}</div>
          </div>
        </div>

        <div class="uk-card uk-card-body" style="margin-bottom:14px">
          <h3 style="font-size:15px;font-weight:700;margin:0 0 10px">{{ t('我的书架') }}</h3>
          <div v-if="shelf.length" class="lb-book-grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">
            <NuxtLink v-for="b in shelf" :key="b.id" class="lb-book-card" :to="`/books/${b.id}/`">
              <div class="lb-cover"><img :src="b.cover" :alt="b.title" loading="lazy"></div>
              <div class="lb-bt">{{ b.title }}</div>
            </NuxtLink>
          </div>
          <div v-else class="lb-empty" style="padding:20px 0">{{ t('暂无内容') }}</div>
        </div>

        <div class="uk-card uk-card-body">
          <h3 style="font-size:15px;font-weight:700;margin:0 0 10px">头像</h3>
          <p class="lb-muted" style="font-size:13px">上传头像后自动同步至静态 CDN（双节点直链）。</p>
          <input type="file" accept="image/*" @change="uploadAvatar">
          <div v-if="uploadMsg" class="lb-muted" style="font-size:13px;margin-top:8px">{{ uploadMsg }}</div>
        </div>

        <button class="uk-button uk-button-default uk-margin-top" @click="auth.logout(); reload()">{{ t('退出') }}</button>
      </div>

      <!-- 未登录：登录/注册 -->
      <div v-else style="max-width:420px">
        <div class="uk-card uk-card-body">
          <ul class="uk-tab">
            <li :class="{ 'uk-active': mode === 'login' }"><a href="#" @click.prevent="mode = 'login'">{{ t('登录') }}</a></li>
            <li :class="{ 'uk-active': mode === 'register' }"><a href="#" @click.prevent="mode = 'register'">{{ t('注册') }}</a></li>
          </ul>
          <form class="uk-form-stacked" @submit.prevent="submit">
            <div class="uk-margin">
              <label class="uk-form-label">用户名</label>
              <input v-model="username" class="uk-input" required autocomplete="username">
            </div>
            <div class="uk-margin" v-if="mode === 'register'">
              <label class="uk-form-label">昵称（可选）</label>
              <input v-model="nickname" class="uk-input">
            </div>
            <div class="uk-margin">
              <label class="uk-form-label">密码</label>
              <input v-model="password" class="uk-input" type="password" required autocomplete="current-password">
            </div>
            <div v-if="authError" style="color:var(--lb-accent);font-size:13px;margin-bottom:8px">{{ authError }}</div>
            <button class="uk-button uk-button-primary uk-width-1-1" :disabled="busy">{{ busy ? '…' : (mode === 'login' ? t('登录') : t('注册')) }}</button>
          </form>
        </div>
      </div>
      <template #fallback><div class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div></template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
const auth = useAuth()
const { t } = useLocale()

const mode = ref<'login' | 'register'>('login')
const username = ref('')
const nickname = ref('')
const password = ref('')
const authError = ref('')
const busy = ref(false)
const uploadMsg = ref('')
const shelf = ref<Array<{ id: string; title: string; cover: string }>>([])

async function submit() {
  authError.value = ''
  busy.value = true
  try {
    if (mode.value === 'login') await auth.login(username.value, password.value)
    else await auth.register(username.value, password.value, nickname.value || undefined)
    password.value = ''
  } catch (e) {
    authError.value = e instanceof Error ? e.message : '操作失败'
  }
  busy.value = false
}

async function uploadAvatar(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadMsg.value = '上传中…'
  const reader = new FileReader()
  reader.onload = async () => {
    try {
      const data = (reader.result as string).split(',')[1]
      const res = await auth.request('/v1/uploads', { method: 'POST', body: { data } }) as { url: string }
      uploadMsg.value = `已上传：${res.url}`
    } catch (err) {
      uploadMsg.value = err instanceof Error ? err.message : '上传失败'
    }
  }
  reader.readAsDataURL(file)
}

function reload() { location.reload() }

// 本地书架（localStorage 收藏的书籍 id）
onMounted(() => {
  try {
    const ids = JSON.parse(localStorage.getItem('lb_shelf') || '[]') as string[]
    if (ids.length) {
      // 从分片里捞这几本
      import('~/composables/useLibrary').then(async ({ useLibrary }) => {
        const { loadAll } = useLibrary()
        const all = await loadAll()
        shelf.value = all.filter((b) => ids.includes(b.id)).map((b) => ({ id: b.id, title: b.title, cover: b.cover }))
      })
    }
  } catch { /* 空 */ }
})

useHead({ title: () => `${t('账号')} - LoverBook` })
</script>
