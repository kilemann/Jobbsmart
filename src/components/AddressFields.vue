<script setup lang="ts">
const street = defineModel<string>('street', { default: '' })
const postalCode = defineModel<string>('postalCode', { default: '' })
const city = defineModel<string>('city', { default: '' })
</script>

<template>
  <label class="field">
    <span>Adresse</span>
    <input v-model="street" class="input" autocomplete="street-address" placeholder="Gate og nummer" />
  </label>
  <div class="row-zip">
    <label class="field">
      <span>Postnr.</span>
      <input v-model="postalCode" class="input" inputmode="numeric" maxlength="4" autocomplete="postal-code" />
    </label>
    <label class="field">
      <span>Sted</span>
      <input v-model="city" class="input" autocomplete="address-level2" />
    </label>
  </div>
</template>
