import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Customer, Id } from '../types'

export type CustomerInput = Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>

function clean(input: CustomerInput): CustomerInput {
  const name = input.name?.trim()
  if (!name) throw new AppError('invalid_input', 'Kunden må ha et navn.')
  const out: CustomerInput = { name }
  for (const k of ['phone', 'email', 'street', 'postalCode', 'city', 'orgNr', 'notes'] as const) {
    const v = input[k]?.trim()
    if (v) out[k] = v
  }
  return out
}

function matches(c: Customer, q: string): boolean {
  return [c.name, c.phone, c.email, c.street, c.city, c.postalCode]
    .filter(Boolean)
    .some((v) => v!.toLowerCase().includes(q))
}

export async function listCustomers(db: JobbsmartDb, search = ''): Promise<Customer[]> {
  const q = search.trim().toLowerCase()
  // Norsk sortering (Æ, Ø, Å sist, uavhengig av store/små bokstaver)
  const all = (await db.customers.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'nb'))
  return q ? all.filter((c) => matches(c, q)) : all
}

export async function getCustomer(db: JobbsmartDb, id: Id): Promise<Customer> {
  const c = await db.customers.get(id)
  if (!c) throw new AppError('not_found', 'Fant ikke kunden.')
  return c
}

export async function createCustomer(db: JobbsmartDb, input: CustomerInput): Promise<Customer> {
  const c: Customer = { ...newRowBase(), ...clean(input) }
  await db.customers.add(c)
  return c
}

export async function updateCustomer(db: JobbsmartDb, id: Id, input: CustomerInput): Promise<Customer> {
  const old = await getCustomer(db, id)
  const c: Customer = { id, createdAt: old.createdAt, updatedAt: new Date().toISOString(), ...clean(input) }
  await db.customers.put(c)
  return c
}

export async function removeCustomer(db: JobbsmartDb, id: Id): Promise<void> {
  const jobs = await db.jobs.where('customerId').equals(id).count()
  if (jobs > 0) throw new AppError('customer_has_jobs', `Kunden har ${jobs} jobb(er) og kan ikke slettes.`)
  await db.customers.delete(id)
}
