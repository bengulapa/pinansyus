import { describe, expect, it } from 'vitest'
import { shareFile, textFile } from './share'

const file = textFile('backup', '{}')
const rejecting = (name: string) => ({ share: () => Promise.reject(Object.assign(new Error(), { name })) })

describe('shareFile', () => {
  it('tells a cancelled share apart from one the browser refused', async () => {
    expect(await shareFile({ share: () => Promise.resolve() }, file)).toBe('shared')
    expect(await shareFile(rejecting('AbortError'), file)).toBe('cancelled')
    expect(await shareFile(rejecting('NotAllowedError'), file)).toBe('unavailable')
  })
})
