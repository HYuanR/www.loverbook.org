<template>
  <LibraryGrid :page="1" />
</template>
<script setup lang="ts">
useHead({ title: () => `全部书籍 - LoverBook` })
useSeoMeta({ description: 'LoverBook 书库：在线阅读一万部公有领域经典书籍。' })
</script>
