import { describe, expect, it } from 'vitest'
import { decodeCode, encodeCode, MessageAssembler, toMessages } from './pairing'

describe('pairing codes', () => {
  it('round-trips a session description', async () => {
    const sdp = 'v=0\r\n' + 'a=candidate:1 1 udp 2113937151 abc.local 5000 typ host\r\n'.repeat(20)
    const code = await encodeCode({ type: 'offer', sdp })
    expect(code.startsWith('PIN1.')).toBe(true)
    expect(code).toMatch(/^[\w.-]+$/)
    expect(await decodeCode(`  ${code.slice(0, 10)}\n${code.slice(10)} `)).toEqual({ type: 'offer', sdp })
  })

  it('rejects text that is not a code', async () => {
    await expect(decodeCode('hello')).rejects.toThrow('not a pairing code')
    await expect(decodeCode('PIN1.AAAA')).rejects.toThrow('not a valid')
  })
})

describe('message chunking', () => {
  it('reassembles a large backup and then accepts the next one', () => {
    const text = 'x'.repeat(40_000) + 'end'
    const a = new MessageAssembler()
    const results = [...toMessages(text), ...toMessages('second')].map((m) => a.push(m))
    expect(results.filter((r) => r !== null)).toEqual([text, 'second'])
  })

  it('handles an empty backup and rejects stray data', () => {
    const a = new MessageAssembler()
    expect(toMessages('').map((m) => a.push(m)).pop()).toBe('')
    expect(() => new MessageAssembler().push('junk')).toThrow()
  })
})
