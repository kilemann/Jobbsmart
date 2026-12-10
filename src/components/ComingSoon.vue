<script setup lang="ts">
defineProps<{ title: string; version: string; text: string }>()
</script>

<template>
  <section class="card coming">
    <h1>{{ title }}</h1>
    <p class="muted">{{ text }}</p>
    <p class="tag">Kommer i v{{ version }}</p>
  </section>
</template>

<style scoped>
.coming { text-align: center; padding: 32px 16px; }
.tag {
  display: inline-block;
  margin: 8px 0 0;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 0.85rem;
  font-weight: 600;
}
</style>
