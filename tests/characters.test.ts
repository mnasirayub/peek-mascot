import { describe, expect, it } from 'vitest'
import { characterNames, getCharacter, registerCharacter, renderSvg } from '../src/characters'

const BUILT_IN = ['tv', 'fox', 'cat', 'bear', 'panda', 'bunny', 'frog', 'koala', 'robot', 'mouse', 'penguin', 'hamster', 'owl', 'tiger', 'pig', 'chick']
const PARTS = ['body', 'ears', 'head', 'face', 'pupil', 'fx', 'eo', 'ec', 'ez', 'mn', 'mh', 'mo', 'heart', 'spark', 'zzz']

describe('character registry', () => {
  it('ships sixteen built-in characters, tv first', () => {
    expect(characterNames()[0]).toBe('tv')
    expect(characterNames()).toEqual(expect.arrayContaining(BUILT_IN))
  })

  it('falls back to the tv for an unknown or missing name', () => {
    expect(getCharacter('no-such-thing')).toBe(getCharacter('tv'))
    expect(getCharacter(null)).toBe(getCharacter('tv'))
    expect(getCharacter('tv')).not.toBe(getCharacter('fox'))
  })

  it('returns and lists a registered character', () => {
    const axolotl = { fur: '#f7a8c4', dark: '#5b2a3c', light: '#ffe3ee', ears: 'none' as const }
    registerCharacter('axolotl', axolotl)
    expect(getCharacter('axolotl')).toBe(axolotl)
    expect(characterNames()).toContain('axolotl')
  })
})

describe('renderSvg', () => {
  it.each(BUILT_IN)('draws %s as a balanced 120x120 svg with every part', (name) => {
    const svg = renderSvg(getCharacter(name))
    const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement

    expect(root.tagName).toBe('svg')
    expect(root.getAttribute('viewBox')).toBe('0 0 120 120')
    expect(svg.match(/<g[\s>]/g)?.length).toBe(svg.match(/<\/g>/g)?.length)
    for (const part of PARTS) {
      expect(root.querySelector(`.${part}`), `missing .${part}`).not.toBeNull()
    }
  })

  it('paints with the three colours of the character', () => {
    const svg = renderSvg({ fur: '#111111', dark: '#222222', light: '#333333', ears: 'round' })
    expect(svg).toContain('#111111')
    expect(svg).toContain('#222222')
    expect(svg).toContain('#333333')
  })

  it('includes custom marks verbatim', () => {
    const marks = '<circle class="freckle" cx="40" cy="55" r="1"/>'
    expect(renderSvg({ fur: '#a', dark: '#b', light: '#c', ears: 'none', marks })).toContain(marks)
  })

  it('draws hair on the head, outside the face that slides when the head turns', () => {
    const hair = '<path class="mop" d="M20 50Q60 0 100 50Z"/>'
    const svg = renderSvg({ fur: '#a', dark: '#b', light: '#c', ears: 'human', hair })
    const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
    const mop = root.querySelector('.mop')!

    expect(mop).not.toBeNull()
    expect(mop.closest('.head')).not.toBeNull()
    expect(mop.closest('.face')).toBeNull()
  })

  it('cannot be broken out of through a colour value', () => {
    const svg = renderSvg({ fur: '#f00"/><script>alert(1)</script>', dark: '#b', light: '#c', ears: 'none' })
    expect(svg).not.toContain('<script')
  })

  it('draws a different ear shape for each ear type', () => {
    const base = { fur: '#a', dark: '#b', light: '#c' }
    const kinds = ['pointy', 'round', 'big', 'long', 'bumps', 'antenna', 'aerial', 'human', 'none'] as const
    const drawn = new Set(kinds.map((ears) => renderSvg({ ...base, ears })))
    expect(drawn.size).toBe(kinds.length)
  })
})
