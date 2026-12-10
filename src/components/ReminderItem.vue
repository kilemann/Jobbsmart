<script setup lang="ts">
import { computed } from 'vue'
import { db } from '../data/db'
import { completeReminder, reminderGroup, removeReminder, snoozeReminder, type ReminderWithJob } from '../data/repositories/reminders'
import { REMINDER_TYPE_LABEL } from '../data/types'
import { formatDue } from '../lib/format'
import { telLink } from '../lib/links'
import Icon from './Icon.vue'

const props = defineProps<{ reminder: ReminderWithJob; hideJob?: boolean }>()
const r = computed(() => props.reminder)
const overdue = computed(() => !r.value.doneAt && reminderGroup(r.value) === 'overdue')
const phone = computed(() => (r.value.type === 'call_customer' || r.value.type === 'payment_reminder' ? r.value.customer?.phone : undefined))

async function remove() {
  if (confirm('Slette påminnelsen?')) await removeReminder(db, r.value.id)
}
</script>

<template>
  <div class="card item" :class="{ overdue, done: reminder.doneAt }">
    <div class="body">
      <div class="top">
        <strong>{{ REMINDER_TYPE_LABEL[reminder.type] }}</strong>
        <span class="due">{{ formatDue(reminder.dueAt) }}</span>
      </div>
      <RouterLink v-if="reminder.job && !hideJob" :to="{ name: 'job', params: { id: reminder.job.id } }" class="job">
        {{ reminder.job.title }}<template v-if="reminder.customer"> · {{ reminder.customer.name }}</template>
      </RouterLink>
      <span v-else-if="reminder.customer && !hideJob">{{ reminder.customer.name }}</span>
      <span v-if="reminder.note" class="muted">{{ reminder.note }}</span>
    </div>
    <div v-if="!reminder.doneAt" class="actions">
      <a v-if="phone" :href="telLink(phone)" class="btn"><Icon name="phone" class="ico" />Ring</a>
      <button class="btn" @click="snoozeReminder(db, reminder.id, 1)">+1 dag</button>
      <button class="btn btn-primary" @click="completeReminder(db, reminder.id)"><Icon name="check" class="ico" />Utført</button>
    </div>
    <div v-else class="actions">
      <button class="btn" @click="completeReminder(db, reminder.id, false)">Angre</button>
      <button class="btn btn-danger" @click="remove">Slett</button>
    </div>
  </div>
</template>

<style scoped>
.item { display: flex; flex-direction: column; gap: 10px; }
.item.overdue { border-color: var(--danger); }
.item.overdue .due { color: var(--danger); font-weight: 700; }
.item.done { opacity: 0.6; }
.item.done strong { text-decoration: line-through; }
.body { display: flex; flex-direction: column; gap: 2px; }
.top { display: flex; justify-content: space-between; gap: 8px; }
.due { color: var(--text-2); font-size: 0.9rem; white-space: nowrap; }
.job { color: var(--primary); font-weight: 600; }
.actions { display: flex; gap: 8px; justify-content: flex-end; }
.actions .btn { min-height: 44px; padding: 0 14px; }
.ico { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
</style>
