import { vi } from 'vitest'

/** Decide what the fine-pointer and reduced-motion media queries answer in this test. */
export function stubMedia(answers: { fine?: boolean; reducedMotion?: boolean } = {}) {
  const { fine = true, reducedMotion = false } = answers
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion') ? reducedMotion : fine,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }))
}

export function movePointer(x: number, y: number) {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }))
  vi.advanceTimersToNextFrame()
}

export function leaveDocument() {
  document.documentElement.dispatchEvent(new MouseEvent('pointerleave'))
  vi.advanceTimersToNextFrame()
}
