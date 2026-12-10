import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Id, Inspection, Job, JobStatus } from '../types'
import { autoReminder } from './reminders'
import { getCompany } from './settings'

export interface InspectionInput {
  scheduledAt?: string
  notes?: string
}

/** Statuser som kan flyttes til «Befaring avtalt» / «Befaring utført». Senere statuser endres ikke. */
const BEFORE_SCHEDULED: JobStatus[] = ['new_request']
const BEFORE_DONE: JobStatus[] = ['new_request', 'inspection_scheduled']

function clean(input: InspectionInput): InspectionInput {
  const out: InspectionInput = {}
  if (input.scheduledAt) {
    if (Number.isNaN(Date.parse(input.scheduledAt))) throw new AppError('invalid_input', 'Ugyldig dato for befaring.')
    out.scheduledAt = new Date(input.scheduledAt).toISOString()
  }
  const notes = input.notes?.trim()
  if (notes) out.notes = notes
  return out
}

async function getJobOrThrow(db: JobbsmartDb, jobId: Id): Promise<Job> {
  const job = await db.jobs.get(jobId)
  if (!job) throw new AppError('not_found', 'Fant ikke jobben.')
  return job
}

async function moveStatus(db: JobbsmartDb, job: Job, from: JobStatus[], to: JobStatus): Promise<void> {
  if (from.includes(job.status)) await db.jobs.update(job.id, { status: to, updatedAt: new Date().toISOString() })
}

export async function listInspections(db: JobbsmartDb, jobId: Id): Promise<Inspection[]> {
  const list = await db.inspections.where('jobId').equals(jobId).toArray()
  return list.sort((a, b) => (a.scheduledAt ?? a.createdAt).localeCompare(b.scheduledAt ?? b.createdAt))
}

export async function addInspection(db: JobbsmartDb, jobId: Id, input: InspectionInput): Promise<Inspection> {
  return db.transaction('rw', db.jobs, db.inspections, async () => {
    const job = await getJobOrThrow(db, jobId)
    const insp: Inspection = { ...newRowBase(), jobId, ...clean(input) }
    await db.inspections.add(insp)
    if (insp.scheduledAt) await moveStatus(db, job, BEFORE_SCHEDULED, 'inspection_scheduled')
    return insp
  })
}

export async function updateInspection(db: JobbsmartDb, id: Id, input: InspectionInput): Promise<Inspection> {
  return db.transaction('rw', db.jobs, db.inspections, async () => {
    const old = await db.inspections.get(id)
    if (!old) throw new AppError('not_found', 'Fant ikke befaringen.')
    const fields = clean(input)
    const insp: Inspection = {
      id,
      jobId: old.jobId,
      createdAt: old.createdAt,
      updatedAt: new Date().toISOString(),
      doneAt: old.doneAt,
      ...fields,
    }
    await db.inspections.put(insp)
    if (insp.scheduledAt) await moveStatus(db, await getJobOrThrow(db, old.jobId), BEFORE_SCHEDULED, 'inspection_scheduled')
    return insp
  })
}

export async function markInspectionDone(db: JobbsmartDb, id: Id, done = true): Promise<void> {
  await db.transaction('rw', [db.jobs, db.inspections, db.reminders, db.companySettings, db.quotes], async () => {
    const insp = await db.inspections.get(id)
    if (!insp) throw new AppError('not_found', 'Fant ikke befaringen.')
    const now = new Date().toISOString()
    await db.inspections.update(id, { doneAt: done ? now : undefined, updatedAt: now })
    if (done) {
      const job = await getJobOrThrow(db, insp.jobId)
      await moveStatus(db, job, BEFORE_DONE, 'inspection_done')
      // Påminnelse om å sende tilbud, bare hvis jobben ikke allerede har kommet dit
      const hasQuote = (await db.quotes.where('jobId').equals(job.id).count()) > 0
      if (!hasQuote && BEFORE_DONE.concat('inspection_done').includes(job.status)) {
        await autoReminder(db, job.id, 'send_quote', (await getCompany(db)).quoteReminderDays ?? 2)
      }
    }
  })
}

/** Sletter befaringen. Bildene blir liggende på jobben. */
export async function removeInspection(db: JobbsmartDb, id: Id): Promise<void> {
  await db.transaction('rw', db.inspections, db.jobImages, async () => {
    const images = await db.jobImages.where('inspectionId').equals(id).toArray()
    await Promise.all(images.map((img) => db.jobImages.update(img.id, { inspectionId: undefined })))
    await db.inspections.delete(id)
  })
}

/** Befaringen nye bilder skal festes til: siste ikke-utførte befaring, ellers ingen. */
export async function currentInspectionId(db: JobbsmartDb, jobId: Id): Promise<Id | undefined> {
  const open = (await listInspections(db, jobId)).filter((i) => !i.doneAt)
  return open.at(-1)?.id
}

export interface UpcomingInspection extends Inspection {
  jobTitle: string
  customerName?: string
}

/** Kommende befaringer (fra i dag) som ikke er utført, tidligst først. */
export async function upcomingInspections(db: JobbsmartDb, limit = 3, now = new Date()): Promise<UpcomingInspection[]> {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const list = await db.inspections
    .where('scheduledAt')
    .aboveOrEqual(start.toISOString())
    .filter((i) => !i.doneAt)
    .limit(limit)
    .toArray()
  return Promise.all(
    list.map(async (i) => {
      const job = await db.jobs.get(i.jobId)
      const customer = job ? await db.customers.get(job.customerId) : undefined
      return { ...i, jobTitle: job?.title ?? 'Slettet jobb', customerName: customer?.name }
    }),
  )
}
