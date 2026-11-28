// The lock hides the UI from onlookers. Data in IndexedDB is not encrypted.
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const rand = (n) => crypto.getRandomValues(new Uint8Array(n))

export async function hashPin(pin, salt = b64(rand(16))) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 150000 }, key, 256)
  return { hash: b64(bits), salt }
}

export async function verifyPin(pin, { hash, salt }) {
  return (await hashPin(pin, salt)).hash === hash
}

export async function faceIdAvailable() {
  try {
    return !!(await globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export async function registerFaceId() {
  const cred = await navigator.credentials.create({
    publicKey: {
      rp: { name: 'Spendly' },
      user: { id: rand(16), name: 'Spendly', displayName: 'Spendly' },
      challenge: rand(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000,
    },
  })
  return b64(cred.rawId)
}

// No server: a successful user-verified assertion is treated as unlock.
export async function unlockWithFaceId(credentialId) {
  try {
    const res = await navigator.credentials.get({
      publicKey: { challenge: rand(32), allowCredentials: [{ id: unb64(credentialId), type: 'public-key' }], userVerification: 'required', timeout: 60000 },
    })
    return !!res
  } catch {
    return false
  }
}

// 5 free wrong attempts, then 30s doubling per extra failure, capped at 15 minutes.
export const lockoutMs = (fails) => (fails < 5 ? 0 : Math.min(30000 * 2 ** (fails - 5), 15 * 60000))

// Relock only if the app was away at least the grace period (seconds).
export const shouldRelock = (hiddenAt, now, graceSec) => hiddenAt != null && now - hiddenAt >= graceSec * 1000
