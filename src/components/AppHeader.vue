<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { APP_NAME, APP_VERSION } from '../version'
import Icon from './Icon.vue'

const TOP_LEVEL = ['home', 'jobs', 'customers', 'reminders', 'new-job']
const route = useRoute()
const router = useRouter()
const title = computed(() => (route.name === 'home' ? '' : String(route.meta.title ?? '')))
// Tilbake-knapp på underskjermer – iPhone har ingen tilbakeknapp når appen er installert
const canGoBack = computed(() => !TOP_LEVEL.includes(String(route.name)))

function back() {
  if (window.history.state?.back) router.back()
  else router.push('/')
}
</script>

<template>
  <header class="header">
    <div class="brand">
      <RouterLink to="/info" class="info" aria-label="Om appen">i</RouterLink>
      <RouterLink to="/" class="name">{{ APP_NAME }}</RouterLink>
      <span class="version">v{{ APP_VERSION }}</span>
    </div>
    <button v-if="canGoBack" class="back" @click="back"><Icon name="back" class="ico" />{{ title }}</button>
    <span v-else class="title">{{ title }}</span>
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
  gap: 8px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.brand { display: flex; align-items: center; gap: 8px; flex: none; }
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
.back {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  padding: 0 8px 0 4px;
  border: 0;
  border-radius: 10px;
  background: var(--surface-2);
  color: var(--text);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.ico { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
</style>
