<script setup lang="ts">
import { onMounted } from 'vue'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import UpdateBanner from './components/UpdateBanner.vue'
import { db } from './data/db'
import { syncOverdueInvoiceReminders } from './data/repositories/reminders'
import { requestPersistentStorage } from './lib/storage'

onMounted(() => {
  // Data finnes bare på telefonen, så be om varig lagring med en gang.
  void requestPersistentStorage()
  // Forfalte fakturaer gir påminnelse om purring
  void syncOverdueInvoiceReminders(db)
})
</script>

<template>
  <AppHeader />
  <UpdateBanner />
  <RouterView />
  <BottomNav />
</template>
