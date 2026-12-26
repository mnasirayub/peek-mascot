import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import type { CSSProperties } from 'react'
import type { Reaction } from './boop.js'
import { define, TAG } from './element.js'
import type { PeekMascotElement } from './element.js'

export type PeekMascotProps = {
  /** A built-in or registered character name. Default `tv`. */
  character?: string
  /** Width and height in px. Default 140. */
  size?: number
  /** What a screen reader calls it. */
  label?: string
  /** A folder of sprite sheets, loaded by character name. */
  sheets?: string
  /** With `reactions`, use your own 3x3 sprite sheets instead of a drawn character. */
  directions?: string
  reactions?: string
  /** `"off"` stops the head following the pointer. */
  tracking?: 'on' | 'off'
  /** `"off"` stops the idle blink and the falling asleep. */
  idle?: 'on' | 'off'
  className?: string
  style?: CSSProperties
  onBoop?: (reaction: Reaction) => void
}

const PASSED = ['character', 'size', 'label', 'sheets', 'directions', 'reactions', 'tracking', 'idle'] as const

export const PeekMascot = forwardRef<PeekMascotElement, PeekMascotProps>(function PeekMascot(props, ref) {
  const element = useRef<PeekMascotElement>(null)
  const onBoop = useRef(props.onBoop)
  onBoop.current = props.onBoop

  define()
  useImperativeHandle(ref, () => element.current!, [])

  useEffect(() => {
    const node = element.current!
    const heard = (event: Event) => onBoop.current?.((event as CustomEvent<{ reaction: Reaction }>).detail.reaction)
    node.addEventListener('boop', heard)
    return () => node.removeEventListener('boop', heard)
  }, [])

  // `class`, not `className`: it is the one spelling React 18 and 19 both pass through
  // to a custom element unchanged.
  const attributes: Record<string, unknown> = { ref: element, class: props.className, style: props.style }
  for (const name of PASSED) {
    if (props[name] != null) attributes[name] = props[name]
  }

  return createElement(TAG, attributes)
})

export type { PeekMascotElement, Reaction }
