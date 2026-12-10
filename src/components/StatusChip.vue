<script setup lang="ts">
import { JOB_STATUS_LABEL, type JobStatus } from '../data/types'
defineProps<{ status: JobStatus }>()
</script>

<template>
  <span class="status" :class="status">{{ JOB_STATUS_LABEL[status] }}</span>
</template>

<style scoped>
.status {
  flex: none;
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
  background: var(--surface-2);
  color: var(--text-2);
}
.new_request { background: #fde9cc; color: #8a4b00; }
.inspection_scheduled, .inspection_done { background: #dbe9fb; color: #1c4978; }
.quote_sent, .quote_accepted { background: #ece4fb; color: #5b3a99; }
.in_progress { background: #d8f0f0; color: #0f6363; }
.completed { background: #fbe4dc; color: #9a3412; }
.invoiced { background: #e2e8f0; color: #334155; }
.paid { background: #dcf2e3; color: #1f6b3c; }
.cancelled { background: var(--surface-2); color: var(--text-2); text-decoration: line-through; }
@media (prefers-color-scheme: dark) {
  .status { filter: brightness(0.85) saturate(1.1); }
}
</style>
