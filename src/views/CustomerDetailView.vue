<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ContactActions from '../components/ContactActions.vue'
import Icon from '../components/Icon.vue'
import JobCard from '../components/JobCard.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { removeCustomer } from '../data/repositories/customers'
import { listJobs, type JobWithCustomer } from '../data/repositories/jobs'
import type { Customer } from '../data/types'
import { formatAddress } from '../lib/links'

const route = useRoute()
const router = useRouter()
const id = String(route.params.id)
const error = ref('')

const { data: customer, loaded } = useLive<Customer | null>(async () => (await db.customers.get(id)) ?? null, null)
const { data: jobs } = useLive<JobWithCustomer[]>(() => listJobs(db, { customerId: id }), [])

async function remove() {
  if (!confirm('Slette kunden?')) return
  try {
    await removeCustomer(db, id)
    await router.replace({ name: 'customers' })
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <main class="page stack">
    <p v-if="loaded && !customer" class="empty">Fant ikke kunden.</p>
    <template v-if="customer">
      <section class="card stack">
        <div class="section-title">
          <h1>{{ customer.name }}</h1>
          <RouterLink :to="{ name: 'customer-edit', params: { id } }" class="btn"><Icon name="edit" class="ico" />Rediger</RouterLink>
        </div>
        <ContactActions v-bind="customer" />
        <dl class="kv">
          <template v-if="customer.phone"><dt>Telefon</dt><dd>{{ customer.phone }}</dd></template>
          <template v-if="customer.email"><dt>E-post</dt><dd>{{ customer.email }}</dd></template>
          <template v-if="formatAddress(customer)"><dt>Adresse</dt><dd>{{ formatAddress(customer) }}</dd></template>
          <template v-if="customer.orgNr"><dt>Org.nr</dt><dd>{{ customer.orgNr }}</dd></template>
        </dl>
        <p v-if="customer.notes" class="pre">{{ customer.notes }}</p>
      </section>

      <RouterLink :to="{ name: 'new-job', query: { kunde: id } }" class="btn btn-primary btn-block">Ny jobb for {{ customer.name }}</RouterLink>

      <h2>Jobber ({{ jobs.length }})</h2>
      <div class="list">
        <JobCard v-for="j in jobs" :key="j.id" :job="j" />
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn btn-danger btn-block" @click="remove">Slett kunde</button>
    </template>
  </main>
</template>

<style scoped>
.ico { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; }
h1 { margin: 0; }
</style>
