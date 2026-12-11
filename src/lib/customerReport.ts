import { blobToBase64 } from '../data/repositories/backup'
import type { CustomerData } from '../data/repositories/customerExport'
import { invoiceState, INVOICE_STATE_LABEL } from '../data/repositories/invoices'
import { quoteState, QUOTE_STATE_LABEL } from '../data/repositories/quotes'
import { JOB_STATUS_LABEL, REMINDER_TYPE_LABEL, type CompanySettings } from '../data/types'
import { formatDate, formatDateTime, formatNok } from './format'
import { formatAddress } from './links'
import { vatAmounts } from './norway'

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

type Row = [string, string | undefined | null]

function table(rows: Row[]): string {
  const body = rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(String(v)).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')
  return body ? `<table>${body}</table>` : ''
}

/**
 * Lager en lesbar HTML-fil med alt som er lagret om kunden, inkludert bilder.
 * Filen kan åpnes i hvilken som helst nettleser og sendes til kunden ved innsynsbegjæring.
 */
export async function renderCustomerReport(data: CustomerData, company: CompanySettings, now = new Date()): Promise<string> {
  const c = data.customer
  const parts: string[] = []

  parts.push(`<h1>Personopplysninger om ${escapeHtml(c.name)}</h1>`)
  parts.push(
    `<p class="meta">Utlevert av ${escapeHtml(company.companyName || 'firmaet')}${company.orgNr ? ` (org.nr ${escapeHtml(company.orgNr)})` : ''}, ${escapeHtml(formatDateTime(now.toISOString()))}. Dokumentet viser alt som er lagret om deg i vårt oppdragssystem.</p>`,
  )

  parts.push('<h2>Kontaktopplysninger</h2>')
  parts.push(
    table([
      ['Navn', c.name],
      ['Telefon', c.phone],
      ['E-post', c.email],
      ['Adresse', formatAddress(c)],
      ['Org.nr', c.orgNr],
      ['Notater', c.notes],
      ['Registrert', formatDate(c.createdAt)],
      ['Sist endret', formatDate(c.updatedAt)],
    ]),
  )

  for (const { job, inspections, images, quotes, invoices, reminders } of data.jobs) {
    parts.push(`<h2>Oppdrag: ${escapeHtml(job.title)}</h2>`)
    parts.push(
      table([
        ['Status', JOB_STATUS_LABEL[job.status]],
        ['Beskrivelse', job.description],
        ['Adresse', formatAddress(job)],
        ['Estimert pris eks. MVA', job.estimatedPriceOre !== undefined ? formatNok(job.estimatedPriceOre) : undefined],
        ['Estimert timer', job.estimatedHours?.toLocaleString('nb-NO')],
        ['Notater', job.notes],
        ['Årsak til avlysning', job.cancelReason],
        ['Opprettet', formatDate(job.createdAt)],
        ['Ferdig', job.completedAt ? formatDate(job.completedAt) : undefined],
      ]),
    )
    for (const i of inspections) {
      parts.push('<h3>Befaring</h3>')
      parts.push(
        table([
          ['Tidspunkt', i.scheduledAt ? formatDateTime(i.scheduledAt) : 'Uten dato'],
          ['Utført', i.doneAt ? formatDateTime(i.doneAt) : 'Nei'],
          ['Notater', i.notes],
        ]),
      )
    }
    for (const q of quotes) {
      const a = vatAmounts(q.amountExclVatOre, q.vatRate)
      parts.push('<h3>Tilbud</h3>')
      parts.push(
        table([
          ['Status', QUOTE_STATE_LABEL[quoteState(q)]],
          ['Beløp eks. MVA', formatNok(a.exclVatOre)],
          [`MVA ${q.vatRate} %`, formatNok(a.vatOre)],
          ['Totalt', formatNok(a.totalOre)],
          ['Estimert timer', q.estimatedHours?.toLocaleString('nb-NO')],
          ['Gyldig til', q.validUntil ? formatDate(q.validUntil) : undefined],
          ['Notater', q.notes],
        ]),
      )
    }
    for (const inv of invoices) {
      const a = vatAmounts(inv.amountExclVatOre, inv.vatRate)
      parts.push(`<h3>Faktura nr. ${inv.invoiceNumber}</h3>`)
      parts.push(
        table([
          ['Status', INVOICE_STATE_LABEL[invoiceState(inv)]],
          ['Fakturadato', formatDate(inv.issueDate)],
          ['Forfall', formatDate(inv.dueDate)],
          ['KID', inv.kid],
          ['Totalt inkl. MVA', formatNok(a.totalOre)],
          ['Betalt', inv.paidAt ? formatDate(inv.paidAt) : undefined],
        ]),
      )
    }
    if (reminders.length) {
      parts.push('<h3>Oppfølging</h3>')
      parts.push(table(reminders.map((r): Row => [REMINDER_TYPE_LABEL[r.type], `${formatDateTime(r.dueAt)}${r.note ? ' – ' + r.note : ''}`])))
    }
    if (images.length) {
      parts.push(`<h3>Bilder (${images.length})</h3><div class="imgs">`)
      for (const img of images) {
        const src = `data:${img.image.type || 'image/jpeg'};base64,${await blobToBase64(img.image)}`
        parts.push(
          `<figure><img src="${src}" alt=""><figcaption>${escapeHtml(formatDateTime(img.takenAt))}${img.caption ? ' – ' + escapeHtml(img.caption) : ''}</figcaption></figure>`,
        )
      }
      parts.push('</div>')
    }
  }

  if (data.reminders.length) {
    parts.push('<h2>Annen oppfølging</h2>')
    parts.push(table(data.reminders.map((r): Row => [REMINDER_TYPE_LABEL[r.type], `${formatDateTime(r.dueAt)}${r.note ? ' – ' + r.note : ''}`])))
  }

  parts.push(
    '<p class="meta">Fakturaer og tilhørende opplysninger må oppbevares i 5 år etter regnskapsårets slutt (bokføringsloven § 13) og kan ikke slettes før dette.</p>',
  )

  return `<!doctype html>
<html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Personopplysninger – ${escapeHtml(c.name)}</title>
<style>
body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1b1f24;line-height:1.45}
h1{font-size:1.5rem}h2{font-size:1.2rem;margin-top:28px;border-bottom:2px solid #1c4978;padding-bottom:4px}h3{font-size:1rem;margin:18px 0 6px}
table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:5px 8px;border-bottom:1px solid #dde2e8}th{width:38%;color:#5b6470;font-weight:600}
.meta{color:#5b6470;font-size:.9rem}.imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
figure{margin:0}img{width:100%;border-radius:6px}figcaption{font-size:.8rem;color:#5b6470}
</style></head><body>
${parts.join('\n')}
</body></html>`
}

export function customerReportFileName(name: string, d = new Date()): string {
  const slug = name
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const pad = (n: number) => String(n).padStart(2, '0')
  return `kundedata-${slug || 'kunde'}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.html`
}
