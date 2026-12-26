export type Reaction =
  | 'blink'
  | 'heart'
  | 'sparkle'
  | 'delighted'
  | 'dizzy'
  | 'sleepy'
  | 'surprised'
  | 'bashful'

/** What to show, `at` milliseconds after the press. `null` returns to normal. */
export type Step = { at: number; reaction: Reaction | null }

const PAYOFFS: Reaction[] = ['heart', 'sparkle', 'delighted']
const PAYOFF_AT = 110
const END_AT = 620
const DIZZY_PRESSES = 4
const DIZZY_WINDOW = 1500
const DIZZY_END = 1200

/** The click behaviour as plain data, so it can be tested without a clock or a DOM. */
export function createBoop(): { press(now: number): Step[] } {
  let streak = 0
  let last = -Infinity
  let total = 0

  return {
    press(now) {
      streak = now - last < DIZZY_WINDOW ? streak + 1 : 1
      last = now

      if (streak >= DIZZY_PRESSES) {
        streak = 0
        last = -Infinity
        return [
          { at: 0, reaction: 'dizzy' },
          { at: DIZZY_END, reaction: null },
        ]
      }

      return [
        { at: 0, reaction: 'blink' },
        { at: PAYOFF_AT, reaction: PAYOFFS[total++ % PAYOFFS.length] },
        { at: END_AT, reaction: null },
      ]
    },
  }
}
