<template>
  <div>
    <h1 class="lb-page-title">{{ t('消息') }}</h1>

    <ClientOnly>
      <div v-if="!auth.user.value" class="lb-empty">
        <span uk-icon="lock" />
        <div style="margin:8px 0">{{ t('登录后可使用消息与收藏') }}</div>
        <NuxtLink to="/account" class="uk-button uk-button-primary">{{ t('登录') }}</NuxtLink>
      </div>

      <template v-else>
        <ul class="uk-tab" style="margin-bottom:8px">
          <li :class="{ 'uk-active': tab === 'chats' }"><a href="#" @click.prevent="tab = 'chats'">会话<span v-if="unreadChats" class="uk-badge uk-margin-small-left">{{ unreadChats }}</span></a></li>
          <li :class="{ 'uk-active': tab === 'notices' }"><a href="#" @click.prevent="tab = 'notices'">通知<span v-if="unreadNotices" class="uk-badge uk-margin-small-left">{{ unreadNotices }}</span></a></li>
        </ul>

        <div v-if="tab === 'chats' && !activeChat">
          <div v-if="loading" class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
          <div v-else-if="conversations.length" class="lb-msg-list">
            <a v-for="c in conversations" :key="c.id" href="#" @click.prevent="openChat(c)">
              <span class="lb-msg-avatar"><img :src="c.avatar" alt="" loading="lazy"></span>
              <span style="flex:1;min-width:0">
                <span style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14.5px">{{ c.title }}</b><span class="lb-muted" style="font-size:12px">{{ (c.updated_at || '').slice(5, 16) }}</span></span>
                <span class="lb-muted" style="font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ c.last_message }}</span>
              </span>
            </a>
          </div>
          <div v-else class="lb-empty"><span uk-icon="comments" /><div>{{ t('暂无内容') }}</div></div>
        </div>

        <div v-else-if="activeChat">
          <a href="#" class="lb-muted" style="text-decoration:none" @click.prevent="activeChat = null"><span uk-icon="chevron-left" /> 返回</a>
          <b style="margin-left:8px">{{ activeChat.title }}</b>
          <div v-if="chatLoading" class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
          <div v-else class="uk-margin-top" style="display:flex;flex-direction:column;gap:10px">
            <div v-for="m in chatMessages" :key="m.id" :style="m.sender_id === auth.user.value?.id ? 'align-self:flex-end' : 'align-self:flex-start'"
              style="max-width:75%;padding:8px 14px;border-radius:14px;background:var(--lb-accent-weak);font-size:14.5px">
              {{ m.body || m.content }}
            </div>
            <div v-if="!chatMessages.length" class="lb-empty">{{ t('暂无内容') }}</div>
          </div>
        </div>

        <div v-else>
          <div v-if="loading" class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div>
          <div v-else-if="notices.length" class="lb-msg-list">
            <div v-for="n in notices" :key="n.id" style="display:flex;gap:12px;padding:12px 8px;border-radius:12px;align-items:center">
              <span class="lb-msg-avatar"><span uk-icon="bell" /></span>
              <span style="flex:1;min-width:0">
                <span style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14.5px">{{ n.title }}</b><span class="lb-muted" style="font-size:12px">{{ (n.created_at || '').slice(5, 16) }}</span></span>
                <span class="lb-muted" style="font-size:13px;display:block">{{ n.body }}</span>
              </span>
              <span v-if="!n.is_read" class="uk-badge" />
            </div>
          </div>
          <div v-else class="lb-empty"><span uk-icon="bell" /><div>{{ t('暂无内容') }}</div></div>
        </div>
      </template>
      <template #fallback><div class="lb-loading"><span uk-spinner="ratio:1" /> 加载中…</div></template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
const auth = useAuth()
const { t } = useLocale()

const tab = ref<'chats' | 'notices'>('chats')
const loading = ref(false)
const conversations = ref<Array<{ id: string; title: string; last_message: string; avatar: string; updated_at: string }>>([])
const notices = ref<Array<{ id: number; title: string; body: string; is_read: number; created_at: string }>>([])
const activeChat = ref<{ id: string; title: string } | null>(null)
const chatLoading = ref(false)
const chatMessages = ref<Array<{ id: number; sender_id: number; body?: string; content?: string }>>([])
const unreadChats = computed(() => conversations.value.filter((c) => c.unread).length)

async function openChat(c: { id: string; title: string }) {
  activeChat.value = c
  chatLoading.value = true
  chatMessages.value = []
  try {
    const data = await auth.request(`/v1/messages/conversations/${c.id}/messages`) as { messages?: Array<{ id: number; sender_id: number; body?: string; content?: string }> }
    chatMessages.value = data.messages || []
  } catch { /* 忽略 */ }
  chatLoading.value = false
}

async function load() {
  if (!auth.user.value) return
  loading.value = true
  try {
    const data = await auth.request('/v1/messages/conversations') as { conversations?: Array<{ id: string; title: string; last_message: string; updated_at: string; unread?: number }> }
    conversations.value = (data.conversations || []).map((c, i) => ({
      ...c,
      unread: c.unread || 0,
      avatar: `https://static.loverbook.org/avatars/${String((i * 37) % 200 + 1).padStart(4, '0')}.webp`,
    }))
    const nd = await auth.request('/v1/notifications') as { notifications?: Array<{ id: number; title: string; body: string; is_read: number; created_at: string }> }
    notices.value = nd.notifications || []
  } catch { /* 忽略 */ }
  loading.value = false
}

watch(() => auth.user.value?.id, (v) => { if (v) load() }, { immediate: true })

useHead({ title: () => `${t('消息')} - LoverBook` })
</script>
