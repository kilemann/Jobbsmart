<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { logError } from '../lib/errorLog'

// Ny versjon lastes i bakgrunnen; brukeren bestemmer når den tas i bruk.
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisterError(error: unknown) {
    logError(error instanceof Error ? error.message : String(error), 'service worker')
  },
})
</script>

<template>
  <div v-if="needRefresh" class="banner" role="status">
    <span>Ny versjon tilgjengelig</span>
    <button class="btn btn-primary" @click="updateServiceWorker(true)">Oppdater</button>
  </div>
</template>

<style scoped>
.banner {
  position: fixed;
  z-index: 30;
  left: 12px;
  right: 12px;
  bottom: calc(var(--nav-h) + var(--safe-bottom) + 12px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 10px 10px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--primary);
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.2);
  font-weight: 600;
}
</style>
