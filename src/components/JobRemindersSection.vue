<script setup lang="ts">
import { ref } from 'vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { listReminders, type ReminderWithJob } from '../data/repositories/reminders'
import Icon from './Icon.vue'
import ReminderForm from './ReminderForm.vue'
import ReminderItem from './ReminderItem.vue'

const props = defineProps<{ jobId: string }>()
const { data: reminders } = useLive<ReminderWithJob[]>(() => listReminders(db, { jobId: props.jobId, open: true }), [])
const adding = ref(false)
</script>

<template>
  <section class="card stack">
    <div class="section-title">
      <h2>Påminnelser</h2>
      <button v-if="!adding" class="btn" @click="adding = true"><Icon name="plus" class="ico" />Ny</button>
    </div>
    <ReminderForm v-if="adding" :job-id="jobId" @done="adding = false" />
    <p v-if="!adding && reminders.length === 0" class="muted">Ingen åpne påminnelser.</p>
    <ReminderItem v-for="r in reminders" :key="r.id" :reminder="r" hide-job class="flat" />
  </section>
</template>

<style scoped>
.ico { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
.flat { border-width: 1px 0 0; border-radius: 0; padding: 12px 0 0; }
p { margin: 0; }
</style>
