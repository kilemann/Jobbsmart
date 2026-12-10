import { newRowBase, type JobbsmartDb } from '../db'
import { JOB_STATUSES, type Customer, type Job, type Reminder } from '../types'

const NAMES = ['Kari Nordmann', 'Ola Hansen', 'Borettslaget Lia', 'Per Olsen', 'Anne Berg', 'Hytteeier Lund']
const STREETS = ['Storgata 12', 'Fjellveien 3', 'Liaveien 40', 'Sjøgata 7B', 'Bakkeveien 21', 'Hyttefeltet 5']
const TITLES = ['Bytte vinduer', 'Nytt bad', 'Reparere tak', 'Montere kjøkken', 'Ny terrasse', 'Etterisolering']

/** Legger inn eksempeldata slik at skjermene kan testes på telefonen. */
export async function addTestData(db: JobbsmartDb): Promise<number> {
  const customers: Customer[] = NAMES.map((name, i) => ({
    ...newRowBase(),
    name,
    phone: `9${String(1234567 + i * 1111).padStart(7, '0')}`,
    street: STREETS[i],
    postalCode: '4612',
    city: 'Kristiansand',
  }))
  const statuses = JOB_STATUSES.filter((s) => s !== 'cancelled')
  const jobs: Job[] = statuses.map((status, i) => {
    const c = customers[i % customers.length]!
    return {
      ...newRowBase(),
      customerId: c.id,
      title: TITLES[i % TITLES.length]!,
      street: c.street,
      postalCode: c.postalCode,
      city: c.city,
      status,
      estimatedPriceOre: (15000 + i * 7500) * 100,
      estimatedHours: 8 + i * 4,
    }
  })
  const reminders: Reminder[] = [
    { ...newRowBase(), jobId: jobs[0]!.id, type: 'call_customer', dueAt: new Date().toISOString(), note: 'Avtale befaring' },
  ]
  await db.transaction('rw', db.customers, db.jobs, db.reminders, async () => {
    await db.customers.bulkAdd(customers)
    await db.jobs.bulkAdd(jobs)
    await db.reminders.bulkAdd(reminders)
  })
  return jobs.length
}

export async function clearAllData(db: JobbsmartDb): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })
}
