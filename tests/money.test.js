import { expect, test } from 'vitest'
import { formatVND, shortVND, parseAmount } from '../src/lib/money.js'

test('formatVND', () => {
  expect(formatVND(1250000)).toBe('1.250.000 ₫')
  expect(formatVND(-350000)).toBe('-350.000 ₫')
  expect(formatVND(0)).toBe('0 ₫')
  expect(formatVND(999)).toBe('999 ₫')
})

test('shortVND', () => {
  expect(shortVND(1200000)).toBe('1,2tr')
  expect(shortVND(5000000)).toBe('5tr')
  expect(shortVND(350000)).toBe('350k')
  expect(shortVND(1500000000)).toBe('1,5tỷ')
  expect(shortVND(999)).toBe('999')
})

test('parseAmount handles messy input', () => {
  expect(parseAmount('1.250.000')).toBe(1250000)
  expect(parseAmount('1 250 000đ')).toBe(1250000)
  expect(parseAmount('')).toBe(0)
  expect(parseAmount('abc')).toBe(0)
  expect(parseAmount('9999999999999999')).toBe(999999999999)
})
