import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Id, JobImage } from '../types'

export interface ImageInput {
  jobId: Id
  inspectionId?: Id
  image: Blob
  thumb: Blob
  takenAt?: string
  caption?: string
}

export async function addImage(db: JobbsmartDb, input: ImageInput): Promise<JobImage> {
  if (!(await db.jobs.get(input.jobId))) throw new AppError('not_found', 'Fant ikke jobben.')
  const img: JobImage = {
    ...newRowBase(),
    jobId: input.jobId,
    inspectionId: input.inspectionId,
    image: input.image,
    thumb: input.thumb,
    takenAt: input.takenAt ?? new Date().toISOString(),
    caption: input.caption?.trim() || undefined,
  }
  await db.jobImages.add(img)
  return img
}

/** Bildene på en jobb, nyeste først. */
export async function listImages(db: JobbsmartDb, jobId: Id): Promise<JobImage[]> {
  const list = await db.jobImages.where('jobId').equals(jobId).toArray()
  return list.sort((a, b) => b.takenAt.localeCompare(a.takenAt))
}

export async function setImageCaption(db: JobbsmartDb, id: Id, caption: string): Promise<void> {
  await db.jobImages.update(id, { caption: caption.trim() || undefined, updatedAt: new Date().toISOString() })
}

export async function removeImage(db: JobbsmartDb, id: Id): Promise<void> {
  await db.jobImages.delete(id)
}
