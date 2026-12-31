<template>
  <LibraryGrid :page="page" />
</template>
<script setup lang="ts">
const route = useRoute()
const page = computed(() => parseInt(String(route.params.page || 1), 10) || 1)
useHead({ title: () => `全部书籍 · 第 ${page.value} 页 - LoverBook` })
</script>
