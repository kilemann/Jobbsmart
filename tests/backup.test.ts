import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { JobbsmartDb, newRowBase } from '../src/data/db'
import { createBackup, parseBackup, restoreBackup } from '../src/data/repositories/backup'
import { addTestData } from '../src/data/repositories/testdata'

describe('backup', () => {
  it('tar med alle tabeller og bilder, og gjenoppretter dem likt', async () => {
    const a = new JobbsmartDb('test-backup-a')
    await addTestData(a)
    const job = (await a.jobs.toArray())[0]!
    const bytes = new Uint8Array([1, 2, 3, 250])
    await a.jobImages.add({
      ...newRowBase(),
      jobId: job.id,
      image: new Blob([bytes], { type: 'image/jpeg' }),
      thumb: new Blob([bytes], { type: 'image/jpeg' }),
      takenAt: new Date().toISOString(),
    })

    const text = JSON.stringify(await createBackup(a, '0.2.0'))
    const b = new JobbsmartDb('test-backup-b')
    await b.customers.add({ ...newRowBase(), name: 'Skal bort' })
    await restoreBackup(b, parseBackup(text))

    expect(await b.jobs.count()).toBe(await a.jobs.count())
    expect((await b.customers.where('name').equals('Skal bort').count())).toBe(0)
    const img = (await b.jobImages.toArray())[0]!
    expect(new Uint8Array(await img.image.arrayBuffer())).toEqual(bytes)
    expect(img.image.type).toBe('image/jpeg')
    a.close()
    b.close()
  })

  it('avviser filer som ikke er en Jobbsmart-backup', () => {
    expect(() => parseBackup('{"foo":1}')).toThrow('Jobbsmart')
    expect(() => parseBackup('ikke json')).toThrow('gyldig')
    expect(() => parseBackup('{"format":"jobbsmart-backup","version":99,"tables":{}}')).toThrow('nyere')
  })
})
