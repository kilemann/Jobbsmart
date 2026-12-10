<script setup lang="ts">
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { countDueReminders } from '../data/repositories/dashboard'

const { data: due } = useLive(() => countDueReminders(db), 0)
const items = [
  { to: '/', label: 'Hjem', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/jobber', label: 'Jobber', icon: 'M8 4h8v3H8zM5 7h14v13H5zM9 12h6M9 16h4' },
  { to: '/kunder', label: 'Kunder', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6' },
  { to: '/paaminnelser', label: 'Påminn.', icon: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4' },
]
</script>

<template>
  <nav class="nav" aria-label="Hovedmeny">
    <RouterLink v-for="item in items.slice(0, 2)" :key="item.to" :to="item.to" class="item">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
      <span>{{ item.label }}</span>
    </RouterLink>
    <RouterLink to="/ny" class="plus" aria-label="Ny jobb">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </RouterLink>
    <RouterLink v-for="item in items.slice(2)" :key="item.to" :to="item.to" class="item">
      <span v-if="item.to === '/paaminnelser' && due > 0" class="badge" :aria-label="`${due} påminnelser`">{{ due }}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.nav {
  position: fixed;
  inset: auto 0 0 0;
  z-index: 20;
  height: calc(var(--nav-h) + var(--safe-bottom));
  padding-bottom: var(--safe-bottom);
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  background: var(--surface);
  border-top: 1px solid var(--border);
}
.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-height: 56px;
  justify-content: center;
  color: var(--text-2);
  text-decoration: none;
  font-size: 0.75rem;
}
.item svg, .plus svg {
  width: 26px;
  height: 26px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.item { position: relative; }
.badge {
  position: absolute;
  top: 4px;
  left: calc(50% + 6px);
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 10px;
  background: var(--danger);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 700;
  display: grid;
  place-items: center;
}
.item.router-link-exact-active { color: var(--primary); font-weight: 600; }
.plus {
  justify-self: center;
  width: 60px;
  height: 60px;
  margin-top: -22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: #1b1f24;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.25);
}
.plus svg { width: 30px; height: 30px; stroke-width: 2.6; }
</style>
