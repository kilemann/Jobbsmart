<script setup lang="ts">
import type { JobWithCustomer } from '../data/repositories/jobs'
import { formatAddress } from '../lib/links'
import StatusChip from './StatusChip.vue'
defineProps<{ job: JobWithCustomer }>()
</script>

<template>
  <RouterLink :to="{ name: 'job', params: { id: job.id } }" class="card list-item">
    <div class="top">
      <span class="title">{{ job.title }}</span>
      <StatusChip :status="job.status" />
    </div>
    <span>{{ job.customer?.name ?? 'Ukjent kunde' }}</span>
    <span v-if="formatAddress(job)" class="muted">{{ formatAddress(job) }}</span>
  </RouterLink>
</template>
