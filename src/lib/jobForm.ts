import type { JobInput } from '../data/repositories/jobs'
import { AppError } from '../data/errors'
import type { Job } from '../data/types'
import { parseNokToOre } from './format'

/** Skjemafelter for en jobb. Pris skrives i kroner som tekst og gjøres om til øre ved lagring. */
export interface JobForm {
  title: string
  description: string
  street: string
  postalCode: string
  city: string
  price: string
  hours: string
  notes: string
}

export function emptyJobForm(): JobForm {
  return { title: '', description: '', street: '', postalCode: '', city: '', price: '', hours: '', notes: '' }
}

export function jobToForm(j: Job): JobForm {
  return {
    title: j.title,
    description: j.description ?? '',
    street: j.street ?? '',
    postalCode: j.postalCode ?? '',
    city: j.city ?? '',
    price: j.estimatedPriceOre !== undefined ? String(j.estimatedPriceOre / 100).replace('.', ',') : '',
    hours: j.estimatedHours !== undefined ? String(j.estimatedHours).replace('.', ',') : '',
    notes: j.notes ?? '',
  }
}

export function formToJobInput(f: JobForm): JobInput {
  let estimatedPriceOre: number | undefined
  if (f.price.trim()) {
    const ore = parseNokToOre(f.price)
    if (ore === null) throw new AppError('invalid_input', 'Estimert pris må være et tall, f.eks. 12500 eller 12 500,50.')
    estimatedPriceOre = ore
  }
  let estimatedHours: number | undefined
  if (f.hours.trim()) {
    estimatedHours = Number(f.hours.replace(',', '.').trim())
    if (Number.isNaN(estimatedHours)) throw new AppError('invalid_input', 'Estimert timer må være et tall.')
  }
  return {
    title: f.title,
    description: f.description,
    street: f.street,
    postalCode: f.postalCode,
    city: f.city,
    estimatedPriceOre,
    estimatedHours,
    notes: f.notes,
  }
}
