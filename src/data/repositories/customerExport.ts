import type { JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Customer, Id, Inspection, Invoice, Job, JobImage, Quote, Reminder } from '../types'

/** Alt appen har lagret om én kunde – grunnlag for innsyn (GDPR art. 15). */
export interface CustomerData {
  customer: Customer
  jobs: {
    job: Job
    inspections: Inspection[]
    images: JobImage[]
    quotes: Quote[]
    invoices: Invoice[]
    reminders: Reminder[]
  }[]
  /** Påminnelser knyttet til kunden uten jobb. */
  reminders: Reminder[]
}

export async function collectCustomerData(db: JobbsmartDb, customerId: Id): Promise<CustomerData> {
  const customer = await db.customers.get(customerId)
  if (!customer) throw new AppError('not_found', 'Fant ikke kunden.')
  const jobs = (await db.jobs.where('customerId').equals(customerId).toArray()).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )
  const byDate = <T extends { createdAt: string }>(list: T[]) => list.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return {
    customer,
    jobs: await Promise.all(
      jobs.map(async (job) => ({
        job,
        inspections: byDate(await db.inspections.where('jobId').equals(job.id).toArray()),
        images: byDate(await db.jobImages.where('jobId').equals(job.id).toArray()),
        quotes: byDate(await db.quotes.where('jobId').equals(job.id).toArray()),
        invoices: byDate(await db.invoices.where('jobId').equals(job.id).toArray()),
        reminders: byDate(await db.reminders.where('jobId').equals(job.id).toArray()),
      })),
    ),
    reminders: byDate(await db.reminders.where('customerId').equals(customerId).filter((r) => !r.jobId).toArray()),
  }
}
