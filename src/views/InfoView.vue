<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BackupPanel from '../components/BackupPanel.vue'
import ThemePicker from '../components/ThemePicker.vue'
import { db, TABLE_LABELS } from '../data/db'
import { addTestData, clearAllData } from '../data/repositories/testdata'
import { clearErrors, readErrors, type LoggedError } from '../lib/errorLog'
import { formatBytes } from '../lib/format'
import { getStorageInfo, isStandalone, requestPersistentStorage, type StorageInfo } from '../lib/storage'
import { APP_NAME, APP_VERSION, BUILD_TIME } from '../version'

const storage = ref<StorageInfo>({})
const counts = ref<{ name: string; label: string; count: number }[]>([])
const errors = ref<LoggedError[]>([])
const swState = ref('ukjent')
const message = ref('')
const standalone = isStandalone()

async function refresh() {
  storage.value = await getStorageInfo()
  counts.value = await Promise.all(
    db.tables.map(async (t) => ({ name: t.name, label: TABLE_LABELS[t.name] ?? t.name, count: await t.count() })),
  )
  errors.value = readErrors()
  if (!('serviceWorker' in navigator)) swState.value = 'ikke støttet'
  else {
    const reg = await navigator.serviceWorker.getRegistration()
    swState.value = reg?.active ? 'aktiv' : 'ikke registrert'
  }
}

async function persist() {
  const ok = await requestPersistentStorage()
  message.value = ok ? 'Varig lagring er slått på.' : 'Nettleseren avslo varig lagring.'
  await refresh()
}

async function checkUpdate() {
  const reg = await navigator.serviceWorker?.getRegistration()
  await reg?.update()
  message.value = 'Sjekket etter ny versjon. Finnes det en, vises «Ny versjon tilgjengelig».'
}

async function seed() {
  const n = await addTestData(db)
  message.value = `La inn ${n} testjobber.`
  await refresh()
}

async function wipe() {
  if (!confirm('Slette ALLE data i appen? Dette kan ikke angres.')) return
  if (prompt('Skriv SLETT for å bekrefte:')?.trim().toUpperCase() !== 'SLETT') {
    message.value = 'Ingenting ble slettet.'
    return
  }
  await clearAllData(db)
  message.value = 'Alle data er slettet.'
  await refresh()
}

function wipeErrors() {
  clearErrors()
  errors.value = []
}

onMounted(refresh)
</script>

<template>
  <main class="page stack">
    <section class="card">
      <h1>{{ APP_NAME }}</h1>
      <p class="muted">Versjon {{ APP_VERSION }} · bygget {{ new Date(BUILD_TIME).toLocaleString('nb-NO') }}</p>
      <p>
        Oversikt over oppdrag fra forespørsel til betaling. Alle data lagres bare på denne telefonen – ta backup
        jevnlig.
      </p>
    </section>

    <RouterLink to="/innstillinger" class="btn btn-block">Firmaopplysninger og faktura</RouterLink>

    <BackupPanel @changed="refresh" />
    <ThemePicker />

    <section class="card">
      <h2>Diagnose</h2>
      <dl class="facts">
        <dt>Installert på hjemskjerm</dt>
        <dd>{{ standalone ? 'Ja' : 'Nei' }}</dd>
        <dt>Varig lagring</dt>
        <dd>{{ storage.persisted === undefined ? 'ukjent' : storage.persisted ? 'Ja' : 'Nei' }}</dd>
        <dt>Lagring brukt</dt>
        <dd>
          {{ storage.usage !== undefined ? formatBytes(storage.usage) : 'ukjent' }}
          <span v-if="storage.quota" class="muted">av {{ formatBytes(storage.quota) }}</span>
        </dd>
        <dt>Service worker</dt>
        <dd>{{ swState }}</dd>
        <template v-for="c in counts" :key="c.name">
          <dt>{{ c.label }}</dt>
          <dd>{{ c.count }}</dd>
        </template>
      </dl>
      <div class="stack actions">
        <button v-if="!storage.persisted" class="btn btn-block" @click="persist">Be om varig lagring</button>
        <button class="btn btn-block" @click="checkUpdate">Se etter ny versjon</button>
        <button class="btn btn-block" @click="seed">Legg inn eksempeljobber</button>
        <button class="btn btn-block btn-danger" @click="wipe">Slett alle data</button>
      </div>
      <p v-if="message" class="msg" role="status">{{ message }}</p>
    </section>

    <section class="card">
      <h2>Feillogg</h2>
      <p v-if="errors.length === 0" class="muted">Ingen feil registrert.</p>
      <ul v-else class="errors">
        <li v-for="(e, i) in errors" :key="i">
          <span class="muted">{{ new Date(e.at).toLocaleString('nb-NO') }} · {{ e.source }}</span>
          <code>{{ e.message }}</code>
        </li>
      </ul>
      <button v-if="errors.length" class="btn btn-block" @click="wipeErrors">Tøm feilloggen</button>
    </section>
  </main>
</template>

<style scoped>
.facts { display: grid; grid-template-columns: 1fr auto; gap: 6px 12px; margin: 0; }
.facts dt { color: var(--text-2); }
.facts dd { margin: 0; text-align: right; font-weight: 600; }
.actions { margin-top: 16px; }
.msg { margin: 12px 0 0; font-weight: 600; color: var(--ok); }
.errors { list-style: none; padding: 0; margin: 0 0 12px; display: flex; flex-direction: column; gap: 8px; }
.errors li { display: flex; flex-direction: column; font-size: 0.85rem; }
.errors code { white-space: pre-wrap; word-break: break-word; }
</style>
