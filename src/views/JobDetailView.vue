<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ContactActions from '../components/ContactActions.vue'
import Icon from '../components/Icon.vue'
import ImagesSection from '../components/ImagesSection.vue'
import InspectionsSection from '../components/InspectionsSection.vue'
import InvoiceSection from '../components/InvoiceSection.vue'
import JobRemindersSection from '../components/JobRemindersSection.vue'
import QuoteSection from '../components/QuoteSection.vue'
import StatusChip from '../components/StatusChip.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { getJob, MANUAL_STATUSES, removeJob, setJobStatus, type JobWithCustomer } from '../data/repositories/jobs'
import { JOB_STATUS_LABEL, type JobStatus } from '../data/types'
import { formatDate, formatNok } from '../lib/format'
import { formatAddress } from '../lib/links'

const route = useRoute()
const router = useRouter()
const id = String(route.params.id)
const error = ref('')
const images = ref<InstanceType<typeof ImagesSection>>()

const { data: job, loaded } = useLive<JobWithCustomer | null>(() => getJob(db, id).catch(() => null), null)

async function changeStatus(e: Event) {
  const status = (e.target as HTMLSelectElement).value as JobStatus
  error.value = ''
  try {
    const reason = status === 'cancelled' ? (prompt('Årsak (valgfritt):') ?? undefined) : undefined
    await setJobStatus(db, id, status, reason)
  } catch (err) {
    error.value = errorText(err)
  }
}

async function remove() {
  if (!confirm('Slette jobben? Dette kan ikke angres.')) return
  try {
    await removeJob(db, id)
    await router.replace({ name: 'jobs' })
  } catch (err) {
    error.value = errorText(err)
  }
}
</script>

<template>
  <main class="page stack">
    <p v-if="loaded && !job" class="empty">Fant ikke jobben.</p>
    <template v-if="job">
      <section class="card stack">
        <div class="list-item">
          <div class="top">
            <h1>{{ job.title }}</h1>
            <StatusChip :status="job.status" />
          </div>
          <RouterLink v-if="job.customer" :to="{ name: 'customer', params: { id: job.customer.id } }" class="customer">
            {{ job.customer.name }}
          </RouterLink>
          <span v-if="formatAddress(job)" class="muted">{{ formatAddress(job) }}</span>
          <span v-if="job.cancelReason" class="muted">Årsak: {{ job.cancelReason }}</span>
        </div>
        <ContactActions
          :phone="job.customer?.phone"
          :email="job.customer?.email"
          :street="job.street"
          :postal-code="job.postalCode"
          :city="job.city"
        >
          <button type="button" @click="images?.openCamera()"><Icon name="camera" />Kamera</button>
        </ContactActions>
      </section>

      <section class="card stack">
        <label class="field">
          <span>Status</span>
          <select class="input" :value="job.status" :disabled="job.status === 'invoiced' || job.status === 'paid'" @change="changeStatus">
            <option v-if="!MANUAL_STATUSES.includes(job.status)" :value="job.status">{{ JOB_STATUS_LABEL[job.status] }}</option>
            <option v-for="s in MANUAL_STATUSES" :key="s" :value="s">{{ JOB_STATUS_LABEL[s] }}</option>
          </select>
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </section>

      <section class="card stack">
        <div class="section-title">
          <h2>Detaljer</h2>
          <RouterLink :to="{ name: 'job-edit', params: { id } }" class="btn"><Icon name="edit" class="ico" />Rediger</RouterLink>
        </div>
        <p v-if="job.description" class="pre">{{ job.description }}</p>
        <dl class="kv">
          <dt>Estimert pris</dt>
          <dd>{{ job.estimatedPriceOre !== undefined ? formatNok(job.estimatedPriceOre) : '–' }}</dd>
          <dt>Estimert timer</dt>
          <dd>{{ job.estimatedHours !== undefined ? job.estimatedHours.toLocaleString('nb-NO') : '–' }}</dd>
          <dt>Opprettet</dt>
          <dd>{{ formatDate(job.createdAt) }}</dd>
          <template v-if="job.completedAt">
            <dt>Ferdig</dt>
            <dd>{{ formatDate(job.completedAt) }}</dd>
          </template>
        </dl>
        <template v-if="job.notes">
          <h2>Notater</h2>
          <p class="pre">{{ job.notes }}</p>
        </template>
      </section>

      <InspectionsSection :job-id="id" />
      <ImagesSection ref="images" :job-id="id" />
      <QuoteSection :job="job" />
      <InvoiceSection :job="job" />
      <JobRemindersSection :job-id="id" />

      <button class="btn btn-danger btn-block" @click="remove">Slett jobb</button>
    </template>
  </main>
</template>

<style scoped>
.customer { font-weight: 600; color: var(--primary); }
.ico { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; }
.center { text-align: center; margin: 0; }
h1 { margin: 0; }
</style>
