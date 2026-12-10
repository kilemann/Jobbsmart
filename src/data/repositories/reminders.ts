import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Customer, Id, Job, Reminder, ReminderType } from '../types'
import { todayIso } from '../../lib/norway'

export interface ReminderInput {
  type: ReminderType
  dueAt: string
  note?: string
  jobId?: Id
  customerId?: Id
}

export interface ReminderWithJob extends Reminder {
  job?: Job
  customer?: Customer
}

/** Dato/tid kl. 08:00 lokal tid om `days` dager. */
export function morningInDays(days: number, now = new Date()): string {
  const d = new Date(now)
  d.setDate(d.getDate() + days)
  d.setHours(8, 0, 0, 0)
  return d.toISOString()
}

export async function addReminder(db: JobbsmartDb, input: ReminderInput): Promise<Reminder> {
  if (Number.isNaN(Date.parse(input.dueAt))) throw new AppError('invalid_input', 'Velg dato for påminnelsen.')
  let customerId = input.customerId
  if (input.jobId && !customerId) customerId = (await db.jobs.get(input.jobId))?.customerId
  const r: Reminder = {
    ...newRowBase(),
    type: input.type,
    dueAt: new Date(input.dueAt).toISOString(),
    note: input.note?.trim() || undefined,
    jobId: input.jobId,
    customerId,
  }
  await db.reminders.add(r)
  return r
}

export async function completeReminder(db: JobbsmartDb, id: Id, done = true): Promise<void> {
  const now = new Date().toISOString()
  await db.reminders.update(id, { doneAt: done ? now : undefined, updatedAt: now })
}

/** Utsetter `days` dager. Forfalte og dagens flyttes til samme klokkeslett `days` dager fra i dag. */
export async function snoozeReminder(db: JobbsmartDb, id: Id, days = 1, now = new Date()): Promise<void> {
  const r = await db.reminders.get(id)
  if (!r) throw new AppError('not_found', 'Fant ikke påminnelsen.')
  const due = new Date(r.dueAt)
  const next = reminderGroup(r, now) === 'later' ? new Date(due) : new Date(now)
  next.setHours(due.getHours(), due.getMinutes(), 0, 0)
  next.setDate(next.getDate() + days)
  await db.reminders.update(id, { dueAt: next.toISOString(), updatedAt: now.toISOString() })
}

export async function removeReminder(db: JobbsmartDb, id: Id): Promise<void> {
  await db.reminders.delete(id)
}

export interface ReminderFilter {
  open?: boolean
  jobId?: Id
}

/** Påminnelser med jobb og kunde, tidligst først. */
export async function listReminders(db: JobbsmartDb, filter: ReminderFilter = {}): Promise<ReminderWithJob[]> {
  let list = filter.jobId
    ? await db.reminders.where('jobId').equals(filter.jobId).toArray()
    : await db.reminders.orderBy('dueAt').toArray()
  if (filter.open) list = list.filter((r) => !r.doneAt)
  const jobs = new Map((await db.jobs.bulkGet([...new Set(list.map((r) => r.jobId).filter(Boolean) as Id[])])).filter(Boolean).map((j) => [j!.id, j!]))
  const custIds = [...new Set(list.map((r) => r.customerId ?? jobs.get(r.jobId ?? '')?.customerId).filter(Boolean) as Id[])]
  const customers = new Map((await db.customers.bulkGet(custIds)).filter(Boolean).map((c) => [c!.id, c!]))
  return list
    .map((r) => {
      const job = r.jobId ? jobs.get(r.jobId) : undefined
      return { ...r, job, customer: customers.get(r.customerId ?? job?.customerId ?? '') }
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
}

export type ReminderGroup = 'overdue' | 'today' | 'later'

export function reminderGroup(r: Reminder, now = new Date()): ReminderGroup {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  const due = Date.parse(r.dueAt)
  if (due < start.getTime()) return 'overdue'
  if (due < end.getTime()) return 'today'
  return 'later'
}

// ---------------------------------------------------------------------------
// Automatiske påminnelser. Kalles inne i transaksjonene som endrer jobb, tilbud
// og faktura, så tabellene reminders og companySettings må være med i dem.
// ---------------------------------------------------------------------------

/** Legger til en påminnelse for jobben hvis det ikke allerede finnes en åpen av samme type. */
export async function autoReminder(db: JobbsmartDb, jobId: Id, type: ReminderType, days: number, note?: string): Promise<void> {
  const open = await db.reminders.where('jobId').equals(jobId).filter((r) => r.type === type && !r.doneAt).count()
  if (open > 0) return
  const job = await db.jobs.get(jobId)
  await db.reminders.add({
    ...newRowBase(),
    jobId,
    customerId: job?.customerId,
    type,
    dueAt: days === 0 ? new Date().toISOString() : morningInDays(days),
    note,
  })
}

/** Markerer åpne påminnelser av gitte typer på jobben som utført (handlingen er gjort). */
export async function completeAuto(db: JobbsmartDb, jobId: Id, types?: ReminderType[]): Promise<void> {
  const now = new Date().toISOString()
  const open = await db.reminders.where('jobId').equals(jobId).filter((r) => !r.doneAt && (!types || types.includes(r.type))).toArray()
  await Promise.all(open.map((r) => db.reminders.update(r.id, { doneAt: now, updatedAt: now })))
}

/** Lager «Purre betaling» for sendte, ubetalte fakturaer som har passert forfall. */
export async function syncOverdueInvoiceReminders(db: JobbsmartDb, today = todayIso()): Promise<number> {
  let added = 0
  await db.transaction('rw', db.invoices, db.reminders, db.jobs, async () => {
    const overdue = await db.invoices.where('dueDate').below(today).filter((i) => !!i.sentAt && !i.paidAt && !i.cancelledAt).toArray()
    for (const inv of overdue) {
      const before = await db.reminders.where('jobId').equals(inv.jobId).filter((r) => r.type === 'payment_reminder' && !r.doneAt).count()
      if (before === 0) {
        await autoReminder(db, inv.jobId, 'payment_reminder', 0, `Faktura nr. ${inv.invoiceNumber} forfalt`)
        added++
      }
    }
  })
  return added
}
