<script setup lang="ts">
import { ref } from 'vue'
import { useLive } from '../composables/useLive'
import { useObjectUrls } from '../composables/useObjectUrls'
import { db } from '../data/db'
import { errorText } from '../data/errors'
import { addImage, listImages, removeImage, setImageCaption } from '../data/repositories/images'
import { currentInspectionId } from '../data/repositories/inspections'
import type { JobImage } from '../data/types'
import { formatDateTime } from '../lib/format'
import { prepareImage } from '../lib/image'
import { logError } from '../lib/errorLog'
import Icon from './Icon.vue'

const props = defineProps<{ jobId: string }>()
const { data: images } = useLive<JobImage[]>(() => listImages(db, props.jobId), [])
const { url } = useObjectUrls()

const cameraInput = ref<HTMLInputElement>()
const galleryInput = ref<HTMLInputElement>()
const busy = ref(0)
const error = ref('')
const viewing = ref<JobImage | null>(null)
const caption = ref('')

function openCamera() {
  cameraInput.value?.click()
}
defineExpose({ openCamera })

async function onFiles(e: Event) {
  const input = e.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  error.value = ''
  busy.value = files.length
  const inspectionId = await currentInspectionId(db, props.jobId)
  for (const f of files) {
    try {
      const { image, thumb } = await prepareImage(f)
      await addImage(db, { jobId: props.jobId, inspectionId, image, thumb })
    } catch (err) {
      logError(err instanceof Error ? err.message : String(err), 'bilde')
      error.value = `Kunne ikke lagre et bilde: ${errorText(err)}`
    }
    busy.value--
  }
}

function open(img: JobImage) {
  viewing.value = img
  caption.value = img.caption ?? ''
}

async function close() {
  if (viewing.value && caption.value !== (viewing.value.caption ?? '')) {
    await setImageCaption(db, viewing.value.id, caption.value)
  }
  viewing.value = null
}

async function remove() {
  if (!viewing.value || !confirm('Slette bildet?')) return
  await removeImage(db, viewing.value.id)
  viewing.value = null
}
</script>

<template>
  <section class="card stack">
    <div class="section-title">
      <h2>Bilder ({{ images.length }})</h2>
    </div>
    <div class="row2">
      <button class="btn btn-primary" @click="openCamera"><Icon name="camera" class="ico" />Ta bilde</button>
      <button class="btn" @click="galleryInput?.click()"><Icon name="image" class="ico" />Fra galleri</button>
    </div>
    <input ref="cameraInput" type="file" accept="image/*" capture="environment" hidden @change="onFiles" />
    <input ref="galleryInput" type="file" accept="image/*" multiple hidden @change="onFiles" />

    <p v-if="busy" class="muted" role="status">Lagrer {{ busy }} bilde{{ busy > 1 ? 'r' : '' }} …</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div v-if="images.length" class="grid">
      <button v-for="img in images" :key="img.id" class="thumb" @click="open(img)">
        <img :src="url(img.thumb)" :alt="img.caption ?? 'Bilde'" loading="lazy" />
        <span v-if="img.inspectionId" class="badge">Befaring</span>
      </button>
    </div>

    <Teleport to="body">
      <div v-if="viewing" class="viewer" role="dialog" aria-modal="true">
        <img :src="url(viewing.image)" :alt="viewing.caption ?? 'Bilde'" />
        <div class="viewer-bar stack">
          <span class="muted">{{ formatDateTime(viewing.takenAt) }}</span>
          <input v-model="caption" class="input" placeholder="Bildetekst" />
          <div class="row2">
            <button class="btn btn-danger" @click="remove">Slett</button>
            <button class="btn btn-primary" @click="close">Lukk</button>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.ico { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.thumb { position: relative; padding: 0; border: 0; border-radius: 8px; overflow: hidden; aspect-ratio: 1; background: var(--surface-2); cursor: pointer; }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.badge { position: absolute; left: 4px; bottom: 4px; padding: 1px 6px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; background: rgb(0 0 0 / 0.6); color: #fff; }
.viewer {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: #000;
  display: flex;
  flex-direction: column;
  padding-top: var(--safe-top);
}
.viewer img { flex: 1; min-height: 0; width: 100%; object-fit: contain; }
.viewer-bar { background: var(--surface); padding: 12px 16px calc(12px + var(--safe-bottom)); }
</style>
