import Dexie, { type EntityTable } from 'dexie'
import type {
  CompanySettings,
  Customer,
  Inspection,
  Invoice,
  Job,
  JobImage,
  Quote,
  Reminder,
} from './types'

/**
 * IndexedDB-databasen. Bare felter som det søkes eller sorteres på er indeksert.
 * Endres skjemaet, legges det til en ny `this.version(n)` – de gamle blir stående.
 */
export class JobbsmartDb extends Dexie {
  companySettings!: EntityTable<CompanySettings, 'id'>
  customers!: EntityTable<Customer, 'id'>
  jobs!: EntityTable<Job, 'id'>
  inspections!: EntityTable<Inspection, 'id'>
  jobImages!: EntityTable<JobImage, 'id'>
  quotes!: EntityTable<Quote, 'id'>
  invoices!: EntityTable<Invoice, 'id'>
  reminders!: EntityTable<Reminder, 'id'>

  constructor(name = 'jobbsmart') {
    super(name)
    this.version(1).stores({
      companySettings: 'id',
      customers: 'id, name, phone, city, updatedAt',
      jobs: 'id, customerId, status, createdAt, updatedAt',
      inspections: 'id, jobId, scheduledAt',
      jobImages: 'id, jobId, inspectionId',
      quotes: 'id, jobId',
      invoices: 'id, jobId, &invoiceNumber, dueDate',
      reminders: 'id, jobId, customerId, dueAt',
    })
  }
}

export const db = new JobbsmartDb()

export const TABLE_LABELS: Record<string, string> = {
  customers: 'Kunder',
  jobs: 'Jobber',
  inspections: 'Befaringer',
  jobImages: 'Bilder',
  quotes: 'Tilbud',
  invoices: 'Fakturaer',
  reminders: 'Påminnelser',
  companySettings: 'Firmaoppsett',
}

/** Felles felter for en ny rad. */
export function newRowBase(now = new Date()) {
  const iso = now.toISOString()
  return { id: crypto.randomUUID(), createdAt: iso, updatedAt: iso }
}
