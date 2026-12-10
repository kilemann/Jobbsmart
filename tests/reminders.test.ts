import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import { addInspection, markInspectionDone } from '../src/data/repositories/inspections'
import { createInvoice, markInvoicePaid, markInvoiceSent } from '../src/data/repositories/invoices'
import { createJob, setJobStatus } from '../src/data/repositories/jobs'
import { addQuote, setQuoteState } from '../src/data/repositories/quotes'
import {
  addReminder,
  listReminders,
  reminderGroup,
  snoozeReminder,
  syncOverdueInvoiceReminders,
} from '../src/data/repositories/reminders'
import { getCompany, saveCompany } from '../src/data/repositories/settings'

let n = 0
const dbs: JobbsmartDb[] = []
async function setup() {
  const db = new JobbsmartDb(`test-rem-${n++}`)
  dbs.push(db)
  await saveCompany(db, { ...(await getCompany(db)), companyName: 'Snekker AS', accountNumber: '86011117947' })
  const job = await createJob(db, { title: 'Tak', newCustomer: { name: 'Kari', phone: '91234567' } })
  return { db, job }
}
afterEach(() => dbs.splice(0).forEach((d) => d.close()))
const open = async (db: JobbsmartDb) => (await listReminders(db, { open: true })).map((r) => r.type)

describe('automatiske påminnelser', () => {
  it('følger jobben fra befaring til betalt', async () => {
    const { db, job } = await setup()
    const insp = await addInspection(db, job.id, { scheduledAt: new Date().toISOString() })
    await markInspectionDone(db, insp.id)
    expect(await open(db)).toEqual(['send_quote'])

    const q = await addQuote(db, job.id, { amountExclVatOre: 100000 })
    await setQuoteState(db, q.id, 'sent')
    expect(await open(db)).toEqual(['call_customer'])
    const call = (await listReminders(db, { open: true }))[0]!
    expect(call.customer?.name).toBe('Kari')
    expect(reminderGroup(call)).toBe('later')

    await setQuoteState(db, q.id, 'accepted')
    expect(await open(db)).toEqual([])

    await setJobStatus(db, job.id, 'completed')
    expect(await open(db)).toEqual(['send_invoice'])
    const inv = await createInvoice(db, job.id, { amountExclVatOre: 100000, issueDate: '2026-01-01' })
    await markInvoiceSent(db, inv.id)
    expect(await open(db)).toEqual([])

    expect(await syncOverdueInvoiceReminders(db, '2026-12-10')).toBe(1)
    expect(await syncOverdueInvoiceReminders(db, '2026-12-10')).toBe(0)
    expect(await open(db)).toEqual(['payment_reminder'])
    await markInvoicePaid(db, inv.id)
    expect(await open(db)).toEqual([])
  })

  it('lager ikke dobbel påminnelse og fjerner alle ved avlysning', async () => {
    const { db, job } = await setup()
    await setJobStatus(db, job.id, 'completed')
    await setJobStatus(db, job.id, 'in_progress')
    await setJobStatus(db, job.id, 'completed')
    expect(await open(db)).toEqual(['send_invoice'])
    await setJobStatus(db, job.id, 'cancelled')
    expect(await open(db)).toEqual([])
  })

  it('utsetter forfalte til i morgen og senere med én dag', async () => {
    const { db } = await setup()
    const now = new Date(2026, 11, 10, 12, 0)
    const old = await addReminder(db, { type: 'other', dueAt: new Date(2026, 11, 5, 9, 30).toISOString() })
    await snoozeReminder(db, old.id, 1, now)
    const d = new Date((await db.reminders.get(old.id))!.dueAt)
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([11, 9, 30])
    const later = await addReminder(db, { type: 'other', dueAt: new Date(2026, 11, 20, 8, 0).toISOString() })
    await snoozeReminder(db, later.id, 1, now)
    expect(new Date((await db.reminders.get(later.id))!.dueAt).getDate()).toBe(21)
  })
})
