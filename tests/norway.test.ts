import { describe, expect, it } from 'vitest'
import {
  addDays,
  formatAccountNumber,
  isValidAccountNumber,
  isValidOrgNr,
  kidFromInvoiceNumber,
  mod10CheckDigit,
  vatAmounts,
} from '../src/lib/norway'

describe('norske kontrollsifre', () => {
  it('MOD10 gir riktig kontrollsiffer (Luhn-eksempel 7992739871 → 3)', () => {
    expect(mod10CheckDigit('7992739871')).toBe(3)
    expect(kidFromInvoiceNumber(1)).toBe('0000018')
    expect(kidFromInvoiceNumber(1234)).toMatch(/^001234\d$/)
  })

  it('godtar gyldige og avviser ugyldige konto- og org.nr', () => {
    expect(isValidAccountNumber('8601 11 17947')).toBe(true)
    expect(isValidAccountNumber('86011117948')).toBe(false)
    expect(isValidAccountNumber('1234')).toBe(false)
    expect(isValidOrgNr('974 760 673')).toBe(true)
    expect(isValidOrgNr('974760674')).toBe(false)
    expect(formatAccountNumber('86011117947')).toBe('8601 11 17947')
  })
})

describe('MVA og datoer', () => {
  it('regner 25 % MVA i hele øre', () => {
    expect(vatAmounts(1_000_000, 25)).toEqual({ exclVatOre: 1_000_000, vatOre: 250_000, totalOre: 1_250_000 })
    expect(vatAmounts(333, 25).vatOre).toBe(83)
    expect(vatAmounts(50000, 0).totalOre).toBe(50000)
  })

  it('legger til dager over månedsskifte', () => {
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08')
  })
})
