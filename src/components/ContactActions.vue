<script setup lang="ts">
import { computed } from 'vue'
import { formatAddress, mailLink, mapLink, smsLink, telLink } from '../lib/links'
import Icon from './Icon.vue'

const props = defineProps<{ phone?: string; email?: string; street?: string; postalCode?: string; city?: string }>()
const address = computed(() => formatAddress(props))
</script>

<template>
  <div v-if="phone || email || address || $slots.default" class="quick">
    <a v-if="phone" :href="telLink(phone)"><Icon name="phone" />Ring</a>
    <a v-if="phone" :href="smsLink(phone)"><Icon name="sms" />SMS</a>
    <a v-if="email" :href="mailLink(email)"><Icon name="mail" />E-post</a>
    <a v-if="address" :href="mapLink(address)" target="_blank" rel="noopener"><Icon name="map" />Kart</a>
    <slot />
  </div>
</template>
