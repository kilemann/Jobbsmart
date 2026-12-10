<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { AppError, errorText } from '../data/errors'
import {
  addQuote,
  listQuotes,
  QUOTE_STATE_LABEL,
  quoteState,
  removeQuote,
  setQuoteState,
  updateQuote,
  type QuoteState,
} from '../data/repositories/quotes'
import { defaultVatRate, getCompany } from '../data/repositories/settings'
import type { CompanySettings, Job, Quote } from '../data/types'
import { formatDate, parseNokToOre } from '../lib/format'
import { addDays, todayIso } from '../lib/norway'
import AmountSummary from './AmountSummary.vue'

const props = defineProps<{ job: Job }>()
const { data: quotes } = useLive<Quote[]>(() => listQuotes(db, props.job.id), [])
const editing = ref<'new' | 'edit' | null>(null)
const { data: company } = useLive<CompanySettings | null>(() => getCompany(db), null)
const current = computed(() => quotes.value.at(-1))
const formVatRate = computed(() =>
  editing.value === 'edit' && current.value ? current.value.vatRate : company.value ? defaultVatRate(company.value) : 25,
)
const state = computed(() => (current.value ? quoteState(current.value) : null))

const amount = ref('')
const hours = ref('')
const validUntil = ref('')
const notes = ref('')
const error = ref('')
const amountOre = computed(() => parseNokToOre(amount.value) ?? 0)

function oreToInput(ore?: number) {
  return ore !== undefined ? String(ore / 100).replace('.', ',') : ''
}

function start(mode: 'new' | 'edit') {
  const src = mode === 'edit' ? current.value : undefined
  editing.value = mode
  amount.value = oreToInput(src?.amountExclVatOre ?? props.job.estimatedPriceOre)
  const h = src?.estimatedHours ?? props.job.estimatedHours
  hours.value = h !== undefined ? String(h).replace('.', ',') : ''
  validUntil.value = src?.validUntil ?? addDays(todayIso(), 30)
  notes.value = src?.notes ?? ''
  error.value = ''
}

async function save() {
  error.value = ''
  try {
    const ore = parseNokToOre(amount.value)
    if (ore === null) throw new AppError('invalid_input', 'Skriv beløpet som et tall, f.eks. 25000 eller 25 000,50.')
    const h = hours.value.trim() ? Number(hours.value.replace(',', '.')) : undefined
    const input = { amountExclVatOre: ore, estimatedHours: h, validUntil: validUntil.value, notes: notes.value }
    if (editing.value === 'new') await addQuote(db, props.job.id, input)
    else if (current.value) await updateQuote(db, current.value.id, input)
    editing.value = null
  } catch (e) {
    error.value = errorText(e)
  }
}

async function setState(s: QuoteState) {
  if (!current.value) return
  error.value = ''
  try {
    await setQuoteState(db, current.value.id, s)
  } catch (e) {
    error.value = errorText(e)
  }
}

async function remove() {
  if (current.value && confirm('Slette tilbudet?')) await removeQuote(db, current.value.id)
}
</script>

<template>
  <section class="card stack">
    <div class="section-title">
      <h2>Tilbud</h2>
      <span v-if="state && !editing" class="tag" :class="state">{{ QUOTE_STATE_LABEL[state] }}</span>
    </div>

    <form v-if="editing" class="stack" @submit.prevent="save">
      <div class="row2">
        <label class="field">
          <span>Beløp eks. MVA (kr)</span>
          <input v-model="amount" class="input" inputmode="decimal" placeholder="0" />
        </label>
        <label class="field">
          <span>Estimert timer</span>
          <input v-model="hours" class="input" inputmode="decimal" placeholder="0" />
        </label>
      </div>
      <AmountSummary v-if="amountOre > 0" :excl-vat-ore="amountOre" :vat-rate="formVatRate" />
      <label class="field">
        <span>Gyldig til</span>
        <input v-model="validUntil" class="input" type="date" />
      </label>
      <label class="field">
        <span>Notater / forbehold</span>
        <textarea v-model="notes" class="input" />
      </label>
      <div class="row2">
        <button type="button" class="btn" @click="editing = null">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lagre</button>
      </div>
    </form>

    <template v-else-if="current">
      <AmountSummary :excl-vat-ore="current.amountExclVatOre" :vat-rate="current.vatRate" />
      <dl class="kv">
        <template v-if="current.estimatedHours !== undefined">
          <dt>Estimert timer</dt>
          <dd>{{ current.estimatedHours.toLocaleString('nb-NO') }}</dd>
        </template>
        <template v-if="current.validUntil">
          <dt>Gyldig til</dt>
          <dd>{{ formatDate(current.validUntil) }}</dd>
        </template>
        <template v-if="current.sentAt">
          <dt>Sendt</dt>
          <dd>{{ formatDate(current.sentAt) }}</dd>
        </template>
      </dl>
      <p v-if="current.notes" class="pre muted">{{ current.notes }}</p>

      <button v-if="state === 'draft'" class="btn btn-primary btn-block" @click="setState('sent')">Marker som sendt</button>
      <div v-if="state === 'sent'" class="row2">
        <button class="btn" @click="setState('rejected')">Avslått</button>
        <button class="btn btn-primary" @click="setState('accepted')">Godkjent</button>
      </div>
      <div class="row2 small">
        <button v-if="state !== 'accepted'" class="btn" @click="start('edit')">Endre</button>
        <button v-if="state !== 'draft'" class="btn" @click="setState(state === 'sent' ? 'draft' : 'sent')">Angre</button>
        <button v-if="state === 'rejected' || state === 'accepted'" class="btn" @click="start('new')">Nytt tilbud</button>
        <button v-if="state === 'draft'" class="btn btn-danger" @click="remove">Slett</button>
      </div>
      <p v-if="quotes.length > 1" class="muted">{{ quotes.length - 1 }} tidligere tilbud på denne jobben.</p>
    </template>

    <template v-else>
      <p class="muted">Ingen tilbud ennå.</p>
      <button class="btn btn-primary btn-block" @click="start('new')">Lag tilbud</button>
    </template>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.tag { padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; background: var(--surface-2); }
.tag.sent { background: #ece4fb; color: #5b3a99; }
.tag.accepted { background: #dcf2e3; color: #1f6b3c; }
.tag.rejected { background: #fbe4dc; color: #9a3412; }
.small .btn { min-height: 44px; }
</style>
