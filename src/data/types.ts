/**
 * Datamodell for Jobbsmart. Feltene skrives i camelCase i koden;
 * designdokumentet bruker snake_case for de samme feltene.
 * Beløp er heltall i øre, datoer og tidspunkt er ISO 8601-strenger.
 */

export type Id = string

export interface BaseRow {
  id: Id
  createdAt: string
  updatedAt: string
}

export const JOB_STATUSES = [
  'new_request',
  'inspection_scheduled',
  'inspection_done',
  'quote_sent',
  'quote_accepted',
  'in_progress',
  'completed',
  'invoiced',
  'paid',
  'cancelled',
] as const

export type JobStatus = (typeof JOB_STATUSES)[number]

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  new_request: 'Ny forespørsel',
  inspection_scheduled: 'Befaring avtalt',
  inspection_done: 'Befaring utført',
  quote_sent: 'Tilbud sendt',
  quote_accepted: 'Tilbud godkjent',
  in_progress: 'Pågående',
  completed: 'Ferdig',
  invoiced: 'Fakturert',
  paid: 'Betalt',
  cancelled: 'Avlyst/tapt',
}

export interface CompanySettings extends BaseRow {
  companyName: string
  orgNr?: string
  vatRegistered: boolean
  accountNumber?: string
  street?: string
  postalCode?: string
  city?: string
  phone?: string
  email?: string
  nextInvoiceNumber: number
  paymentTermsDays: number
  /** Dager fra utført befaring til påminnelse «Send tilbud» (standard 2). */
  quoteReminderDays?: number
  /** Dager fra tilbud sendt til påminnelse «Ring kunde» (standard 5). */
  followUpDays?: number
  logo?: Blob
}

export interface Customer extends BaseRow {
  name: string
  phone?: string
  email?: string
  street?: string
  postalCode?: string
  city?: string
  orgNr?: string
  notes?: string
}

export interface Job extends BaseRow {
  customerId: Id
  title: string
  description?: string
  street?: string
  postalCode?: string
  city?: string
  status: JobStatus
  estimatedPriceOre?: number
  estimatedHours?: number
  notes?: string
  cancelReason?: string
  completedAt?: string
}

export interface Inspection extends BaseRow {
  jobId: Id
  scheduledAt?: string
  doneAt?: string
  notes?: string
}

export interface JobImage extends BaseRow {
  jobId: Id
  inspectionId?: Id
  image: Blob
  thumb: Blob
  caption?: string
  takenAt: string
}

export interface Quote extends BaseRow {
  jobId: Id
  amountExclVatOre: number
  vatRate: number
  estimatedHours?: number
  validUntil?: string
  sentAt?: string
  acceptedAt?: string
  rejectedAt?: string
  notes?: string
}

export interface Invoice extends BaseRow {
  jobId: Id
  invoiceNumber: number
  kid: string
  issueDate: string
  dueDate: string
  amountExclVatOre: number
  vatRate: number
  sentAt?: string
  paidAt?: string
  cancelledAt?: string
}

export const REMINDER_TYPES = ['call_customer', 'send_quote', 'send_invoice', 'payment_reminder', 'other'] as const
export type ReminderType = (typeof REMINDER_TYPES)[number]

export const REMINDER_TYPE_LABEL: Record<ReminderType, string> = {
  call_customer: 'Ring kunde',
  send_quote: 'Send tilbud',
  send_invoice: 'Send faktura',
  payment_reminder: 'Purre betaling',
  other: 'Annet',
}

export interface Reminder extends BaseRow {
  jobId?: Id
  customerId?: Id
  type: ReminderType
  dueAt: string
  note?: string
  doneAt?: string
}
