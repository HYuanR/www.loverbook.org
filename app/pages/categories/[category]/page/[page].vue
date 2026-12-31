<template>
  <LibraryGrid :page="page" :category="category" />
</template>
<script setup lang="ts">
const route = useRoute()
const category = computed(() => decodeURIComponent(String(route.params.category || '')))
const page = computed(() => parseInt(String(route.params.page || 1), 10) || 1)
useHead({ title: () => `${category.value} · 分类 - LoverBook` })
</script>
