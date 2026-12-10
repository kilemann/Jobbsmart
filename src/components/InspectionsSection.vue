<script setup lang="ts">
import { ref } from 'vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import {
  addInspection,
  listInspections,
  markInspectionDone,
  removeInspection,
  updateInspection,
} from '../data/repositories/inspections'
import type { Inspection } from '../data/types'
import { formatDateTime, toLocalInput } from '../lib/format'
import Icon from './Icon.vue'

const props = defineProps<{ jobId: string }>()
const { data: inspections } = useLive<Inspection[]>(() => listInspections(db, props.jobId), [])

const editing = ref<string | null>(null) // id, 'new' eller null
const when = ref('')
const notes = ref('')
const error = ref('')

function startNew() {
  editing.value = 'new'
  when.value = ''
  notes.value = ''
}

function startEdit(i: Inspection) {
  editing.value = i.id
  when.value = toLocalInput(i.scheduledAt)
  notes.value = i.notes ?? ''
}

async function save() {
  error.value = ''
  try {
    const input = { scheduledAt: when.value || undefined, notes: notes.value }
    if (editing.value === 'new') await addInspection(db, props.jobId, input)
    else if (editing.value) await updateInspection(db, editing.value, input)
    editing.value = null
  } catch (e) {
    error.value = errorText(e)
  }
}

async function toggleDone(i: Inspection) {
  error.value = ''
  try {
    await markInspectionDone(db, i.id, !i.doneAt)
  } catch (e) {
    error.value = errorText(e)
  }
}

async function remove(i: Inspection) {
  if (!confirm('Slette befaringen? Bildene blir liggende på jobben.')) return
  await removeInspection(db, i.id)
  editing.value = null
}
</script>

<template>
  <section class="card stack">
    <div class="section-title">
      <h2>Befaring</h2>
      <button v-if="!editing" class="btn" @click="startNew"><Icon name="plus" class="ico" />Ny</button>
    </div>

    <form v-if="editing" class="stack" @submit.prevent="save">
      <label class="field">
        <span>Dato og tid</span>
        <input v-model="when" class="input" type="datetime-local" />
      </label>
      <label class="field">
        <span>Notater</span>
        <textarea v-model="notes" class="input" placeholder="Mål, materialbehov, tilstand … Bruk mikrofonen på tastaturet." />
      </label>
      <div class="row2">
        <button type="button" class="btn" @click="editing = null">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lagre</button>
      </div>
      <button v-if="editing !== 'new'" type="button" class="btn btn-danger" @click="remove(inspections.find((i) => i.id === editing)!)">
        Slett befaring
      </button>
    </form>

    <p v-if="!editing && inspections.length === 0" class="muted">Ingen befaring registrert.</p>

    <div v-for="i in editing ? [] : inspections" :key="i.id" class="insp" :class="{ done: i.doneAt }">
      <button class="insp-body" @click="startEdit(i)">
        <strong>{{ i.scheduledAt ? formatDateTime(i.scheduledAt) : 'Uten dato' }}</strong>
        <span v-if="i.doneAt" class="muted">Utført {{ formatDateTime(i.doneAt) }}</span>
        <span v-if="i.notes" class="pre notes">{{ i.notes }}</span>
      </button>
      <button class="btn done-btn" :class="{ 'btn-primary': !i.doneAt }" @click="toggleDone(i)">
        <Icon name="check" class="ico" />{{ i.doneAt ? 'Angre' : 'Utført' }}
      </button>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.ico { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.insp { display: flex; gap: 8px; align-items: flex-start; border-top: 1px solid var(--border); padding-top: 12px; }
.insp-body { flex: 1; display: flex; flex-direction: column; gap: 2px; text-align: left; background: none; border: 0; padding: 0; cursor: pointer; }
.notes { margin-top: 4px; }
.done-btn { flex: none; min-height: 44px; padding: 0 12px; }
.done strong { color: var(--text-2); }
</style>
