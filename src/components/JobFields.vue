<script setup lang="ts">
import type { JobForm } from '../lib/jobForm'
import AddressFields from './AddressFields.vue'

const form = defineModel<JobForm>({ required: true })
defineProps<{ showDetails?: boolean; autofocus?: boolean }>()
</script>

<template>
  <label class="field">
    <span>Tittel *</span>
    <input v-model="form.title" class="input" :autofocus="autofocus" placeholder="F.eks. Bytte vinduer" enterkeyhint="next" />
  </label>
  <label class="field">
    <span>Beskrivelse</span>
    <textarea v-model="form.description" class="input" placeholder="Hva skal gjøres? Bruk mikrofonen på tastaturet for å diktere." />
  </label>
  <template v-if="showDetails">
    <AddressFields v-model:street="form.street" v-model:postal-code="form.postalCode" v-model:city="form.city" />
    <div class="row2">
      <label class="field">
        <span>Estimert pris (kr)</span>
        <input v-model="form.price" class="input" inputmode="decimal" placeholder="0" />
      </label>
      <label class="field">
        <span>Estimert timer</span>
        <input v-model="form.hours" class="input" inputmode="decimal" placeholder="0" />
      </label>
    </div>
    <label class="field">
      <span>Notater</span>
      <textarea v-model="form.notes" class="input" />
    </label>
  </template>
</template>
