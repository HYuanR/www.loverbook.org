<template>
  <div style="max-width:720px">
    <h1 class="lb-page-title">关于 LoverBook</h1>
    <p>LoverBook 是爱好读书者与探索者的线上书房，在线阅读一万部公有领域经典书籍。</p>
    <p class="lb-muted">数据来源：bres 分布式资源站（book-resource-site/v1 协议）· 用户系统与消息：api.loverbook.org</p>
    <div style="margin-top:16px">
      <NuxtLink class="lb-chip" to="/">返回书库</NuxtLink>
      <NuxtLink class="lb-chip" to="/search">搜索书籍</NuxtLink>
    </div>
  </div>
</template>
<script setup lang="ts">
useHead({ title: '关于 - LoverBook' })
</script>
