<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AddressFields from '../components/AddressFields.vue'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { createCustomer, getCustomer, updateCustomer, type CustomerInput } from '../data/repositories/customers'

const route = useRoute()
const router = useRouter()
const id = route.params.id ? String(route.params.id) : null

const form = ref<Required<Omit<CustomerInput, never>>>({
  name: '',
  phone: '',
  email: '',
  street: '',
  postalCode: '',
  city: '',
  orgNr: '',
  notes: '',
})
const error = ref('')

onMounted(async () => {
  if (!id) return
  try {
    const c = await getCustomer(db, id)
    form.value = {
      name: c.name,
      phone: c.phone ?? '',
      email: c.email ?? '',
      street: c.street ?? '',
      postalCode: c.postalCode ?? '',
      city: c.city ?? '',
      orgNr: c.orgNr ?? '',
      notes: c.notes ?? '',
    }
  } catch (e) {
    error.value = errorText(e)
  }
})

async function save() {
  error.value = ''
  try {
    if (id) {
      await updateCustomer(db, id, form.value)
      router.back()
    } else {
      const c = await createCustomer(db, form.value)
      await router.replace({ name: 'customer', params: { id: c.id } })
    }
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <main class="page">
    <form class="stack" @submit.prevent="save">
      <section class="card stack">
        <label class="field">
          <span>Navn *</span>
          <input v-model="form.name" class="input" autocomplete="name" />
        </label>
        <label class="field">
          <span>Telefon</span>
          <input v-model="form.phone" class="input" type="tel" inputmode="tel" autocomplete="tel" />
        </label>
        <label class="field">
          <span>E-post</span>
          <input v-model="form.email" class="input" type="email" inputmode="email" autocomplete="email" />
        </label>
        <AddressFields v-model:street="form.street" v-model:postal-code="form.postalCode" v-model:city="form.city" />
        <label class="field">
          <span>Org.nr (bedriftskunde)</span>
          <input v-model="form.orgNr" class="input" inputmode="numeric" maxlength="11" />
        </label>
        <label class="field">
          <span>Notater</span>
          <textarea v-model="form.notes" class="input" />
        </label>
      </section>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="row2">
        <button type="button" class="btn" @click="router.back()">Avbryt</button>
        <button type="submit" class="btn btn-primary">Lagre</button>
      </div>
    </form>
  </main>
</template>
