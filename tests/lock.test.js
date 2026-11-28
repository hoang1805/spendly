import { expect, test } from 'vitest'
import { hashPin, verifyPin, faceIdAvailable } from '../src/lib/lock.js'

test('verifyPin accepts the right PIN and rejects a wrong one', async () => {
  const h = await hashPin('1234')
  expect(await verifyPin('1234', h)).toBe(true)
  expect(await verifyPin('1235', h)).toBe(false)
  expect(await verifyPin('12345', h)).toBe(false)
})

test('same PIN hashed twice gets different salt and hash', async () => {
  const a = await hashPin('0000'), b = await hashPin('0000')
  expect(a.salt).not.toBe(b.salt)
  expect(a.hash).not.toBe(b.hash)
  expect(await hashPin('0000', a.salt)).toEqual(a)
})

test('faceIdAvailable is false without WebAuthn and does not throw', async () => {
  expect(await faceIdAvailable()).toBe(false)
})

import { lockoutMs } from '../src/lib/lock.js'

test('lockoutMs: free tries, then 30s doubling, capped at 15 minutes', () => {
  expect(lockoutMs(4)).toBe(0)
  expect(lockoutMs(5)).toBe(30000)
  expect(lockoutMs(6)).toBe(60000)
  expect(lockoutMs(20)).toBe(15 * 60000)
})

import { shouldRelock } from '../src/lib/lock.js'

test('shouldRelock respects the grace period', () => {
  expect(shouldRelock(1000, 1000, 0)).toBe(true)
  expect(shouldRelock(0, 59000, 60)).toBe(false)
  expect(shouldRelock(0, 60000, 60)).toBe(true)
  expect(shouldRelock(null, 5000, 60)).toBe(false)
})
