import { define } from './element.js'
import type { PeekMascotElement } from './element.js'

export * from './core.js'

define()

declare global {
  interface HTMLElementTagNameMap {
    'peek-mascot': PeekMascotElement
  }
}
