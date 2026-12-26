import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import type { PeekMascotElement } from '../src/core'
import { PeekMascot } from '../src/vue'
import { stubMedia } from './helpers'

describe('Vue wrapper', () => {
  let container: HTMLElement
  let app: App | undefined

  beforeEach(() => {
    stubMedia()
    container = document.createElement('div')
    document.body.append(container)
  })

  afterEach(() => {
    app?.unmount()
    container.remove()
    vi.unstubAllGlobals()
  })

  const element = () => container.querySelector('peek-mascot') as PeekMascotElement

  it('renders the element with its props as attributes', () => {
    app = createApp(() => h(PeekMascot, { character: 'bunny', size: 80, label: 'Mochi', tracking: 'off' }))
    app.mount(container)

    expect(element().getAttribute('character')).toBe('bunny')
    expect(element().getAttribute('size')).toBe('80')
    expect(element().getAttribute('label')).toBe('Mochi')
    expect(element().getAttribute('tracking')).toBe('off')
    expect(element().shadowRoot!.querySelector('svg')).not.toBeNull()
  })

  it('emits boop with the reaction when poked', () => {
    const onBoop = vi.fn()
    app = createApp(() => h(PeekMascot, { onBoop }))
    app.mount(container)

    element().shadowRoot!.querySelector('button')!.click()

    expect(onBoop).toHaveBeenCalledWith('heart')
  })

  it('updates the element when a prop changes', async () => {
    const character = ref('fox')
    app = createApp(() => h(PeekMascot, { character: character.value }))
    app.mount(container)

    character.value = 'koala'
    await nextTick()

    expect(element().getAttribute('character')).toBe('koala')
    expect(element().shadowRoot!.innerHTML).toContain('#a7adb8')
  })

  it('passes class through to the element', () => {
    app = createApp(() => h(PeekMascot, { class: 'hero' }))
    app.mount(container)
    expect(element().classList.contains('hero')).toBe(true)
  })
})
