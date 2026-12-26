import { gaze, sector, SECTOR_CELL } from './aim.js'
import { createBoop, type Reaction, type Step } from './boop.js'
import { DEFAULT, getCharacter, renderSvg } from './characters.js'
import { subscribe, type Pointer } from './tracker.js'

export const TAG = 'peek-mascot'

/** The `<peek-mascot>` element. Every attribute is also a property. */
export interface PeekMascotElement extends HTMLElement {
  /** A built-in or registered character name. Default `tv`. */
  character: string
  /** Width and height in px. Default 140. */
  size: number
  /** What a screen reader calls it. Defaults to the character name. */
  label: string | null
  /**
   * A folder of sprite sheets. Switches to sprite-sheet mode and loads
   * `{sheets}/{character}-directions.webp` and `{sheets}/{character}-reactions.webp`.
   */
  sheets: string | null
  /** With `reactions`, switches to sprite-sheet mode: a 3x3 sheet of head directions. */
  directions: string | null
  /** A 3x3 sheet of expressions. */
  reactions: string | null
  /** `"off"` stops the head following the pointer. */
  tracking: string | null
  /** `"off"` stops the idle blink and the falling asleep. */
  idle: string | null
  /** Show a reaction for `ms` milliseconds (default 900). */
  react(reaction: Reaction, ms?: number): void
}

export type BoopEvent = CustomEvent<{ reaction: Reaction }>

const ATTRIBUTES = ['character', 'size', 'label', 'sheets', 'directions', 'reactions', 'tracking', 'idle'] as const
const SIZE = 140
const BLINK_MS = 140
const SLEEP_AFTER = 25_000

// Where each reaction sits on a 3x3 expressions sheet, row by row.
const SHEET: (Reaction | null)[] = ['blink', 'heart', 'sparkle', 'surprised', null, 'bashful', 'sleepy', 'dizzy', 'delighted']
const cell = (index: number) => `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`

const SQUASH: Keyframe[] = [
  { transform: 'scale(1,1)', easing: 'ease-in' },
  { transform: 'scale(1.12,.84)', offset: 0.2, easing: 'ease-out' },
  { transform: 'scale(.94,1.09)', offset: 0.5, easing: 'ease-in-out' },
  { transform: 'scale(1.03,.98)', offset: 0.75, easing: 'ease-in-out' },
  { transform: 'scale(1,1)' },
]

const CSS =
  ':host{display:inline-block;line-height:0;-webkit-tap-highlight-color:transparent}' +
  'button{all:unset;display:block;position:relative;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;--x:0;--y:0}' +
  'button:focus-visible{outline:2px solid;outline-offset:2px;border-radius:14px}' +
  '.sq{display:block;position:relative;width:100%;height:100%;transform-origin:50% 82%}' +
  'svg{display:block;width:100%;height:100%;overflow:visible}' +
  '.l{position:absolute;inset:0;background-size:300% 300%;background-repeat:no-repeat}' +
  // The turn is a parallax: the head shifts a little, the face further, the ears back.
  '.head,.ears,.face,.pupil{transition:transform .16s ease-out}' +
  '.head{transform-origin:60px 92px;transform:translate(calc(var(--x)*3px),calc(var(--y)*2.4px)) rotate(calc(var(--x)*5deg))}' +
  '.ears{transform:translate(calc(var(--x)*-3.6px),calc(var(--y)*-2.6px))}' +
  '.face{transform:translate(calc(var(--x)*6px),calc(var(--y)*5px))}' +
  '.pupil{transform:translate(calc(var(--x)*2.4px),calc(var(--y)*2px))}' +
  '.ec,.ez,.mh,.mo,.heart,.spark,.zzz,[data-r] .eo{display:none}' +
  '[data-r] .ec,[data-r=surprised] .eo,[data-r=dizzy] .ez,[data-r=delighted] .mh,[data-r=surprised] .mo,[data-r=heart] .heart,[data-r=sparkle] .spark,[data-r=sleepy] .zzz{display:inline}' +
  '[data-r=dizzy] .ec,[data-r=surprised] .ec,[data-r=delighted] .mn,[data-r=surprised] .mn{display:none}' +
  '[data-r=bashful] .ck{opacity:1;transform:scale(1.35)}' +
  '.ck{transition:opacity .2s,transform .2s}' +
  '.ck,.heart,.spark,.zzz,.ez path{transform-box:fill-box;transform-origin:center}' +
  '.heart,.spark,.zzz{animation:p .4s cubic-bezier(.2,1.6,.4,1)}' +
  '.ez path{animation:s .7s linear infinite}' +
  '@keyframes p{from{transform:translateY(8px) scale(.3);opacity:0}}' +
  '@keyframes s{to{transform:rotate(360deg)}}' +
  '@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}'

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

let Base: CustomElementConstructor | undefined

// Built on first use: `class extends HTMLElement` cannot even be evaluated on a server.
function create(): CustomElementConstructor {
  if (Base) return Base

  class PeekMascot extends HTMLElement {
    static observedAttributes = ATTRIBUTES

    private button = document.createElement('button')
    private stage = document.createElement('span')
    private layers: HTMLElement[] = []
    private boop = createBoop()
    private timers: number[] = []
    private stop?: () => void
    private heading = -1
    private reaction: Reaction | null = null
    private blinking = false
    private asleep = false
    private seen = 0
    private blinkTimer = 0
    private sleepTimer = 0

    constructor() {
      super()
      const style = document.createElement('style')
      style.textContent = CSS
      this.button.type = 'button'
      this.button.setAttribute('part', 'button')
      this.stage.className = 'sq'
      this.button.append(this.stage)
      this.button.addEventListener('click', () => this.onClick())
      this.attachShadow({ mode: 'open' }).append(style, this.button)
    }

    connectedCallback() {
      this.draw()
      this.listen()
      this.live()
    }

    disconnectedCallback() {
      this.stop?.()
      this.stop = undefined
      this.rest()
      this.timers.forEach(clearTimeout)
      this.timers = []
    }

    attributeChangedCallback(name: string) {
      if (!this.isConnected) return
      this.draw()
      if (name === 'tracking') this.listen()
      if (name === 'idle') this.live()
    }

    react(reaction: Reaction, ms = 900) {
      this.play([
        { at: 0, reaction },
        { at: ms, reaction: null },
      ])
    }

    private draw() {
      const size = parseFloat(this.getAttribute('size') ?? '')
      const px = `${size > 0 ? size : SIZE}px`
      const name = this.getAttribute('character') || DEFAULT
      const sheets = this.getAttribute('sheets')
      const base = sheets && sheets.replace(/\/?$/, '/') + name
      const directions = this.getAttribute('directions') || (base && base + '-directions.webp')
      const reactions = this.getAttribute('reactions') || (base && base + '-reactions.webp')

      this.button.style.width = this.button.style.height = px
      this.button.setAttribute('aria-label', `Boop the ${this.getAttribute('label') || name}`)

      if (directions && reactions) {
        this.layers = [directions, reactions].map((url) => {
          const layer = document.createElement('span')
          layer.className = 'l'
          layer.style.backgroundImage = `url(${JSON.stringify(url)})`
          return layer
        })
        this.stage.replaceChildren(...this.layers)
        this.turn(this.heading)
      } else {
        this.layers = []
        this.stage.innerHTML = renderSvg(getCharacter(name))
      }
      this.show(this.reaction)
    }

    private listen() {
      this.stop?.()
      this.stop = undefined
      if (this.getAttribute('tracking') === 'off') this.look(null)
      else this.stop = subscribe((pointer) => this.look(pointer))
    }

    private look(pointer: Pointer) {
      let aim = { x: 0, y: 0 }
      let heading = -1

      if (pointer) {
        const box = this.getBoundingClientRect()
        const dx = pointer.x - (box.left + box.width / 2)
        const dy = pointer.y - (box.top + box.height / 2)
        aim = gaze(dx, dy)
        heading = sector(dx, dy, this.heading)
        this.notice(true)
      }

      this.button.style.setProperty('--x', aim.x.toFixed(3))
      this.button.style.setProperty('--y', aim.y.toFixed(3))
      this.turn(heading)
    }

    private turn(heading: number) {
      this.heading = heading
      if (this.layers[0]) this.layers[0].style.backgroundPosition = cell(heading < 0 ? 4 : SECTOR_CELL[heading])
    }

    /** Someone is paying attention: put off sleep, and wake up if already asleep. */
    private notice(startle: boolean) {
      this.seen = Date.now()
      if (!this.asleep) return
      this.asleep = false
      if (startle) this.react('surprised', 500)
      this.live()
    }

    private onClick() {
      this.notice(false)
      const steps = this.boop.press(Date.now())
      const payoff = steps.find((step) => step.reaction && step.reaction !== 'blink') ?? steps[0]
      this.play(steps)
      this.dispatchEvent(
        new CustomEvent('boop', { bubbles: true, composed: true, detail: { reaction: payoff.reaction } }),
      )
      if (!reducedMotion()) this.stage.animate?.(SQUASH, { duration: 420 })
    }

    private play(steps: Step[]) {
      this.timers.forEach(clearTimeout)
      this.timers = []
      this.blinking = false
      for (const step of steps) {
        if (step.at === 0) this.show(step.reaction)
        else this.timers.push(window.setTimeout(() => this.show(step.reaction), step.at))
      }
    }

    private show(reaction: Reaction | null) {
      this.reaction = reaction
      if (reaction) this.button.dataset.r = reaction
      else delete this.button.dataset.r

      const [directions, reactions] = this.layers
      if (!directions) return
      directions.style.opacity = reaction ? '0' : '1'
      reactions.style.opacity = reaction ? '1' : '0'
      if (reaction) reactions.style.backgroundPosition = cell(Math.max(0, SHEET.indexOf(reaction)))
    }

    /** Start the idle life: an occasional blink, and falling asleep when ignored. */
    private live() {
      this.rest()
      if (this.getAttribute('idle') === 'off' || reducedMotion()) return
      this.seen = Date.now()

      const blink = () => {
        this.blinkTimer = window.setTimeout(() => {
          if (this.reaction) return blink()
          this.blinking = true
          this.show('blink')
          this.blinkTimer = window.setTimeout(() => {
            if (this.blinking) this.show(null)
            this.blinking = false
            blink()
          }, BLINK_MS)
        }, 3000 + Math.random() * 3500)
      }

      const doze = (wait: number) => {
        this.sleepTimer = window.setTimeout(() => {
          const left = SLEEP_AFTER - (Date.now() - this.seen)
          if (left > 0) return doze(left)
          if (this.reaction && !this.blinking) return doze(1000)
          this.blinking = false
          this.asleep = true
          this.show('sleepy')
        }, wait)
      }

      blink()
      doze(SLEEP_AFTER)
    }

    private rest() {
      clearTimeout(this.blinkTimer)
      clearTimeout(this.sleepTimer)
      if (this.blinking || this.asleep) this.show(null)
      this.blinking = this.asleep = false
    }
  }

  for (const name of ATTRIBUTES) {
    Object.defineProperty(PeekMascot.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        const value = this.getAttribute(name)
        if (name === 'size') return parseFloat(value ?? '') > 0 ? parseFloat(value!) : SIZE
        if (name === 'character') return value || DEFAULT
        return value
      },
      set(this: HTMLElement, value: unknown) {
        if (value == null || value === false) this.removeAttribute(name)
        else this.setAttribute(name, String(value))
      },
    })
  }

  return (Base = PeekMascot)
}

/** Register the element. Safe to call twice, and a no-op where there is no DOM. */
export function define(tag: string = TAG): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return
  const Element = create()
  // A constructor can back only one tag, so any extra tag gets its own subclass.
  customElements.define(tag, tag === TAG ? Element : class extends Element {})
}
