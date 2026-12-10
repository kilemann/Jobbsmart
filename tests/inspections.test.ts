import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { JobbsmartDb } from '../src/data/db'
import { addImage, listImages } from '../src/data/repositories/images'
import {
  addInspection,
  currentInspectionId,
  markInspectionDone,
  removeInspection,
  upcomingInspections,
} from '../src/data/repositories/inspections'
import { createJob, setJobStatus } from '../src/data/repositories/jobs'

let n = 0
const dbs: JobbsmartDb[] = []
async function setup() {
  const db = new JobbsmartDb(`test-insp-${n++}`)
  dbs.push(db)
  const job = await createJob(db, { title: 'Nytt bad', newCustomer: { name: 'Kari' } })
  return { db, job }
}
afterEach(() => dbs.splice(0).forEach((d) => d.close()))
const blob = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' })
const tomorrow = () => new Date(Date.now() + 864e5).toISOString()

describe('befaring', () => {
  it('flytter status til avtalt og utført', async () => {
    const { db, job } = await setup()
    const insp = await addInspection(db, job.id, { scheduledAt: tomorrow(), notes: ' Måle opp ' })
    expect(insp.notes).toBe('Måle opp')
    expect((await db.jobs.get(job.id))?.status).toBe('inspection_scheduled')
    await markInspectionDone(db, insp.id)
    expect((await db.jobs.get(job.id))?.status).toBe('inspection_done')
    expect((await db.inspections.get(insp.id))?.doneAt).toBeTruthy()
  })

  it('setter ikke jobben tilbake når den har kommet lenger', async () => {
    const { db, job } = await setup()
    await setJobStatus(db, job.id, 'in_progress')
    const insp = await addInspection(db, job.id, { scheduledAt: tomorrow() })
    await markInspectionDone(db, insp.id)
    expect((await db.jobs.get(job.id))?.status).toBe('in_progress')
  })

  it('befaring uten dato endrer ikke status', async () => {
    const { db, job } = await setup()
    await addInspection(db, job.id, { notes: 'Ring først' })
    expect((await db.jobs.get(job.id))?.status).toBe('new_request')
  })

  it('fester bilder til åpen befaring og beholder dem når befaringen slettes', async () => {
    const { db, job } = await setup()
    const insp = await addInspection(db, job.id, { scheduledAt: tomorrow() })
    const inspectionId = await currentInspectionId(db, job.id)
    expect(inspectionId).toBe(insp.id)
    await addImage(db, { jobId: job.id, inspectionId, image: blob(), thumb: blob() })
    await removeInspection(db, insp.id)
    const imgs = await listImages(db, job.id)
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.inspectionId).toBeUndefined()
  })

  it('viser kommende befaringer med jobbtittel og kunde', async () => {
    const { db, job } = await setup()
    await addInspection(db, job.id, { scheduledAt: tomorrow() })
    const up = await upcomingInspections(db)
    expect(up[0]).toMatchObject({ jobTitle: 'Nytt bad', customerName: 'Kari' })
  })
})
