import { createHmac, timingSafeEqual } from 'node:crypto'

// Private fixture protocol only. No Next route or production provider credentials.
export function verifyFixture(raw: Buffer, signature: string, key: Buffer) {
  if (key.length < 32 || raw.length > 2048 || !/^[a-f0-9]{64}$/.test(signature))
    throw Error('INVALID')
  const expected = createHmac('sha256', key).update(raw).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) throw Error('SIGNATURE')
  const event = JSON.parse(raw.toString('utf8'))
  if (event?.mode !== 'synthetic' || !Number.isSafeInteger(event.amount) || event.amount <= 0)
    throw Error('INVALID')
  return event
}
