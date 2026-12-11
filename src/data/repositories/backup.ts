import type { JobbsmartDb } from '../db'
import { AppError } from '../errors'

/**
 * Backup til én JSON-fil. Bilder (Blob) gjøres om til base64 slik at alt ligger i samme fil.
 * Formatet har versjonsnummer, så eldre backuper kan leses av nyere versjoner av appen.
 */
export const BACKUP_FORMAT = 'jobbsmart-backup'
export const BACKUP_VERSION = 1
const LAST_BACKUP_KEY = 'jobbsmart.lastBackupAt'

interface EncodedBlob {
  __blob: string
  type: string
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  version: number
  appVersion: string
  createdAt: string
  tables: Record<string, unknown[]>
}

export async function blobToBase64(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function base64ToBlob(s: string, type: string): Blob {
  const bin = atob(s)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

async function encodeRow(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Blob ? ({ __blob: await blobToBase64(v), type: v.type } satisfies EncodedBlob) : v
  }
  return out
}

function decodeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    const e = v as EncodedBlob | null
    out[k] = e && typeof e === 'object' && typeof e.__blob === 'string' ? base64ToBlob(e.__blob, e.type) : v
  }
  return out
}

export async function createBackup(db: JobbsmartDb, appVersion: string): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  for (const t of db.tables) {
    const rows = (await t.toArray()) as Record<string, unknown>[]
    tables[t.name] = await Promise.all(rows.map(encodeRow))
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, appVersion, createdAt: new Date().toISOString(), tables }
}

export function parseBackup(text: string): BackupFile {
  let data: BackupFile
  try {
    data = JSON.parse(text) as BackupFile
  } catch {
    throw new AppError('invalid_backup', 'Filen er ikke en gyldig backup.')
  }
  if (data?.format !== BACKUP_FORMAT || typeof data.tables !== 'object') {
    throw new AppError('invalid_backup', 'Filen er ikke en Jobbsmart-backup.')
  }
  if (data.version > BACKUP_VERSION) {
    throw new AppError('invalid_backup', 'Backupen er laget av en nyere versjon av appen. Oppdater appen først.')
  }
  return data
}

/** Erstatter ALLE data med innholdet i backupen. */
export async function restoreBackup(db: JobbsmartDb, backup: BackupFile): Promise<number> {
  let count = 0
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear()
      const rows = (backup.tables[t.name] ?? []) as Record<string, unknown>[]
      if (rows.length) await t.bulkAdd(rows.map(decodeRow))
      count += rows.length
    }
  })
  return count
}

export function backupFileName(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `jobbsmart-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`
}

export function getLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY)
  } catch {
    return null
  }
}

export function setLastBackupAt(iso = new Date().toISOString()): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, iso)
  } catch {
    /* ignorer */
  }
}

/** Sant når det finnes data og siste backup er eldre enn `days` dager (eller mangler). */
export async function backupIsDue(db: JobbsmartDb, days = 7): Promise<boolean> {
  if ((await db.jobs.count()) + (await db.customers.count()) === 0) return false
  const last = getLastBackupAt()
  return !last || Date.now() - Date.parse(last) > days * 864e5
}
