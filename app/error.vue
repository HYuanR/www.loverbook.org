<template>
  <div class="lb-empty" style="padding:100px 0">
    <span uk-icon="warning" ratio="2" />
    <h1 style="font-size:22px;font-weight:700;margin:14px 0 6px">404 · 页面不存在</h1>
    <p class="lb-muted">你访问的页面不在书架上</p>
    <div style="margin-top:12px">
      <NuxtLink class="uk-button uk-button-primary" to="/">返回书库</NuxtLink>
    </div>
  </div>
</template>
<script setup lang="ts">
useHead({ title: '404 - LoverBook' })
</script>
