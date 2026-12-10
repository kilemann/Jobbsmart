<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { AppError, errorText } from '../data/errors'
import {
  cancelInvoice,
  createInvoice,
  INVOICE_STATE_LABEL,
  invoiceState,
  listInvoices,
  markInvoicePaid,
  markInvoiceSent,
  suggestedInvoiceAmount,
} from '../data/repositories/invoices'
import { companyReadyForInvoice, defaultVatRate, getCompany } from '../data/repositories/settings'
import type { CompanySettings, Invoice, Job } from '../data/types'
import { formatDate, formatNok, parseNokToOre } from '../lib/format'
import { addDays, formatAccountNumber, todayIso, vatAmounts } from '../lib/norway'
import AmountSummary from './AmountSummary.vue'

const props = defineProps<{ job: Job }>()
const { data: invoices } = useLive<Invoice[]>(() => listInvoices(db, props.job.id), [])
const { data: company } = useLive<CompanySettings | null>(() => getCompany(db), null)
const current = computed(() => invoices.value.filter((i) => !i.cancelledAt).at(-1))
const cancelledCount = computed(() => invoices.value.filter((i) => i.cancelledAt).length)
const state = computed(() => (current.value ? invoiceState(current.value) : null))
const ready = computed(() => (company.value ? companyReadyForInvoice(company.value) : false))

const creating = ref(false)
const amount = ref('')
const issueDate = ref(todayIso())
const error = ref('')
const info = ref('')
const amountOre = computed(() => parseNokToOre(amount.value) ?? 0)
const vatRate = computed(() => (company.value ? defaultVatRate(company.value) : 25))
const dueDate = computed(() => addDays(issueDate.value || todayIso(), company.value?.paymentTermsDays ?? 14))

async function start() {
  const ore = await suggestedInvoiceAmount(db, props.job.id)
  amount.value = ore !== undefined ? String(ore / 100).replace('.', ',') : ''
  issueDate.value = todayIso()
  error.value = ''
  creating.value = true
}

async function save() {
  error.value = ''
  try {
    const ore = parseNokToOre(amount.value)
    if (ore === null) throw new AppError('invalid_input', 'Skriv beløpet som et tall, f.eks. 25000 eller 25 000,50.')
    await createInvoice(db, props.job.id, { amountExclVatOre: ore, issueDate: issueDate.value })
    creating.value = false
  } catch (e) {
    error.value = errorText(e)
  }
}

async function run(fn: () => Promise<void>) {
  error.value = info.value = ''
  try {
    await fn()
  } catch (e) {
    error.value = errorText(e)
  }
}

const sent = () => run(() => markInvoiceSent(db, current.value!.id))
const paid = (v: boolean) => run(() => markInvoicePaid(db, current.value!.id, v))
const cancel = () => {
  if (confirm(`Kansellere faktura nr. ${current.value!.invoiceNumber}? Nummeret blir ikke brukt om igjen.`)) {
    void run(() => cancelInvoice(db, current.value!.id))
  }
}

function paymentText(inv: Invoice): string {
  const c = company.value!
  const total = vatAmounts(inv.amountExclVatOre, inv.vatRate).totalOre
  return [
    `Faktura nr. ${inv.invoiceNumber} fra ${c.companyName}`,
    `Gjelder: ${props.job.title}`,
    `Beløp: ${formatNok(total)}`,
    `Kontonr: ${c.accountNumber ? formatAccountNumber(c.accountNumber) : '–'}`,
    `KID: ${inv.kid}`,
    `Forfall: ${formatDate(inv.dueDate)}`,
  ].join('\n')
}

async function sharePayment() {
  const text = paymentText(current.value!)
  await run(async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    await navigator.clipboard.writeText(text)
    info.value = 'Betalingsinfo er kopiert.'
  })
}
</script>

<template>
  <section class="card stack">
    <div class="section-title">
      <h2>Faktura<template v-if="current"> nr. {{ current.invoiceNumber }}</template></h2>
      <span v-if="state && !creating" class="tag" :class="state">{{ INVOICE_STATE_LABEL[state] }}</span>
    </div>

    <p v-if="!ready" class="warn">
      Fyll inn firmanavn og kontonummer under
      <RouterLink to="/innstillinger">Firmaopplysninger</RouterLink> før du lager faktura.
    </p>

    <form v-if="creating" class="stack" @submit.prevent="save">
      <div class="row2">
        <label class="field">
          <span>Beløp eks. MVA (kr)</span>
          <input v-model="amount" class="input" inputmode="decimal" placeholder="0" />
        </label>
        <label class="field">
          <span>Fakturadato</span>
          <input v-model="issueDate" class="input" type="date" />
        </label>
      </div>
      <AmountSummary v-if="amountOre > 0" :excl-vat-ore="amountOre" :vat-rate="vatRate" />
      <p class="muted">Forfall {{ formatDate(dueDate) }} ({{ company?.paymentTermsDays ?? 14 }} dager). Fakturanummer og KID tildeles når du lagrer.</p>
      <div class="row2">
        <button type="button" class="btn" @click="creating = false">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lag faktura</button>
      </div>
    </form>

    <template v-else-if="current">
      <AmountSummary :excl-vat-ore="current.amountExclVatOre" :vat-rate="current.vatRate" />
      <dl class="kv">
        <dt>Fakturadato</dt>
        <dd>{{ formatDate(current.issueDate) }}</dd>
        <dt>Forfall</dt>
        <dd :class="{ overdue: state === 'overdue' }">{{ formatDate(current.dueDate) }}</dd>
        <dt>KID</dt>
        <dd>{{ current.kid }}</dd>
        <template v-if="company?.accountNumber">
          <dt>Kontonr.</dt>
          <dd>{{ formatAccountNumber(company.accountNumber) }}</dd>
        </template>
        <template v-if="current.paidAt">
          <dt>Betalt</dt>
          <dd>{{ formatDate(current.paidAt) }}</dd>
        </template>
      </dl>

      <button v-if="state === 'draft'" class="btn btn-primary btn-block" @click="sent">Marker som sendt</button>
      <button v-if="state === 'sent' || state === 'overdue'" class="btn btn-primary btn-block" @click="paid(true)">Marker som betalt</button>
      <div class="row2 small">
        <button class="btn" @click="sharePayment">Del betalingsinfo</button>
        <button v-if="state === 'paid'" class="btn" @click="paid(false)">Angre betalt</button>
        <button v-else class="btn btn-danger" @click="cancel">Kanseller</button>
      </div>
    </template>

    <template v-else>
      <p class="muted">
        {{ job.status === 'completed' ? 'Jobben er ferdig og klar til fakturering.' : 'Ingen faktura ennå.' }}
      </p>
      <button class="btn btn-block" :class="{ 'btn-primary': job.status === 'completed' }" :disabled="!ready" @click="start">
        Lag faktura
      </button>
    </template>

    <p v-if="cancelledCount" class="muted">{{ cancelledCount }} kansellert faktura på denne jobben.</p>
    <p v-if="info" class="ok" role="status">{{ info }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
p { margin: 0; }
.tag { padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; background: var(--surface-2); }
.tag.sent { background: #e2e8f0; color: #334155; }
.tag.overdue { background: #fbe4dc; color: #b42318; }
.tag.paid { background: #dcf2e3; color: #1f6b3c; }
.overdue { color: var(--danger); }
.warn { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--accent); }
.ok { color: var(--ok); font-weight: 600; }
.small .btn { min-height: 44px; }
</style>
