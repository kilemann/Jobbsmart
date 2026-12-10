import type { JobbsmartDb } from '../db'
import type { JobStatus } from '../types'

export interface DashboardCard {
  key: string
  label: string
  statuses: JobStatus[]
  count: number
}

/** Hvilke statuser som telles på hvert nøkkeltallskort. Avlyste jobber telles ikke. */
export const DASHBOARD_GROUPS: Omit<DashboardCard, 'count'>[] = [
  { key: 'new', label: 'Nye forespørsler', statuses: ['new_request'] },
  { key: 'inspections', label: 'Befaringer', statuses: ['inspection_scheduled', 'inspection_done'] },
  { key: 'quotes', label: 'Tilbud sendt', statuses: ['quote_sent'] },
  { key: 'active', label: 'Aktive jobber', statuses: ['quote_accepted', 'in_progress'] },
  { key: 'ready', label: 'Klar til fakturering', statuses: ['completed'] },
  { key: 'invoiced', label: 'Fakturert', statuses: ['invoiced'] },
  { key: 'paid', label: 'Betalt', statuses: ['paid'] },
]

export async function getDashboardCards(db: JobbsmartDb): Promise<DashboardCard[]> {
  return Promise.all(
    DASHBOARD_GROUPS.map(async (g) => ({
      ...g,
      count: await db.jobs.where('status').anyOf(g.statuses).count(),
    })),
  )
}

/** Antall åpne påminnelser som forfaller i dag eller er forfalt. */
export async function countDueReminders(db: JobbsmartDb, now = new Date()): Promise<number> {
  const endOfDay = new Date(now)
  endOfDay.setHours(23, 59, 59, 999)
  return db.reminders
    .where('dueAt')
    .belowOrEqual(endOfDay.toISOString())
    .filter((r) => !r.doneAt)
    .count()
}
