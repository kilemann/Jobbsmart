/** Feil fra datalaget. Koden oversettes til norsk tekst i skjermene. */
export type AppErrorCode =
  | 'not_found'
  | 'invalid_input'
  | 'invalid_status_transition'
  | 'customer_has_jobs'
  | 'invalid_backup'

export class AppError extends Error {
  constructor(
    public code: AppErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'JobbsmartError'
  }
}

export function errorText(e: unknown): string {
  if (e instanceof AppError) return e.message
  if (e instanceof Error) return `Noe gikk galt: ${e.message}`
  return 'Noe gikk galt.'
}
