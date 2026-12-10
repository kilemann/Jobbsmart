<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AddressFields from '../components/AddressFields.vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { getCompany, saveCompany } from '../data/repositories/settings'
import { formatAccountNumber } from '../lib/norway'

const router = useRouter()
const form = ref({
  companyName: '',
  orgNr: '',
  vatRegistered: true,
  accountNumber: '',
  street: '',
  postalCode: '',
  city: '',
  phone: '',
  email: '',
  nextInvoiceNumber: '1',
  paymentTermsDays: '14',
  quoteReminderDays: '2',
  followUpDays: '5',
})
const error = ref('')
const saved = ref(false)

onMounted(async () => {
  const c = await getCompany(db)
  form.value = {
    companyName: c.companyName,
    orgNr: c.orgNr ?? '',
    vatRegistered: c.vatRegistered,
    accountNumber: c.accountNumber ? formatAccountNumber(c.accountNumber) : '',
    street: c.street ?? '',
    postalCode: c.postalCode ?? '',
    city: c.city ?? '',
    phone: c.phone ?? '',
    email: c.email ?? '',
    nextInvoiceNumber: String(c.nextInvoiceNumber),
    paymentTermsDays: String(c.paymentTermsDays),
    quoteReminderDays: String(c.quoteReminderDays ?? 2),
    followUpDays: String(c.followUpDays ?? 5),
  }
})

async function save() {
  error.value = ''
  saved.value = false
  try {
    await saveCompany(db, {
      ...form.value,
      nextInvoiceNumber: Number(form.value.nextInvoiceNumber),
      paymentTermsDays: Number(form.value.paymentTermsDays),
      quoteReminderDays: Number(form.value.quoteReminderDays),
      followUpDays: Number(form.value.followUpDays),
    })
    saved.value = true
    setTimeout(() => router.back(), 600)
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <main class="page">
    <form class="stack" @submit.prevent="save">
      <section class="card stack">
        <h2>Firma</h2>
        <label class="field">
          <span>Firmanavn *</span>
          <input v-model="form.companyName" class="input" autocomplete="organization" />
        </label>
        <label class="field">
          <span>Org.nr</span>
          <input v-model="form.orgNr" class="input" inputmode="numeric" placeholder="9 siffer" />
        </label>
        <label class="check">
          <input v-model="form.vatRegistered" type="checkbox" />
          <span>MVA-registrert (25 % MVA på tilbud og faktura)</span>
        </label>
        <AddressFields v-model:street="form.street" v-model:postal-code="form.postalCode" v-model:city="form.city" />
        <div class="row2">
          <label class="field">
            <span>Telefon</span>
            <input v-model="form.phone" class="input" type="tel" inputmode="tel" />
          </label>
          <label class="field">
            <span>E-post</span>
            <input v-model="form.email" class="input" type="email" inputmode="email" />
          </label>
        </div>
      </section>

      <section class="card stack">
        <h2>Faktura</h2>
        <label class="field">
          <span>Kontonummer *</span>
          <input v-model="form.accountNumber" class="input" inputmode="numeric" placeholder="11 siffer" />
        </label>
        <div class="row2">
          <label class="field">
            <span>Neste fakturanr.</span>
            <input v-model="form.nextInvoiceNumber" class="input" inputmode="numeric" />
          </label>
          <label class="field">
            <span>Betalingsfrist (dager)</span>
            <input v-model="form.paymentTermsDays" class="input" inputmode="numeric" />
          </label>
        </div>
        <p class="muted">Fakturanummer må være løpende og kan ikke brukes om igjen. Starter du med appen midt i året, setter du neste ledige nummer her.</p>
      </section>

      <section class="card stack">
        <h2>Påminnelser</h2>
        <div class="row2">
          <label class="field">
            <span>«Send tilbud» etter befaring (dager)</span>
            <input v-model="form.quoteReminderDays" class="input" inputmode="numeric" />
          </label>
          <label class="field">
            <span>«Ring kunde» etter sendt tilbud (dager)</span>
            <input v-model="form.followUpDays" class="input" inputmode="numeric" />
          </label>
        </div>
        <p class="muted">«Send faktura» kommer samme dag som jobben settes til Ferdig, og «Purre betaling» når en sendt faktura har passert forfall.</p>
      </section>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="saved" class="ok" role="status">Lagret.</p>
      <button type="submit" class="btn btn-primary btn-block">Lagre</button>
    </form>
  </main>
</template>

<style scoped>
.check { display: flex; gap: 12px; align-items: center; min-height: 48px; font-weight: 600; }
.check input { width: 24px; height: 24px; accent-color: var(--primary); }
.muted { margin: 0; font-size: 0.9rem; }
.ok { color: var(--ok); font-weight: 600; margin: 0; }
</style>
