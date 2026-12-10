<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import JobFields from '../components/JobFields.vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { listCustomers } from '../data/repositories/customers'
import { createJob } from '../data/repositories/jobs'
import type { Customer } from '../data/types'
import { emptyJobForm, formToJobInput } from '../lib/jobForm'

const route = useRoute()
const router = useRouter()

const customerQuery = ref('')
const newPhone = ref('')
const selected = ref<Customer | null>(null)
const suggestions = ref<Customer[]>([])
const form = ref(emptyJobForm())
const showDetails = ref(false)
const error = ref('')
const saving = ref(false)

onMounted(async () => {
  const id = route.query.kunde
  if (typeof id === 'string') {
    const c = await db.customers.get(id)
    if (c) pick(c)
  }
})

watch(customerQuery, async (q) => {
  suggestions.value = q.trim().length >= 1 && !selected.value ? (await listCustomers(db, q)).slice(0, 5) : []
})

function pick(c: Customer) {
  selected.value = c
  suggestions.value = []
  if (!form.value.street && !form.value.city) {
    form.value.street = c.street ?? ''
    form.value.postalCode = c.postalCode ?? ''
    form.value.city = c.city ?? ''
  }
}

function unpick() {
  selected.value = null
  customerQuery.value = ''
}

const isNewCustomer = computed(() => !selected.value && customerQuery.value.trim().length > 0)

async function save() {
  error.value = ''
  saving.value = true
  try {
    const job = await createJob(db, {
      ...formToJobInput(form.value),
      customerId: selected.value?.id,
      newCustomer: isNewCustomer.value ? { name: customerQuery.value, phone: newPhone.value } : undefined,
    })
    await router.replace({ name: 'job', params: { id: job.id } })
  } catch (e) {
    error.value = errorText(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="page">
    <form class="stack" @submit.prevent="save">
      <section class="card stack">
        <h2>Kunde</h2>
        <div v-if="selected" class="picked">
          <div>
            <strong>{{ selected.name }}</strong>
            <div class="muted">{{ selected.phone }}</div>
          </div>
          <button type="button" class="btn" @click="unpick">Bytt</button>
        </div>
        <template v-else>
          <label class="field">
            <span>Navn</span>
            <input v-model="customerQuery" class="input" placeholder="Søk eller skriv nytt navn" autocomplete="off" />
          </label>
          <div v-if="suggestions.length" class="list">
            <button v-for="c in suggestions" :key="c.id" type="button" class="btn suggestion" @click="pick(c)">
              <span>{{ c.name }}</span>
              <span class="muted">{{ c.phone ?? c.city }}</span>
            </button>
          </div>
          <label v-if="isNewCustomer" class="field">
            <span>Telefon (ny kunde)</span>
            <input v-model="newPhone" class="input" type="tel" inputmode="tel" autocomplete="tel" />
          </label>
        </template>
      </section>

      <section class="card stack">
        <h2>Jobb</h2>
        <JobFields v-model="form" :show-details="showDetails" />
        <button v-if="!showDetails" type="button" class="btn" @click="showDetails = true">Adresse, pris og timer</button>
      </section>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="btn btn-primary btn-block" :disabled="saving">Lagre jobb</button>
    </form>
  </main>
</template>

<style scoped>
.picked { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.suggestion { justify-content: space-between; font-weight: 600; }
</style>
