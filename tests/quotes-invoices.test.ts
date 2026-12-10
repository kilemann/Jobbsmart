import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import {
  cancelInvoice,
  createInvoice,
  invoiceState,
  markInvoicePaid,
  markInvoiceSent,
  suggestedInvoiceAmount,
  updateInvoiceAmount,
} from '../src/data/repositories/invoices'
import { createJob, setJobStatus } from '../src/data/repositories/jobs'
import { addQuote, setQuoteState, updateQuote } from '../src/data/repositories/quotes'
import { getCompany, saveCompany } from '../src/data/repositories/settings'

let n = 0
const dbs: JobbsmartDb[] = []
async function setup() {
  const db = new JobbsmartDb(`test-qi-${n++}`)
  dbs.push(db)
  const job = await createJob(db, { title: 'Tak', newCustomer: { name: 'Kari' }, estimatedPriceOre: 900000 })
  return { db, job }
}
afterEach(() => dbs.splice(0).forEach((d) => d.close()))
const status = async (db: JobbsmartDb, id: string) => (await db.jobs.get(id))?.status

describe('tilbud', () => {
  it('sendt og godkjent flytter jobbstatus', async () => {
    const { db, job } = await setup()
    const q = await addQuote(db, job.id, { amountExclVatOre: 1_000_000, estimatedHours: 20 })
    expect(q.vatRate).toBe(25)
    expect(q.validUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await setQuoteState(db, q.id, 'sent')
    expect(await status(db, job.id)).toBe('quote_sent')
    await setQuoteState(db, q.id, 'accepted')
    expect(await status(db, job.id)).toBe('quote_accepted')
    await expect(updateQuote(db, q.id, { amountExclVatOre: 5 })).rejects.toThrow('godkjent')
  })

  it('avviser tilbud uten beløp', async () => {
    const { db, job } = await setup()
    await expect(addQuote(db, job.id, { amountExclVatOre: 0 })).rejects.toThrow('beløp')
  })

  it('bruker 0 % MVA når firmaet ikke er MVA-registrert', async () => {
    const { db, job } = await setup()
    await saveCompany(db, { ...(await getCompany(db)), companyName: 'Snekker AS', vatRegistered: false })
    expect((await addQuote(db, job.id, { amountExclVatOre: 100 })).vatRate).toBe(0)
  })
})

describe('faktura', () => {
  it('foreslår beløp fra godkjent tilbud, ellers estimat', async () => {
    const { db, job } = await setup()
    expect(await suggestedInvoiceAmount(db, job.id)).toBe(900000)
    const q = await addQuote(db, job.id, { amountExclVatOre: 1_200_000 })
    await setQuoteState(db, q.id, 'accepted')
    expect(await suggestedInvoiceAmount(db, job.id)).toBe(1_200_000)
  })

  it('gir løpende nummer og KID, og bruker ikke kansellerte nummer om igjen', async () => {
    const { db, job } = await setup()
    await saveCompany(db, { ...(await getCompany(db)), companyName: 'Snekker AS', nextInvoiceNumber: 1001, paymentTermsDays: 10 })
    const a = await createInvoice(db, job.id, { amountExclVatOre: 500000, issueDate: '2026-12-10' })
    expect(a.invoiceNumber).toBe(1001)
    expect(a.kid).toMatch(/^001001\d$/)
    expect(a.dueDate).toBe('2026-12-20')
    await expect(createInvoice(db, job.id, { amountExclVatOre: 1 })).rejects.toThrow('allerede')
    await cancelInvoice(db, a.id)
    const b = await createInvoice(db, job.id, { amountExclVatOre: 600000 })
    expect(b.invoiceNumber).toBe(1002)
    expect((await getCompany(db)).nextInvoiceNumber).toBe(1003)
    await expect(
      saveCompany(db, { ...(await getCompany(db)), nextInvoiceNumber: 1002 }),
    ).rejects.toThrow('allerede er brukt')
  })

  it('sendt → Fakturert, betalt → Betalt, angre → Fakturert, kanseller → Ferdig', async () => {
    const { db, job } = await setup()
    await setJobStatus(db, job.id, 'completed')
    const inv = await createInvoice(db, job.id, { amountExclVatOre: 100000, issueDate: '2026-01-01' })
    expect(await status(db, job.id)).toBe('completed')
    await markInvoiceSent(db, inv.id)
    expect(await status(db, job.id)).toBe('invoiced')
    expect(invoiceState((await db.invoices.get(inv.id))!, '2026-12-10')).toBe('overdue')
    await expect(updateInvoiceAmount(db, inv.id, 5)).rejects.toThrow('sendt')
    await markInvoicePaid(db, inv.id)
    expect(await status(db, job.id)).toBe('paid')
    await expect(cancelInvoice(db, inv.id)).rejects.toThrow('betalt')
    await markInvoicePaid(db, inv.id, false)
    expect(await status(db, job.id)).toBe('invoiced')
    await cancelInvoice(db, inv.id)
    expect(await status(db, job.id)).toBe('completed')
  })
})
