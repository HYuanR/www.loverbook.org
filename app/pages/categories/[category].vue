<template>
  <LibraryGrid :category="category" />
</template>
<script setup lang="ts">
const route = useRoute()
const category = computed(() => decodeURIComponent(String(route.params.category || '')))
useHead({ title: () => `${category.value} · 分类 - LoverBook` })
</script>
