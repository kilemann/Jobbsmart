<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { APP_NAME, APP_VERSION } from '../version'

const route = useRoute()
const title = computed(() => (route.name === 'home' ? '' : String(route.meta.title ?? '')))
</script>

<template>
  <header class="header">
    <div class="brand">
      <RouterLink to="/info" class="info" aria-label="Om appen">i</RouterLink>
      <RouterLink to="/" class="name">{{ APP_NAME }}</RouterLink>
      <span class="version">v{{ APP_VERSION }}</span>
    </div>
    <span class="title">{{ title }}</span>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 20;
  height: calc(var(--header-h) + var(--safe-top));
  padding: var(--safe-top) 12px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.brand { display: flex; align-items: center; gap: 8px; }
.info {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid var(--primary);
  color: var(--primary);
  display: grid;
  place-items: center;
  font-weight: 700;
  font-family: Georgia, serif;
  text-decoration: none;
}
.name { font-weight: 700; font-size: 1.1rem; color: var(--text); text-decoration: none; }
.version { font-size: 0.8rem; color: var(--text-2); }
.title { font-weight: 600; color: var(--text-2); }
</style>
