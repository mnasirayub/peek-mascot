import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { define } from '../src/core'
import type { PeekMascotElement } from '../src/core'
import { leaveDocument, movePointer, stubMedia } from './helpers'

function mount(attributes: Record<string, string> = {}): PeekMascotElement {
  const element = document.createElement('peek-mascot') as PeekMascotElement
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  document.body.append(element)
  return element
}

const button = (element: Element) => element.shadowRoot!.querySelector('button')!
const gazeOf = (element: Element) => ({
  x: Number(button(element).style.getPropertyValue('--x')),
  y: Number(button(element).style.getPropertyValue('--y')),
})
const reactionOf = (element: Element) => button(element).dataset.r

describe('<peek-mascot>', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    stubMedia()
    define()
  })

  afterEach(() => {
    document.body.replaceChildren()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('registration', () => {
    it('can be defined twice without throwing', () => {
      expect(() => define()).not.toThrow()
    })

    it('can be defined under a second tag name', () => {
      define('my-mascot')
      const element = document.createElement('my-mascot')
      document.body.append(element)
      expect(element.shadowRoot!.querySelector('button')).not.toBeNull()
    })
  })

  describe('rendering', () => {
    it('renders a button labelled after the character', () => {
      const element = mount({ character: 'panda' })
      expect(button(element).getAttribute('aria-label')).toBe('Boop the panda')
      expect(button(element).getAttribute('type')).toBe('button')
    })

    it('uses the label attribute when given', () => {
      expect(button(mount({ label: 'Rusty' })).getAttribute('aria-label')).toBe('Boop the Rusty')
    })

    it('is 140px square by default', () => {
      const { style } = button(mount())
      expect(style.width).toBe('140px')
      expect(style.height).toBe('140px')
    })

    it('follows the size attribute, also after mounting', () => {
      const element = mount({ size: '96' })
      expect(button(element).style.width).toBe('96px')
      element.setAttribute('size', '200')
      expect(button(element).style.height).toBe('200px')
    })

    it('ignores a size that is not a positive number', () => {
      expect(button(mount({ size: 'huge' })).style.width).toBe('140px')
      expect(button(mount({ size: '-5' })).style.width).toBe('140px')
    })

    it('draws the chosen character and redraws when it changes', () => {
      const element = mount({ character: 'frog' })
      expect(element.shadowRoot!.innerHTML).toContain('#7cc86a')
      element.setAttribute('character', 'bear')
      expect(element.shadowRoot!.innerHTML).toContain('#a9714b')
      expect(element.shadowRoot!.innerHTML).not.toContain('#7cc86a')
    })

    it('draws the tv by default and for an unknown character', () => {
      expect(mount().shadowRoot!.innerHTML).toContain('#ef7a4d')
      expect(mount({ character: 'dragon' }).shadowRoot!.innerHTML).toContain('#ef7a4d')
      expect(mount().character).toBe('tv')
      expect(mount().shadowRoot!.querySelector('button')!.getAttribute('aria-label')).toBe('Boop the tv')
    })

    it('mirrors attributes as properties', () => {
      const element = mount()
      element.character = 'cat'
      element.size = 64
      expect(element.getAttribute('character')).toBe('cat')
      expect(element.getAttribute('size')).toBe('64')
      expect(element.size).toBe(64)
      expect(element.character).toBe('cat')
    })
  })

  describe('tracking', () => {
    it('looks right when the pointer is to the right', () => {
      const element = mount()
      movePointer(400, 0)
      expect(gazeOf(element).x).toBeCloseTo(1)
      expect(gazeOf(element).y).toBeCloseTo(0)
    })

    it('looks up and left when the pointer is there', () => {
      const element = mount()
      movePointer(-300, -300)
      expect(gazeOf(element).x).toBeLessThan(-0.5)
      expect(gazeOf(element).y).toBeLessThan(-0.5)
    })

    it('faces forward again when the pointer leaves the page', () => {
      const element = mount()
      movePointer(400, 0)
      leaveDocument()
      expect(gazeOf(element)).toEqual({ x: 0, y: 0 })
    })

    it('ignores the pointer when tracking is off', () => {
      const element = mount({ tracking: 'off' })
      movePointer(400, 0)
      expect(gazeOf(element)).toEqual({ x: 0, y: 0 })
    })

    it('stops following after it is removed', () => {
      const element = mount()
      movePointer(400, 0)
      element.remove()
      movePointer(-400, 0)
      expect(gazeOf(element).x).toBeCloseTo(1)
    })
  })

  describe('boop', () => {
    it('blinks, shows the payoff, then returns to normal', () => {
      const element = mount()
      button(element).click()
      expect(reactionOf(element)).toBe('blink')
      vi.advanceTimersByTime(110)
      expect(reactionOf(element)).toBe('heart')
      vi.advanceTimersByTime(510)
      expect(reactionOf(element)).toBeUndefined()
    })

    it('dispatches a bubbling, composed boop event with the payoff', () => {
      const element = mount()
      const heard = vi.fn()
      document.body.addEventListener('boop', (event) => heard((event as CustomEvent).detail))
      button(element).click()
      expect(heard).toHaveBeenCalledWith({ reaction: 'heart' })
    })

    it('goes dizzy on four fast clicks', () => {
      const element = mount()
      for (let i = 0; i < 4; i++) {
        button(element).click()
        vi.advanceTimersByTime(200)
      }
      expect(reactionOf(element)).toBe('dizzy')
      vi.advanceTimersByTime(1200)
      expect(reactionOf(element)).toBeUndefined()
    })

    it('restarts cleanly when clicked during a reaction', () => {
      const element = mount()
      button(element).click()
      vi.advanceTimersByTime(300)
      button(element).click()
      vi.advanceTimersByTime(400)
      expect(reactionOf(element)).toBe('sparkle')
    })

    it('survives being removed in the middle of a reaction', () => {
      const element = mount()
      button(element).click()
      element.remove()
      expect(() => vi.advanceTimersByTime(5000)).not.toThrow()
      expect(vi.getTimerCount()).toBe(0)
    })
  })

  describe('react()', () => {
    it('shows a reaction for the given time', () => {
      const element = mount()
      element.react('bashful', 300)
      expect(reactionOf(element)).toBe('bashful')
      vi.advanceTimersByTime(300)
      expect(reactionOf(element)).toBeUndefined()
    })
  })

  describe('idle life', () => {
    it('blinks on its own and opens its eyes again', () => {
      const element = mount()
      vi.advanceTimersByTime(3000)
      expect(reactionOf(element)).toBe('blink')
      vi.advanceTimersByTime(150)
      expect(reactionOf(element)).toBeUndefined()
    })

    it('falls asleep after 25 seconds without attention and wakes surprised', () => {
      const element = mount()
      vi.advanceTimersByTime(25_000)
      expect(reactionOf(element)).toBe('sleepy')
      movePointer(50, 50)
      expect(reactionOf(element)).toBe('surprised')
      vi.advanceTimersByTime(500)
      expect(reactionOf(element)).toBeUndefined()
    })

    it('does nothing on its own when idle is off', () => {
      const element = mount({ idle: 'off' })
      vi.advanceTimersByTime(60_000)
      expect(reactionOf(element)).toBeUndefined()
    })

    it('does nothing on its own under reduced motion', () => {
      stubMedia({ reducedMotion: true })
      const element = mount()
      vi.advanceTimersByTime(60_000)
      expect(reactionOf(element)).toBeUndefined()
    })
  })

  describe('sprite sheets', () => {
    const sheets = { directions: '/m/d.webp', reactions: '/m/r.webp' }
    const layers = (element: Element) => [...element.shadowRoot!.querySelectorAll<HTMLElement>('.l')]

    it('renders two layers from the two sheets instead of an svg', () => {
      const element = mount(sheets)
      expect(layers(element)).toHaveLength(2)
      expect(layers(element)[0].style.backgroundImage).toContain('/m/d.webp')
      expect(layers(element)[1].style.backgroundImage).toContain('/m/r.webp')
      expect(element.shadowRoot!.querySelector('svg')).toBeNull()
    })

    it('shows the centre cell at rest and the right cell for a pointer on the right', () => {
      const element = mount(sheets)
      expect(layers(element)[0].style.backgroundPosition).toBe('50% 50%')
      movePointer(400, 0)
      expect(layers(element)[0].style.backgroundPosition).toBe('100% 50%')
    })

    it('finds both sheets by character name under a sheets folder', () => {
      const element = mount({ sheets: '/mascots/', character: 'otter' })
      expect(layers(element)[0].style.backgroundImage).toContain('/mascots/otter-directions.webp')
      expect(layers(element)[1].style.backgroundImage).toContain('/mascots/otter-reactions.webp')
      element.setAttribute('character', 'owl')
      expect(layers(element)[0].style.backgroundImage).toContain('/mascots/owl-directions.webp')
    })

    it('accepts a sheets folder without a trailing slash', () => {
      const element = mount({ sheets: 'https://cdn.example/m', character: 'fox' })
      expect(layers(element)[0].style.backgroundImage).toContain('https://cdn.example/m/fox-directions.webp')
    })

    it('swaps to the reactions layer while reacting', () => {
      const element = mount(sheets)
      button(element).click()
      expect(layers(element)[0].style.opacity).toBe('0')
      expect(layers(element)[1].style.opacity).toBe('1')
      expect(layers(element)[1].style.backgroundPosition).toBe('0% 0%')
      vi.advanceTimersByTime(110)
      expect(layers(element)[1].style.backgroundPosition).toBe('50% 0%')
    })
  })
})
