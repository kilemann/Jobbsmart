<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import JobFields from '../components/JobFields.vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { getJob, updateJob } from '../data/repositories/jobs'
import { emptyJobForm, formToJobInput, jobToForm } from '../lib/jobForm'

const route = useRoute()
const router = useRouter()
const id = String(route.params.id)
const form = ref(emptyJobForm())
const error = ref('')
const loaded = ref(false)

onMounted(async () => {
  try {
    form.value = jobToForm(await getJob(db, id))
    loaded.value = true
  } catch (e) {
    error.value = errorText(e)
  }
})

async function save() {
  error.value = ''
  try {
    await updateJob(db, id, formToJobInput(form.value))
    router.back()
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <main class="page">
    <form v-if="loaded" class="stack" @submit.prevent="save">
      <section class="card stack">
        <JobFields v-model="form" show-details />
      </section>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="row2">
        <button type="button" class="btn" @click="router.back()">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lagre</button>
      </div>
    </form>
    <p v-else-if="error" class="error">{{ error }}</p>
  </main>
</template>
