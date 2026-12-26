import { describe, expect, it } from 'vitest'
import { createBoop } from '../src/boop'

describe('boop', () => {
  it('blinks, pays off with a heart, then clears', () => {
    expect(createBoop().press(1000)).toEqual([
      { at: 0, reaction: 'blink' },
      { at: 110, reaction: 'heart' },
      { at: 620, reaction: null },
    ])
  })

  it('cycles the payoff through heart, sparkle, delighted', () => {
    const boop = createBoop()
    const payoffs = [0, 2000, 4000, 6000].map((now) => boop.press(now)[1].reaction)
    expect(payoffs).toEqual(['heart', 'sparkle', 'delighted', 'heart'])
  })

  it('goes dizzy on the fourth press inside the window', () => {
    const boop = createBoop()
    boop.press(0)
    boop.press(300)
    boop.press(600)
    expect(boop.press(900)).toEqual([
      { at: 0, reaction: 'dizzy' },
      { at: 1200, reaction: null },
    ])
  })

  it('starts counting again after going dizzy', () => {
    const boop = createBoop()
    for (const now of [0, 300, 600, 900]) boop.press(now)
    expect(boop.press(1000)[0].reaction).toBe('blink')
  })

  it('does not go dizzy when presses are slow', () => {
    const boop = createBoop()
    const firsts = [0, 1600, 3200, 4800].map((now) => boop.press(now)[0].reaction)
    expect(firsts).toEqual(['blink', 'blink', 'blink', 'blink'])
  })
})
