<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '../components/Icon.vue'
import ReminderForm from '../components/ReminderForm.vue'
import ReminderItem from '../components/ReminderItem.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { listReminders, reminderGroup, type ReminderGroup, type ReminderWithJob } from '../data/repositories/reminders'

const showDone = ref(false)
const adding = ref(false)
const { data: reminders, loaded } = useLive<ReminderWithJob[]>(() => listReminders(db, { open: !showDone.value }), [], [showDone])

const GROUPS: { key: ReminderGroup | 'done'; label: string }[] = [
  { key: 'overdue', label: 'Forfalt' },
  { key: 'today', label: 'I dag' },
  { key: 'later', label: 'Senere' },
  { key: 'done', label: 'Utført' },
]
const grouped = computed(() =>
  GROUPS.map((g) => ({
    ...g,
    items: reminders.value.filter((r) => (r.doneAt ? 'done' : reminderGroup(r)) === g.key),
  })).filter((g) => g.items.length),
)
</script>

<template>
  <main class="page stack">
    <section v-if="adding" class="card">
      <h2>Ny påminnelse</h2>
      <ReminderForm @done="adding = false" />
    </section>

    <template v-for="g in grouped" :key="g.key">
      <h2 :class="g.key">{{ g.label }} ({{ g.items.length }})</h2>
      <ReminderItem v-for="r in g.items" :key="r.id" :reminder="r" />
    </template>

    <p v-if="loaded && grouped.length === 0" class="empty">Ingen påminnelser. Bra jobba!</p>
    <button class="btn" @click="showDone = !showDone">{{ showDone ? 'Skjul utførte' : 'Vis utførte' }}</button>
    <button v-if="!adding" class="btn btn-primary fab" @click="adding = true"><Icon name="plus" class="ico" />Påminnelse</button>
  </main>
</template>

<style scoped>
h2 { margin: 8px 0 0; }
h2.overdue { color: var(--danger); }
.ico { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
</style>
