<script setup lang="ts">
import { ref } from 'vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { addReminder, morningInDays } from '../data/repositories/reminders'
import { REMINDER_TYPE_LABEL, REMINDER_TYPES, type ReminderType } from '../data/types'
import { toLocalInput } from '../lib/format'

const props = defineProps<{ jobId?: string }>()
const emit = defineEmits<{ done: [] }>()
const type = ref<ReminderType>('call_customer')
const due = ref(toLocalInput(morningInDays(1)))
const note = ref('')
const error = ref('')

async function save() {
  error.value = ''
  try {
    await addReminder(db, { type: type.value, dueAt: due.value, note: note.value, jobId: props.jobId })
    emit('done')
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <form class="stack" @submit.prevent="save">
    <div class="row2">
      <label class="field">
        <span>Type</span>
        <select v-model="type" class="input">
          <option v-for="t in REMINDER_TYPES" :key="t" :value="t">{{ REMINDER_TYPE_LABEL[t] }}</option>
        </select>
      </label>
      <label class="field">
        <span>Når</span>
        <input v-model="due" class="input" type="datetime-local" />
      </label>
    </div>
    <label class="field">
      <span>Notat</span>
      <input v-model="note" class="input" placeholder="Valgfritt" />
    </label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="row2">
      <button type="button" class="btn" @click="emit('done')">Avbryt</button>
      <button type="submit" class="btn btn-primary">Lagre</button>
    </div>
  </form>
</template>
