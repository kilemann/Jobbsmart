import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import { collectCustomerData } from '../src/data/repositories/customerExport'
import { addImage } from '../src/data/repositories/images'
import { addInspection } from '../src/data/repositories/inspections'
import { createInvoice } from '../src/data/repositories/invoices'
import { createJob } from '../src/data/repositories/jobs'
import { addQuote } from '../src/data/repositories/quotes'
import { getCompany, saveCompany } from '../src/data/repositories/settings'
import { customerReportFileName, escapeHtml, renderCustomerReport } from '../src/lib/customerReport'

describe('eksport av kundens data', () => {
  it('samler alt om kunden og ingenting om andre kunder', async () => {
    const db = new JobbsmartDb('test-export')
    await saveCompany(db, { ...(await getCompany(db)), companyName: 'Snekker AS', accountNumber: '86011117947' })
    const job = await createJob(db, { title: 'Nytt <b>bad</b>', newCustomer: { name: 'Kari Ø', phone: '91234567', notes: 'Hund i huset' } })
    await createJob(db, { title: 'Annen kundes jobb', newCustomer: { name: 'Ola' } })
    await addInspection(db, job.id, { scheduledAt: new Date().toISOString(), notes: 'Målt 2x3 m' })
    await addQuote(db, job.id, { amountExclVatOre: 100000 })
    await createInvoice(db, job.id, { amountExclVatOre: 100000 })
    const img = new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' })
    await addImage(db, { jobId: job.id, image: img, thumb: img, caption: 'Sluk' })

    const data = await collectCustomerData(db, job.customerId)
    expect(data.jobs).toHaveLength(1)
    expect(data.jobs[0]).toMatchObject({ inspections: [{}], quotes: [{}], invoices: [{}], images: [{}] })

    const html = await renderCustomerReport(data, await getCompany(db))
    expect(html).toContain('Personopplysninger om Kari Ø')
    expect(html).toContain('Hund i huset')
    expect(html).toContain('Målt 2x3 m')
    expect(html).toContain('Faktura nr. 1')
    expect(html).toContain('data:image/jpeg;base64,/9j/')
    expect(html).toContain('Nytt &lt;b&gt;bad&lt;/b&gt;')
    expect(html).not.toContain('Annen kundes jobb')
    db.close()
  })

  it('lager trygge filnavn og escaper HTML', () => {
    expect(customerReportFileName('Åse Øvrebø & Co', new Date(2026, 11, 11))).toBe('kundedata-ase-ovrebo-co-2026-12-11.html')
    expect(escapeHtml('<script>"x"</script>')).toBe('&lt;script&gt;&quot;x&quot;&lt;/script&gt;')
  })
})
