import { describe, expect, it } from 'vitest'
import { resolveMode, toColorId, toModeId } from './theme'

describe('theme', () => {
  it('follows the phone unless one is picked, and ignores unknown stored values', () => {
    expect(resolveMode(toModeId(null), true)).toBe('dark')
    expect(resolveMode(toModeId('removed-mode'), false)).toBe('light')
    expect(resolveMode(toModeId('light'), true)).toBe('light')
    expect(toColorId('removed-colour')).toBe('ube')
    expect(toColorId('green')).toBe('green')
  })
})
