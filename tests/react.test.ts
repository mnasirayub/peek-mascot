import { act, createElement, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PeekMascotElement } from '../src/core'
import { PeekMascot } from '../src/react'
import { stubMedia } from './helpers'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('React wrapper', () => {
  let container: HTMLElement
  let root: Root

  beforeEach(() => {
    stubMedia()
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const element = () => container.querySelector('peek-mascot') as PeekMascotElement
  const click = () => act(() => element().shadowRoot!.querySelector('button')!.click())

  it('renders the element with its props as attributes', () => {
    act(() => root.render(createElement(PeekMascot, { character: 'panda', size: 96, label: 'Bao', idle: 'off', className: 'hero' })))

    expect(element().getAttribute('character')).toBe('panda')
    expect(element().getAttribute('size')).toBe('96')
    expect(element().getAttribute('label')).toBe('Bao')
    expect(element().getAttribute('idle')).toBe('off')
    expect(element().getAttribute('class')).toBe('hero')
    expect(element().shadowRoot!.querySelector('svg')).not.toBeNull()
  })

  it('leaves out attributes for props that were not given', () => {
    act(() => root.render(createElement(PeekMascot)))
    expect(element().getAttributeNames()).toEqual([])
  })

  it('calls onBoop with the reaction when poked', () => {
    const onBoop = vi.fn()
    act(() => root.render(createElement(PeekMascot, { onBoop })))
    click()
    expect(onBoop).toHaveBeenCalledWith('heart')
  })

  it('calls the latest onBoop after a re-render', () => {
    const first = vi.fn()
    const second = vi.fn()
    act(() => root.render(createElement(PeekMascot, { onBoop: first })))
    act(() => root.render(createElement(PeekMascot, { onBoop: second })))
    click()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('hands the element to a ref', () => {
    const ref = createRef<PeekMascotElement>()
    act(() => root.render(createElement(PeekMascot, { ref })))
    expect(ref.current).toBe(element())
    expect(typeof ref.current!.react).toBe('function')
  })

  it('stops calling onBoop after unmount', () => {
    const onBoop = vi.fn()
    act(() => root.render(createElement(PeekMascot, { onBoop })))
    const mounted = element()
    act(() => root.render(null))
    mounted.dispatchEvent(new CustomEvent('boop', { detail: { reaction: 'heart' } }))
    expect(onBoop).not.toHaveBeenCalled()
  })
})
