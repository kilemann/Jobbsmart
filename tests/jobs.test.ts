import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import { AppError } from '../src/data/errors'
import { createCustomer, removeCustomer } from '../src/data/repositories/customers'
import { createJob, listJobs, setJobStatus } from '../src/data/repositories/jobs'

let n = 0
const dbs: JobbsmartDb[] = []
function freshDb() {
  const db = new JobbsmartDb(`test-jobs-${n++}`)
  dbs.push(db)
  return db
}
afterEach(() => dbs.splice(0).forEach((d) => d.close()))

describe('jobber', () => {
  it('oppretter ny kunde og jobb i ett steg, med kundens adresse', async () => {
    const db = freshDb()
    const job = await createJob(db, {
      title: '  Nytt bad ',
      newCustomer: { name: 'Kari', phone: '91234567', street: 'Storgata 1', city: 'Kristiansand' },
    })
    expect(job.title).toBe('Nytt bad')
    expect(job.status).toBe('new_request')
    expect(job.street).toBe('Storgata 1')
    expect(await db.customers.count()).toBe(1)
  })

  it('gir ny kunde jobbens adresse når kunden ikke har egen', async () => {
    const db = freshDb()
    await createJob(db, { title: 'Tak', street: 'Liaveien 4', city: 'Vennesla', newCustomer: { name: 'Per' } })
    const c = (await db.customers.toArray())[0]!
    expect([c.street, c.city]).toEqual(['Liaveien 4', 'Vennesla'])
  })

  it('krever tittel og kunde', async () => {
    const db = freshDb()
    await expect(createJob(db, { title: 'X' })).rejects.toBeInstanceOf(AppError)
    const c = await createCustomer(db, { name: 'Ola' })
    await expect(createJob(db, { title: ' ', customerId: c.id })).rejects.toThrow('tittel')
    expect(await db.jobs.count()).toBe(0)
  })

  it('lar ikke brukeren sette Fakturert eller Betalt manuelt', async () => {
    const db = freshDb()
    const c = await createCustomer(db, { name: 'Ola' })
    const job = await createJob(db, { title: 'Tak', customerId: c.id })
    await expect(setJobStatus(db, job.id, 'invoiced')).rejects.toThrow()
    const done = await setJobStatus(db, job.id, 'completed')
    expect(done.completedAt).toBeTruthy()
  })

  it('skjuler avlyste jobber unntatt når de etterspørres, og søker i kundenavn', async () => {
    const db = freshDb()
    const c = await createCustomer(db, { name: 'Borettslaget Lia' })
    const a = await createJob(db, { title: 'Maling', customerId: c.id })
    await createJob(db, { title: 'Gjerde', customerId: c.id })
    await setJobStatus(db, a.id, 'cancelled', 'For dyrt')
    expect((await listJobs(db)).map((j) => j.title)).toEqual(['Gjerde'])
    expect((await listJobs(db, { statuses: ['cancelled'] }))[0]?.cancelReason).toBe('For dyrt')
    expect(await listJobs(db, { search: 'lia' })).toHaveLength(1)
  })

  it('sletter ikke kunde som har jobber', async () => {
    const db = freshDb()
    const c = await createCustomer(db, { name: 'Ola' })
    await createJob(db, { title: 'Tak', customerId: c.id })
    await expect(removeCustomer(db, c.id)).rejects.toThrow('jobb')
  })
})
