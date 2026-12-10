<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { db } from '../data/db'
import { backupIsDue } from '../data/repositories/backup'
import { countDueReminders, getDashboardCards, type DashboardCard } from '../data/repositories/dashboard'
import { upcomingInspections, type UpcomingInspection } from '../data/repositories/inspections'
import { formatDateTime } from '../lib/format'
import { isStandalone } from '../lib/storage'

const cards = ref<DashboardCard[]>([])
const dueReminders = ref(0)
const loaded = ref(false)
const backupDue = ref(false)
const upcoming = ref<UpcomingInspection[]>([])
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
const showInstallHint = isIos && !isStandalone()

onMounted(async () => {
  cards.value = await getDashboardCards(db)
  dueReminders.value = await countDueReminders(db)
  backupDue.value = await backupIsDue(db)
  upcoming.value = await upcomingInspections(db)
  loaded.value = true
})
</script>

<template>
  <main class="page stack">
    <div v-if="showInstallHint" class="card hint">
      <strong>Legg appen på hjemskjermen</strong>
      <p class="muted">
        Trykk Del-knappen i Safari og velg «Legg til på Hjem-skjerm». Ellers kan Safari slette dataene etter 7 dager
        uten bruk.
      </p>
    </div>

    <RouterLink v-if="backupDue" to="/info" class="card hint backup">
      <strong>Tid for backup</strong>
      <span class="muted">Ta backup så dataene ikke går tapt om telefonen blir borte. Trykk her.</span>
    </RouterLink>

    <RouterLink to="/paaminnelser" class="card due" :class="{ alert: dueReminders > 0 }">
      <span class="due-count">{{ dueReminders }}</span>
      <span>{{ dueReminders === 1 ? 'påminnelse' : 'påminnelser' }} i dag</span>
    </RouterLink>

    <div class="grid" :aria-busy="!loaded">
      <RouterLink
        v-for="c in cards"
        :key="c.key"
        :to="{ name: 'jobs', query: { filter: c.key } }"
        class="card stat"
      >
        <span class="count">{{ c.count }}</span>
        <span class="label">{{ c.label }}</span>
      </RouterLink>
    </div>

    <section v-if="upcoming.length" class="stack">
      <h2>Neste befaringer</h2>
      <RouterLink v-for="i in upcoming" :key="i.id" :to="{ name: 'job', params: { id: i.jobId } }" class="card list-item">
        <span class="title">{{ formatDateTime(i.scheduledAt!) }}</span>
        <span>{{ i.jobTitle }}<template v-if="i.customerName"> · {{ i.customerName }}</template></span>
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.hint { border-color: var(--accent); }
.hint p { margin: 4px 0 0; }
.backup { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--text); }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.stat, .due { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--text); min-height: 96px; }
.count, .due-count { font-size: 2rem; font-weight: 700; line-height: 1; }
.label { color: var(--text-2); font-weight: 600; }
.due { flex-direction: row; align-items: center; gap: 12px; min-height: 64px; }
.due.alert { border-color: var(--accent); }
.due.alert .due-count { color: var(--accent); }
</style>
