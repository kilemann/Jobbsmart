<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import JobCard from '../components/JobCard.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { DASHBOARD_GROUPS } from '../data/repositories/dashboard'
import { listJobs, type JobWithCustomer } from '../data/repositories/jobs'
import type { JobStatus } from '../data/types'

const route = useRoute()
const router = useRouter()
const search = ref('')

const filters = [
  { key: '', label: 'Alle', statuses: [] as JobStatus[] },
  ...DASHBOARD_GROUPS.map((g) => ({ key: g.key, label: g.label, statuses: g.statuses })),
  { key: 'cancelled', label: 'Avlyst/tapt', statuses: ['cancelled'] as JobStatus[] },
]
const active = computed(() => filters.find((f) => f.key === (route.query.filter ?? '')) ?? filters[0]!)

function select(key: string) {
  router.replace({ query: key ? { filter: key } : {} })
}

const { data: jobs, loaded } = useLive<JobWithCustomer[]>(
  () => listJobs(db, { statuses: active.value.statuses, search: search.value }),
  [],
  [active, search],
)
</script>

<template>
  <main class="page stack">
    <div class="search stack">
      <input v-model="search" class="input" type="search" placeholder="Søk i jobb, kunde eller adresse" />
      <div class="chips" role="tablist">
        <button
          v-for="f in filters"
          :key="f.key"
          class="chip"
          :class="{ on: f.key === active.key }"
          role="tab"
          :aria-selected="f.key === active.key"
          @click="select(f.key)"
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <div class="list">
      <JobCard v-for="j in jobs" :key="j.id" :job="j" />
    </div>
    <div v-if="loaded && jobs.length === 0" class="empty">
      <p>Ingen jobber{{ search ? ' som passer søket' : '' }}.</p>
      <RouterLink to="/ny" class="btn btn-primary">Ny jobb</RouterLink>
    </div>
  </main>
</template>
