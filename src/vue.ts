import { defineComponent, h } from 'vue'
import type { PropType } from 'vue'
import type { Reaction } from './boop.js'
import { define, TAG } from './element.js'
import type { PeekMascotElement } from './element.js'

const PASSED = ['character', 'size', 'label', 'sheets', 'directions', 'reactions', 'tracking', 'idle'] as const

export const PeekMascot = defineComponent({
  name: 'PeekMascot',
  props: {
    /** A built-in or registered character name. Default `tv`. */
    character: String,
    /** Width and height in px. Default 140. */
    size: [Number, String],
    /** What a screen reader calls it. */
    label: String,
    /** A folder of sprite sheets, loaded by character name. */
    sheets: String,
    /** With `reactions`, use your own 3x3 sprite sheets instead of a drawn character. */
    directions: String,
    reactions: String,
    /** `"off"` stops the head following the pointer. */
    tracking: String as PropType<'on' | 'off'>,
    /** `"off"` stops the idle blink and the falling asleep. */
    idle: String as PropType<'on' | 'off'>,
  },
  emits: {
    boop: (reaction: Reaction) => typeof reaction === 'string',
  },
  setup(props, { emit }) {
    define()

    return () => {
      const attributes: Record<string, unknown> = {
        onBoop: (event: CustomEvent<{ reaction: Reaction }>) => emit('boop', event.detail.reaction),
      }
      for (const name of PASSED) {
        if (props[name] != null) attributes[name] = props[name]
      }
      return h(TAG, attributes)
    }
  },
})

export type { PeekMascotElement, Reaction }
