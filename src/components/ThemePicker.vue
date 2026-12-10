<script setup lang="ts">
import { ref } from 'vue'
import { getTheme, setTheme, type ThemeChoice } from '../lib/theme'

const choice = ref<ThemeChoice>(getTheme())
const options: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Lys' },
  { value: 'dark', label: 'Mørk' },
]
function pick(v: ThemeChoice) {
  choice.value = v
  setTheme(v)
}
</script>

<template>
  <section class="card stack">
    <h2>Utseende</h2>
    <div class="seg" role="radiogroup" aria-label="Utseende">
      <button
        v-for="o in options"
        :key="o.value"
        class="chip"
        :class="{ on: choice === o.value }"
        role="radio"
        :aria-checked="choice === o.value"
        @click="pick(o.value)"
      >
        {{ o.label }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.seg .chip { min-height: 48px; }
</style>
