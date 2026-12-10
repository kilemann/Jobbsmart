import { describe, expect, it } from 'vitest'
import { formatNok, parseNokToOre } from '../src/lib/format'

describe('formatNok', () => {
  it('viser øre som kroner med norsk tallformat', () => {
    expect(formatNok(123450)).toBe('1 234,50 kr')
    expect(formatNok(0)).toBe('0,00 kr')
  })
})

describe('parseNokToOre', () => {
  it('tolker norske og engelske desimaler', () => {
    expect(parseNokToOre('1 234,5')).toBe(123450)
    expect(parseNokToOre('99.99')).toBe(9999)
    expect(parseNokToOre('2500 kr')).toBe(250000)
  })
  it('avviser ugyldige tall', () => {
    expect(parseNokToOre('abc')).toBeNull()
    expect(parseNokToOre('1,234')).toBeNull()
  })
})
