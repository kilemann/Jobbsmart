import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import { countDueReminders, getDashboardCards } from '../src/data/repositories/dashboard'
import { addTestData, clearAllData } from '../src/data/repositories/testdata'

describe('dashboard', () => {
  it('teller jobber per kort og hopper over avlyste', async () => {
    const db = new JobbsmartDb('test-dashboard')
    await addTestData(db)
    const cards = await getDashboardCards(db)
    const byKey = Object.fromEntries(cards.map((c) => [c.key, c.count]))
    expect(byKey).toEqual({ new: 1, inspections: 2, quotes: 1, active: 2, ready: 1, invoiced: 1, paid: 1 })
    expect(await countDueReminders(db)).toBe(1)
    await clearAllData(db)
    expect(await db.jobs.count()).toBe(0)
    db.close()
  })
})
