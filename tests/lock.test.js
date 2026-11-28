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
