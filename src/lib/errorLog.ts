/**
 * Enkel feillogg for diagnosesiden. Mobilnettleseren har ingen konsoll,
 * så de siste feilene lagres lokalt og kan leses i appen.
 */
export interface LoggedError {
  at: string
  message: string
  source?: string
}

const KEY = 'jobbsmart.errors'
const MAX = 30

export function readErrors(): LoggedError[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as LoggedError[]
  } catch {
    return []
  }
}

export function logError(message: string, source?: string): void {
  try {
    const list = [{ at: new Date().toISOString(), message, source }, ...readErrors()].slice(0, MAX)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // lagring kan være utilgjengelig; feilen skal aldri stoppe appen
  }
}

export function clearErrors(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignorer */
  }
}

export function installGlobalErrorHandlers(): void {
  window.addEventListener('error', (e) => logError(e.message, `${e.filename}:${e.lineno}`))
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as unknown
    logError(r instanceof Error ? r.message : String(r), 'promise')
  })
}
