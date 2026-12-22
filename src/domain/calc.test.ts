import { describe, expect, it } from 'vitest'
import { evaluate, keypadKey, press } from './calc'

describe('calculator', () => {
  it('respects operator precedence', () => {
    expect(evaluate('2+3×4')).toBe(14)
    expect(evaluate('100−20÷4')).toBe(95)
  })

  it('rounds to cents and rejects incomplete or invalid input', () => {
    expect(evaluate('10÷3')).toBe(3.33)
    expect(evaluate('5+')).toBeNull()
    expect(evaluate('5÷0')).toBeNull()
    expect(evaluate('')).toBeNull()
  })

  it('maps physical keys to keypad keys', () => {
    expect(['7', '*', '/', '-', ',', 'Backspace'].map(keypadKey)).toEqual(['7', '×', '÷', '−', '.', '⌫'])
    expect(keypadKey('Tab')).toBeNull()
    expect(keypadKey('a')).toBeNull()
  })

  it('handles keypad presses', () => {
    let s = ''
    for (const k of ['1', '2', '.', '5', '+', '+', '7', '.', '.']) s = press(s, k)
    expect(s).toBe('12.5+7.')
    expect(press(s, '=')).toBe('19.5')
    expect(press('3×', '+')).toBe('3+')
    expect(press('1+', '.')).toBe('1+0.')
    expect(press('12', '⌫')).toBe('1')
  })
})
