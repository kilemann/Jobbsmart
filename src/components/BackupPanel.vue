<script setup lang="ts">
import { ref } from 'vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import {
  backupFileName,
  createBackup,
  getLastBackupAt,
  parseBackup,
  restoreBackup,
  setLastBackupAt,
} from '../data/repositories/backup'
import { formatBytes } from '../lib/format'
import { shareOrDownload } from '../lib/share'
import { APP_VERSION } from '../version'

const emit = defineEmits<{ changed: [] }>()
const lastBackup = ref(getLastBackupAt())
const message = ref('')
const error = ref('')
const busy = ref(false)
const fileInput = ref<HTMLInputElement>()

async function makeBackup() {
  error.value = message.value = ''
  busy.value = true
  try {
    const backup = await createBackup(db, APP_VERSION)
    const file = new File([JSON.stringify(backup)], backupFileName(), { type: 'application/json' })
    const result = await shareOrDownload(file)
    if (result === 'cancelled') return
    setLastBackupAt()
    lastBackup.value = getLastBackupAt()
    message.value =
      result === 'shared'
        ? `Backup delt (${formatBytes(file.size)}).`
        : `Backup lagret i Nedlastinger (${formatBytes(file.size)}).`
  } catch (e) {
    error.value = errorText(e)
  } finally {
    busy.value = false
  }
}

async function restore(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  error.value = message.value = ''
  try {
    const backup = parseBackup(await file.text())
    const when = new Date(backup.createdAt).toLocaleString('nb-NO')
    if (!confirm(`Gjenopprette backup fra ${when}?\n\nALLE data i appen nå blir erstattet.`)) return
    const n = await restoreBackup(db, backup)
    message.value = `Gjenopprettet ${n} rader fra backup.`
    emit('changed')
  } catch (err) {
    error.value = errorText(err)
  }
}
</script>

<template>
  <section id="backup" class="card stack">
    <h2>Backup</h2>
    <p class="muted">
      Dataene finnes bare på denne telefonen. Lag backup jevnlig og del filen til for eksempel Google Disk.
    </p>
    <p>
      Siste backup:
      <strong>{{ lastBackup ? new Date(lastBackup).toLocaleString('nb-NO') : 'aldri' }}</strong>
    </p>
    <button class="btn btn-primary btn-block" :disabled="busy" @click="makeBackup">Lag backup og del</button>
    <button class="btn btn-block" @click="fileInput?.click()">Gjenopprett fra fil</button>
    <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="restore" />
    <p v-if="message" class="ok" role="status">{{ message }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
p { margin: 0; }
.ok { color: var(--ok); font-weight: 600; }
</style>
