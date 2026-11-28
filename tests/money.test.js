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

import { reformatAmountInput, groupDigits } from '../src/lib/money.js'

const fakeInput = (value, caret) => ({ value, selectionStart: caret, setSelectionRange(a) { this.selectionStart = a } })

test('groupDigits', () => {
  expect(groupDigits(1250000)).toBe('1.250.000')
  expect(groupDigits(0)).toBe('')
})

test('reformatAmountInput keeps the caret after the same digit', () => {
  // user typed "5" after "1" in "1.000.000" -> "15.000.000" (caret was after the 5, position 2)
  const el = fakeInput('15.000.000', 2)
  expect(reformatAmountInput(el)).toBe(15000000)
  expect(el.value).toBe('15.000.000')
  expect(el.selectionStart).toBe(2)
  // inserting a digit that adds a group separator: "999.999" + "1" at the start -> "1999.999"
  const el2 = fakeInput('1999.999', 1)
  expect(reformatAmountInput(el2)).toBe(1999999)
  expect(el2.value).toBe('1.999.999')
  expect(el2.selectionStart).toBe(1)
  // typing at the end stays at the end
  const el3 = fakeInput('1.2345', 6)
  reformatAmountInput(el3)
  expect(el3.value).toBe('12.345')
  expect(el3.selectionStart).toBe(6)
  // clearing
  const el4 = fakeInput('', 0)
  expect(reformatAmountInput(el4)).toBe(0)
  expect(el4.value).toBe('')
})
