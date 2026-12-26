import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribe } from '../src/tracker'
import { leaveDocument, movePointer, stubMedia } from './helpers'

describe('pointer tracker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stubMedia()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('adds one pointermove listener for fifty subscribers', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const stops = Array.from({ length: 50 }, () => subscribe(() => {}))

    expect(add.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1)
    stops.forEach((stop) => stop())
  })

  it('delivers the pointer position to every subscriber on the next frame', () => {
    const a = vi.fn()
    const b = vi.fn()
    const stops = [subscribe(a), subscribe(b)]

    movePointer(120, 80)

    expect(a).toHaveBeenLastCalledWith({ x: 120, y: 80 })
    expect(b).toHaveBeenLastCalledWith({ x: 120, y: 80 })
    stops.forEach((stop) => stop())
  })

  it('batches several moves in one frame into one call', () => {
    const listener = vi.fn()
    const stop = subscribe(listener)

    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 1, clientY: 1 }))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 2, clientY: 2 }))
    vi.advanceTimersToNextFrame()

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith({ x: 2, y: 2 })
    stop()
  })

  it('removes the window listeners when the last subscriber leaves', () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const first = subscribe(() => {})
    const second = subscribe(() => {})

    first()
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(0)
    second()
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1)
  })

  it('stops delivering to a subscriber that has left', () => {
    const gone = vi.fn()
    const stays = vi.fn()
    subscribe(gone)()
    const stop = subscribe(stays)

    movePointer(5, 5)

    expect(gone).not.toHaveBeenCalled()
    expect(stays).toHaveBeenCalled()
    stop()
  })

  it('reports null when the pointer leaves the document', () => {
    const listener = vi.fn()
    const stop = subscribe(listener)

    movePointer(10, 10)
    leaveDocument()

    expect(listener).toHaveBeenLastCalledWith(null)
    stop()
  })

  it('stays silent without a fine pointer', () => {
    stubMedia({ fine: false })
    const listener = vi.fn()
    const stop = subscribe(listener)

    movePointer(10, 10)

    expect(listener).not.toHaveBeenCalled()
    stop()
  })

  it('re-delivers the last position on scroll so mascots re-aim', () => {
    const listener = vi.fn()
    const stop = subscribe(listener)
    movePointer(40, 40)
    listener.mockClear()

    window.dispatchEvent(new Event('scroll'))
    vi.advanceTimersToNextFrame()

    expect(listener).toHaveBeenCalledWith({ x: 40, y: 40 })
    stop()
  })
})
