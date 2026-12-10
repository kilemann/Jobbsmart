import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Customer, Id, Job, JobStatus } from '../types'
import { createCustomer, type CustomerInput } from './customers'
import { autoReminder, completeAuto } from './reminders'

export interface JobInput {
  title: string
  description?: string
  street?: string
  postalCode?: string
  city?: string
  estimatedPriceOre?: number
  estimatedHours?: number
  notes?: string
}

export interface NewJobInput extends JobInput {
  /** Eksisterende kunde, eller … */
  customerId?: Id
  /** … ny kunde som opprettes i samme operasjon. */
  newCustomer?: CustomerInput
}

export interface JobWithCustomer extends Job {
  customer?: Customer
}

/** Statuser brukeren kan velge selv. Fakturert og Betalt settes bare fra fakturaen. */
export const MANUAL_STATUSES: JobStatus[] = [
  'new_request',
  'inspection_scheduled',
  'inspection_done',
  'quote_sent',
  'quote_accepted',
  'in_progress',
  'completed',
  'cancelled',
]

function cleanJob(input: JobInput): JobInput {
  const title = input.title?.trim()
  if (!title) throw new AppError('invalid_input', 'Jobben må ha en tittel.')
  const out: JobInput = { title }
  for (const k of ['description', 'street', 'postalCode', 'city', 'notes'] as const) {
    const v = input[k]?.trim()
    if (v) out[k] = v
  }
  for (const k of ['estimatedPriceOre', 'estimatedHours'] as const) {
    const v = input[k]
    if (v !== undefined && v !== null && !Number.isNaN(v)) {
      if (v < 0) throw new AppError('invalid_input', 'Pris og timer kan ikke være negative.')
      out[k] = v
    }
  }
  return out
}

export async function createJob(db: JobbsmartDb, input: NewJobInput): Promise<Job> {
  return db.transaction('rw', db.customers, db.jobs, async () => {
    const fields = cleanJob(input)
    let customer: Customer | undefined
    if (input.customerId) customer = await db.customers.get(input.customerId)
    else if (input.newCustomer) {
      // Ny kunde uten egen adresse får jobbens adresse.
      const nc = { ...input.newCustomer }
      if (!nc.street && !nc.city) Object.assign(nc, { street: fields.street, postalCode: fields.postalCode, city: fields.city })
      customer = await createCustomer(db, nc)
    }
    if (!customer) throw new AppError('invalid_input', 'Velg en kunde eller skriv inn en ny.')

    // Adressen hentes fra kunden når jobben ikke har egen adresse.
    if (!fields.street && !fields.city) {
      fields.street = customer.street
      fields.postalCode = customer.postalCode
      fields.city = customer.city
    }
    const job: Job = { ...newRowBase(), customerId: customer.id, status: 'new_request', ...fields }
    await db.jobs.add(job)
    return job
  })
}

export async function getJob(db: JobbsmartDb, id: Id): Promise<JobWithCustomer> {
  const job = await db.jobs.get(id)
  if (!job) throw new AppError('not_found', 'Fant ikke jobben.')
  return { ...job, customer: await db.customers.get(job.customerId) }
}

export async function updateJob(db: JobbsmartDb, id: Id, input: JobInput): Promise<Job> {
  const old = await db.jobs.get(id)
  if (!old) throw new AppError('not_found', 'Fant ikke jobben.')
  const { title, description, street, postalCode, city, estimatedPriceOre, estimatedHours, notes } = cleanJob(input)
  const job: Job = {
    id,
    createdAt: old.createdAt,
    updatedAt: new Date().toISOString(),
    customerId: old.customerId,
    status: old.status,
    cancelReason: old.cancelReason,
    completedAt: old.completedAt,
    title,
    description,
    street,
    postalCode,
    city,
    estimatedPriceOre,
    estimatedHours,
    notes,
  }
  await db.jobs.put(job)
  return job
}

export async function setJobStatus(db: JobbsmartDb, id: Id, status: JobStatus, cancelReason?: string): Promise<Job> {
  if (!MANUAL_STATUSES.includes(status)) {
    throw new AppError('invalid_status_transition', 'Fakturert og Betalt settes fra fakturaen.')
  }
  return db.transaction('rw', db.jobs, db.reminders, db.invoices, async () => {
    const job = await db.jobs.get(id)
    if (!job) throw new AppError('not_found', 'Fant ikke jobben.')
    if (job.status === 'invoiced' || job.status === 'paid') {
      throw new AppError('invalid_status_transition', 'Jobben er fakturert. Endre fakturaen i stedet.')
    }
    const now = new Date().toISOString()
    const changes: Partial<Job> = { status, updatedAt: now }
    changes.cancelReason = status === 'cancelled' ? cancelReason?.trim() || undefined : undefined
    changes.completedAt = status === 'completed' ? (job.completedAt ?? now) : job.completedAt
    await db.jobs.update(id, changes)
    if (status === 'cancelled') await completeAuto(db, id)
    if (status === 'completed' && job.status !== 'completed') {
      const hasInvoice = (await db.invoices.where('jobId').equals(id).filter((i) => !i.cancelledAt).count()) > 0
      if (!hasInvoice) await autoReminder(db, id, 'send_invoice', 0)
    }
    return { ...job, ...changes }
  })
}

export async function removeJob(db: JobbsmartDb, id: Id): Promise<void> {
  await db.transaction('rw', [db.jobs, db.inspections, db.jobImages, db.quotes, db.invoices, db.reminders], async () => {
    if ((await db.invoices.where('jobId').equals(id).count()) > 0) {
      throw new AppError('invalid_input', 'Jobben har faktura og kan ikke slettes.')
    }
    await Promise.all([
      db.inspections.where('jobId').equals(id).delete(),
      db.jobImages.where('jobId').equals(id).delete(),
      db.quotes.where('jobId').equals(id).delete(),
      db.reminders.where('jobId').equals(id).delete(),
    ])
    await db.jobs.delete(id)
  })
}

export interface JobFilter {
  statuses?: JobStatus[]
  customerId?: Id
  search?: string
}

/** Jobber med kunde, nyeste først. Avlyste vises bare når filteret ber om dem. */
export async function listJobs(db: JobbsmartDb, filter: JobFilter = {}): Promise<JobWithCustomer[]> {
  let jobs: Job[]
  if (filter.customerId) jobs = await db.jobs.where('customerId').equals(filter.customerId).toArray()
  else if (filter.statuses?.length) jobs = await db.jobs.where('status').anyOf(filter.statuses).toArray()
  else jobs = await db.jobs.toArray()

  if (!filter.statuses?.includes('cancelled') && !filter.customerId) jobs = jobs.filter((j) => j.status !== 'cancelled')

  const customers = new Map((await db.customers.bulkGet([...new Set(jobs.map((j) => j.customerId))])).filter(Boolean).map((c) => [c!.id, c!]))
  let out: JobWithCustomer[] = jobs.map((j) => ({ ...j, customer: customers.get(j.customerId) }))

  const q = filter.search?.trim().toLowerCase()
  if (q) {
    out = out.filter((j) =>
      [j.title, j.description, j.street, j.city, j.customer?.name, j.customer?.phone]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q)),
    )
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
