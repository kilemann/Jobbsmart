<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ReminderItem from '../components/ReminderItem.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { backupIsDue } from '../data/repositories/backup'
import { getDashboardCards, type DashboardCard } from '../data/repositories/dashboard'
import { companyReadyForInvoice, getCompany } from '../data/repositories/settings'
import type { CompanySettings } from '../data/types'
import { upcomingInspections, type UpcomingInspection } from '../data/repositories/inspections'
import { listReminders, reminderGroup, type ReminderWithJob } from '../data/repositories/reminders'
import { formatDateTime } from '../lib/format'
import { isStandalone } from '../lib/storage'

const MAX_TODAY = 5
const backupDue = ref(false)
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
const showInstallHint = isIos && !isStandalone()

const { data: cards, loaded } = useLive<DashboardCard[]>(() => getDashboardCards(db), [])
const { data: upcoming } = useLive<UpcomingInspection[]>(() => upcomingInspections(db), [])
const { data: open } = useLive<ReminderWithJob[]>(() => listReminders(db, { open: true }), [])
const { data: company } = useLive<CompanySettings | null>(() => getCompany(db), null)
const { data: jobCount } = useLive(() => db.jobs.count(), 0)
const showStart = computed(() => loaded.value && (jobCount.value === 0 || (company.value && !companyReadyForInvoice(company.value))))
const todo = computed(() => open.value.filter((r) => reminderGroup(r) !== 'later'))

onMounted(async () => {
  backupDue.value = await backupIsDue(db)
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

    <section v-if="showStart" class="card stack start">
      <h2>Kom i gang</h2>
      <RouterLink to="/innstillinger" class="step" :class="{ done: company && companyReadyForInvoice(company) }">
        <span class="num">1</span>Fyll inn firmanavn og kontonummer
      </RouterLink>
      <RouterLink to="/ny" class="step" :class="{ done: jobCount > 0 }"><span class="num">2</span>Registrer første jobb med +</RouterLink>
      <RouterLink to="/info" class="step"><span class="num">3</span>Ta backup jevnlig under (i)</RouterLink>
    </section>

    <RouterLink v-if="backupDue" to="/info" class="card hint backup">
      <strong>Tid for backup</strong>
      <span class="muted">Ta backup så dataene ikke går tapt om telefonen blir borte. Trykk her.</span>
    </RouterLink>

    <section class="stack">
      <div class="section-title">
        <h2>Å gjøre i dag</h2>
        <RouterLink to="/paaminnelser" class="all">Alle</RouterLink>
      </div>
      <p v-if="loaded && todo.length === 0" class="card none">Ingenting som haster i dag.</p>
      <ReminderItem v-for="r in todo.slice(0, MAX_TODAY)" :key="r.id" :reminder="r" />
      <RouterLink v-if="todo.length > MAX_TODAY" to="/paaminnelser" class="btn btn-block">
        Se {{ todo.length - MAX_TODAY }} til
      </RouterLink>
    </section>

    <section v-if="upcoming.length" class="stack">
      <h2>Neste befaringer</h2>
      <RouterLink v-for="i in upcoming" :key="i.id" :to="{ name: 'job', params: { id: i.jobId } }" class="card list-item">
        <span class="title">{{ formatDateTime(i.scheduledAt!) }}</span>
        <span>{{ i.jobTitle }}<template v-if="i.customerName"> · {{ i.customerName }}</template></span>
      </RouterLink>
    </section>

    <h2>Jobber</h2>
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
  </main>
</template>

<style scoped>
h2 { margin: 4px 0 0; }
.hint { border-color: var(--accent); }
.hint p { margin: 4px 0 0; }
.backup { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--text); }

.start { border-color: var(--primary); }
.step { display: flex; align-items: center; gap: 12px; min-height: 44px; color: var(--text); text-decoration: none; font-weight: 600; }
.step.done { color: var(--text-2); text-decoration: line-through; }
.num { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--primary); color: var(--primary-text); font-size: 0.85rem; }
.step.done .num { background: var(--ok); }
.all { color: var(--primary); font-weight: 600; }
.none { margin: 0; color: var(--text-2); }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.stat { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--text); min-height: 88px; }
.count { font-size: 2rem; font-weight: 700; line-height: 1; }
.label { color: var(--text-2); font-weight: 600; }
</style>
