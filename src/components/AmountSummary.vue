<script setup lang="ts">
import { computed } from 'vue'
import { formatNok } from '../lib/format'
import { vatAmounts } from '../lib/norway'

const props = defineProps<{ exclVatOre: number; vatRate: number }>()
const a = computed(() => vatAmounts(props.exclVatOre, props.vatRate))
</script>

<template>
  <dl class="kv">
    <dt>Beløp eks. MVA</dt>
    <dd>{{ formatNok(a.exclVatOre) }}</dd>
    <dt>MVA {{ vatRate }} %</dt>
    <dd>{{ formatNok(a.vatOre) }}</dd>
    <dt class="total">Totalt</dt>
    <dd class="total">{{ formatNok(a.totalOre) }}</dd>
  </dl>
</template>

<style scoped>
.kv { column-gap: 0; }
dd { padding-left: 12px; }
.total { font-size: 1.1rem; font-weight: 700; color: var(--text); border-top: 1px solid var(--border); padding-top: 6px; }
</style>
