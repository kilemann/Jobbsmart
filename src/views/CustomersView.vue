<script setup lang="ts">
import { ref } from 'vue'
import Icon from '../components/Icon.vue'
import { useLive } from '../composables/useLive'
import { db } from '../data/db'
import { listCustomers } from '../data/repositories/customers'
import type { Customer } from '../data/types'
import { formatAddress } from '../lib/links'

const search = ref('')
const { data: customers, loaded } = useLive<Customer[]>(() => listCustomers(db, search.value), [], [search])
</script>

<template>
  <main class="page stack">
    <div class="search">
      <input v-model="search" class="input" type="search" placeholder="Søk på navn, telefon eller adresse" />
    </div>
    <div class="list">
      <RouterLink v-for="c in customers" :key="c.id" :to="{ name: 'customer', params: { id: c.id } }" class="card list-item">
        <span class="title">{{ c.name }}</span>
        <span v-if="c.phone">{{ c.phone }}</span>
        <span v-if="formatAddress(c)" class="muted">{{ formatAddress(c) }}</span>
      </RouterLink>
    </div>
    <p v-if="loaded && customers.length === 0" class="empty">Ingen kunder{{ search ? ' som passer søket' : ' ennå' }}.</p>
    <RouterLink to="/kunde/ny" class="btn btn-primary fab"><Icon name="plus" class="ico" />Ny kunde</RouterLink>
  </main>
</template>

<style scoped>
.ico { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
</style>
