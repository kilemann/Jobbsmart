<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ComingSoon from '../components/ComingSoon.vue'
import { DASHBOARD_GROUPS } from '../data/repositories/dashboard'

const route = useRoute()
const filterLabel = computed(() => DASHBOARD_GROUPS.find((g) => g.key === route.query.filter)?.label)
</script>

<template>
  <main class="page">
    <ComingSoon
      title="Jobber"
      version="0.2"
      :text="filterLabel ? `Her vises jobbene under «${filterLabel}».` : 'Liste over alle jobber med statusfilter og søk.'"
    />
  </main>
</template>
