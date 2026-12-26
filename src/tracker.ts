export type Pointer = { x: number; y: number } | null
type Listener = (pointer: Pointer) => void

// One set of window listeners for the whole page, however many mascots there are, and
// at most one round of updates per animation frame.
const listeners = new Set<Listener>()
let pointer: Pointer = null
let frame = 0
let fine: MediaQueryList | null = null

function flush() {
  frame = 0
  for (const listener of listeners) listener(pointer)
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(flush)
}

function onMove(event: PointerEvent) {
  // A finger dragging across a touch screen is scrolling, not pointing.
  if (fine && !fine.matches) return
  pointer = { x: event.clientX, y: event.clientY }
  schedule()
}

function onLeave() {
  pointer = null
  schedule()
}

function onScroll() {
  if (pointer) schedule()
}

function onPointerKind() {
  if (fine && !fine.matches) onLeave()
}

function toggle(on: boolean) {
  const method = on ? 'addEventListener' : 'removeEventListener'
  window[method]('pointermove', onMove as EventListener, { passive: true } as AddEventListenerOptions)
  window[method]('scroll', onScroll, { passive: true } as AddEventListenerOptions)
  document.documentElement[method]('pointerleave', onLeave)
  fine?.[method]?.('change', onPointerKind)
}

/** Follow the pointer. The listener gets `null` when there is nothing to look at. */
export function subscribe(listener: Listener): () => void {
  if (!listeners.size) {
    fine = typeof matchMedia === 'function' ? matchMedia('(hover: hover) and (pointer: fine)') : null
    toggle(true)
  }
  listeners.add(listener)

  return () => {
    if (!listeners.delete(listener) || listeners.size) return
    toggle(false)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    pointer = null
  }
}
