export type Ears = 'pointy' | 'round' | 'big' | 'long' | 'bumps' | 'antenna' | 'aerial' | 'human' | 'none'

/** The character drawn when none, or an unknown one, is asked for. */
export const DEFAULT = 'tv'

export type Character = {
  /** Main colour of the head and body. */
  fur: string
  /** Outline, eyes and accents. */
  dark: string
  /** Muzzle, chest and face plate. */
  light: string
  ears: Ears
  /** Colour of the ears. Defaults to `fur`. */
  ear?: string
  /** Inside of the ears. Defaults to `light`. */
  inner?: string
  /** Colour of the tips of pointy ears. */
  tip?: string
  /** Colour of the shoulders. Defaults to `fur`. */
  body?: string
  /** Colour of the chest patch, or `'none'`. Defaults to `light`. */
  chest?: string
  /** Colour of the cheek blush, or `'none'`. */
  blush?: string
  /**
   * SVG for hair or a hat, in the 120x120 box. Drawn over the head and fixed to it, so it
   * does not slide with the face. Inserted as markup: only pass strings you wrote yourself.
   */
  hair?: string
  /** Nose colour, or `'none'` to leave it out. Defaults to `dark`. */
  nose?: string
  /** Silhouette of the head. `fluffy` has cheek tufts and a forelock. Default `round`. */
  head?: 'round' | 'fluffy' | 'square' | 'frog'
  /** Shape of the light area on the face. Default `snout`. */
  muzzle?: 'snout' | 'mask' | 'belly' | 'plate' | 'none'
  /** Left eye as `[x, y, radiusX, radiusY]` in the 120x120 box; the right one mirrors it. */
  eyes?: [number, number, number, number]
  /**
   * Extra SVG drawn on the face, in the 120x120 box, under the eyes. Inserted as markup,
   * so only pass strings you wrote yourself.
   */
  marks?: string
}

const registry = new Map<string, Character>()

export function registerCharacter(name: string, character: Character): void {
  registry.set(name, character)
}

export function getCharacter(name: string | null | undefined): Character {
  return (name && registry.get(name)) || registry.get(DEFAULT)!
}

export function characterNames(): string[] {
  return [...registry.keys()]
}

// Colours end up inside attribute values, so anything that could close one is dropped.
const safe = (colour: string) => colour.replace(/[^\w#(),.%\s-]/g, '')

// Draw the left half, get the right half for free.
const both = (left: string) => `${left}<g transform="translate(120)scale(-1,1)">${left}</g>`

const n = (value: number) => +value.toFixed(1)

const HEADS = {
  round: 'M16 56a44 38 0 1 0 88 0a44 38 0 1 0-88 0Z',
  fluffy:
    'M50 20 55 9l5 8 5-9 5 12C88 23 102 36 104 54l8 8-9 4 5 10-11 2C90 90 76 95 60 95S30 90 23 78l-11-2 5-10-9-4 8-8C18 36 32 23 50 20Z',
  square: 'M36 20h48a20 20 0 0 1 20 20v32a20 20 0 0 1-20 20H36a20 20 0 0 1-20-20V40a20 20 0 0 1 20-20Z',
  frog: 'M14 62C14 48 20 40 26 37C21 22 34 11 46 17C50 19 53 23 54 28C58 27 62 27 66 28C67 23 70 19 74 17C86 11 99 22 94 37C100 40 106 48 106 62C106 82 86 94 60 94S14 82 14 62Z',
}

const MUZZLES = {
  snout: '<ellipse cx="60" cy="73" rx="19" ry="14"',
  mask: '<path d="M4 62C22 57 38 66 50 73c4-4 7-6 10-6s6 2 10 6C82 66 98 57 116 62V104H4Z"',
  belly: '<path d="M4 68C30 83 90 83 116 68V104H4Z"',
  plate: '<rect x="27" y="36" width="66" height="46" rx="15"',
  none: '',
}

function ears(kind: Ears, fill: string, inner: string, tip: string, line: string): string {
  switch (kind) {
    case 'pointy':
      return both(
        `<path d="M24 50 15 7 54 26Z" fill="${fill}" ${line}/><path d="M27 40 23 17 43 28Z" fill="${inner}"/>` +
          (tip ? `<path d="M15 7 18.6 24.2 30.6 14.6Z" fill="${tip}" ${line}/>` : ''),
      )
    case 'round':
      return both(`<circle cx="22" cy="27" r="16" fill="${fill}" ${line}/><circle cx="22" cy="27" r="9" fill="${inner}"/>`)
    case 'big':
      return both(`<circle cx="19" cy="30" r="21" fill="${fill}" ${line}/><circle cx="19" cy="30" r="13" fill="${inner}"/>`)
    case 'long':
      return both(
        `<g transform="rotate(-24 44 34)"><ellipse cx="40" cy="16" rx="9.5" ry="22" fill="${fill}" ${line}/><ellipse cx="40" cy="17" rx="4.2" ry="15" fill="${inner}"/></g>`,
      )
    case 'bumps':
      return both(`<circle cx="36" cy="26" r="14" fill="${fill}" ${line}/>`)
    case 'antenna':
      return (
        `<path d="M60 22V9" fill="none" ${line}/><circle cx="60" cy="7" r="5" fill="${inner}" ${line}/>` +
        both(`<rect x="8" y="46" width="10" height="20" rx="4" fill="${fill}" ${line}/>`)
      )
    case 'human':
      return both(
        `<ellipse cx="15" cy="60" rx="7" ry="9" fill="${fill}" ${line}/><path d="M13 57q4 3 1.500 7" fill="none" stroke="${inner}" stroke-width="1.800" stroke-linecap="round"/>`,
      )
    case 'aerial':
      return (
        `<path d="M60 23 43 6M60 23 77 6" fill="none" ${line}/>` +
        both(`<circle cx="43" cy="6" r="4" fill="${inner}" ${line}/>`)
      )
    default:
      return ''
  }
}

/** One character as an SVG string. Every moving or swappable part carries a class. */
export function renderSvg(character: Character): string {
  const fur = safe(character.fur)
  const dark = safe(character.dark)
  const light = safe(character.light)
  const nose = safe(character.nose ?? character.dark)
  const head = HEADS[character.head ?? 'round'] ?? HEADS.round
  const muzzle = MUZZLES[character.muzzle ?? 'snout'] ?? ''
  const chest = safe(character.chest ?? character.light)
  const blush = safe(character.blush ?? '#ff7d95')
  const [ex, ey, rx, ry] = character.eyes ?? [41, 55, 8.5, 10.5]
  const line = `stroke="${dark}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`
  const pen = `fill="none" ${line}`

  // Catchlights sit on the same side of both eyes, so each eye is drawn, not mirrored.
  const eye = (x: number) =>
    `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${dark}"/>` +
    `<ellipse cx="${x}" cy="${n(ey + ry * 0.45)}" rx="${n(rx * 0.6)}" ry="${n(ry * 0.34)}" fill="#fff" opacity=".2"/>` +
    `<circle cx="${n(x - rx * 0.3)}" cy="${n(ey - ry * 0.36)}" r="${n(rx * 0.4)}" fill="#fff"/>` +
    `<circle cx="${n(x + rx * 0.38)}" cy="${n(ey + ry * 0.36)}" r="${n(rx * 0.18)}" fill="#fff" opacity=".9"/>`
  const arc = (x: number) => `<path d="M${n(x - rx)} ${ey + 2}q${rx}-${n(ry)} ${rx * 2} 0"/>`
  const swirl = (x: number) => `<path d="M${x} ${ey}a2 2 0 1 1 2 2a4.5 4.5 0 1 1-4.5-4.5a7 7 0 1 1 7 7"/>`
  const pair = (draw: (x: number) => string) => draw(ex) + draw(120 - ex)

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true">` +
    `<defs><clipPath id="c"><path d="${head}"/></clipPath>` +
    `<clipPath id="b"><path d="M33 124C33 101 44 91 60 91s27 10 27 33Z"/></clipPath>` +
    `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".915" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
    `<mask id="m"><rect x="-10" y="-20" width="140" height="140" fill="url(#g)"/></mask></defs>` +
    `<g mask="url(#m)">` +
    `<g class="body"><path d="M33 124C33 101 44 91 60 91s27 10 27 33Z" fill="${safe(character.body ?? character.fur)}" ${line}/>` +
    `<g clip-path="url(#b)">${chest === 'none' ? '' : `<path d="M47 124c-3-14 3-23 13-25c10 2 16 11 13 25Z" fill="${chest}"/>`}<ellipse cx="60" cy="93" rx="27" ry="9" opacity=".16"/></g></g>` +
    `<g class="head">` +
    `<g class="ears">${ears(character.ears, safe(character.ear ?? character.fur), safe(character.inner ?? character.light), safe(character.tip ?? ''), line)}</g>` +
    `<path d="${head}" fill="${fur}"/>` +
    `<g clip-path="url(#c)">` +
    `<ellipse cx="60" cy="118" rx="64" ry="34" opacity=".06"/>` +
    `<ellipse cx="40" cy="31" rx="21" ry="8" transform="rotate(-22 40 31)" fill="#fff" opacity=".24"/>` +
    `<g class="face">` +
    (muzzle ? `${muzzle} fill="${light}"/>` : '') +
    (character.marks ?? '') +
    both(`<ellipse class="ck" cx="24" cy="70" rx="8" ry="5.2" fill="${blush === 'none' ? 'transparent' : blush}" opacity=".55"/>`) +
    `<g class="pupil"><g class="eo">${pair(eye)}</g></g>` +
    `<g class="ec" ${pen}>${pair(arc)}</g>` +
    `<g class="ez" ${pen}>${pair(swirl)}</g>` +
    (nose === 'none'
      ? ''
      : `<path d="M54.500 64.500q5.500-2.500 11 0q-1.500 5.500-5.500 5.500t-5.500-5.500Z" fill="${nose}"/><ellipse cx="58.300" cy="65.600" rx="1.800" ry="1" fill="#fff" opacity=".55"/>`) +
    `<path class="mn" d="M52.500 73q3.800 4.500 7.500 .5q3.800 4 7.500-.5" ${pen}/>` +
    `<g class="mh"><path d="M51 73h18q-.5 11.500-9 11.500t-9-11.500Z" fill="#8c2f45" ${line}/><path d="M55 81.500q5-3 10 0q-2 2.500-5 2.500t-5-2.500Z" fill="#ff8fa3"/></g>` +
    `<ellipse class="mo" cx="60" cy="78" rx="4.200" ry="5.200" fill="#8c2f45" ${line}/>` +
    `</g></g>` +
    `<path d="${head}" ${pen}/>` +
    (character.hair ?? '') +
    `</g></g>` +
    `<g class="fx">` +
    `<path class="heart" d="M104 25c-14-9-9-20 0-12c9-8 14 3 0 12Z" fill="#ff4d6d" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>` +
    `<g class="spark" fill="#ffd23f" stroke="#fff" stroke-width="1" stroke-linejoin="round"><path d="M103 2q1.200 8 9.500 9.500q-8.300 1.500-9.500 9.500q-1.200-8-9.500-9.500q8.300-1.500 9.500-9.500Z"/><path d="M114 24q.6 4 4.500 4.500q-3.900.5-4.500 4.500q-.6-4-4.500-4.500q3.900-.5 4.500-4.500Z"/><path d="M13 6q.8 5 6 6q-5.200 1-6 6q-.8-5-6-6q5.200-1 6-6Z"/></g>` +
    `<g class="zzz" fill="none" stroke="#4f9fe0" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="M88 25h6l-6 7h6"/><path d="M97 12h8l-8 10h8"/><path d="M108 1h9l-9 11h9" stroke-width="3"/></g>` +
    `</g></svg>`
  ).replace(/(\d\.\d)00(?!\d)/g, '$1')
}

const stripes = (colour: string) =>
  `<path d="M60 20v11M49 23l2.500 9M71 23l-2.500 9" fill="none" stroke="${colour}" stroke-width="3.200" stroke-linecap="round"/>`
const whiskers = (colour: string) =>
  both(`<path d="M22 76l-11-1M23 80.500l-10 3.500" fill="none" stroke="${colour}" stroke-width="1.600" stroke-linecap="round"/>`)

registerCharacter('tv', {
  fur: '#ef7a4d',
  dark: '#3b2620',
  light: '#e6f7fb',
  ears: 'aerial',
  inner: '#ffd23f',
  nose: 'none',
  head: 'square',
  muzzle: 'plate',
  marks: '<circle cx="51" cy="87" r="2.200" fill="#3b2620"/><circle cx="60" cy="87" r="2.200" fill="#3b2620"/><circle cx="69" cy="87" r="2.200" fill="#ffd23f"/>',
})
registerCharacter('fox', {
  fur: '#f58a3c',
  dark: '#3a2418',
  light: '#fff1dd',
  ears: 'pointy',
  tip: '#3a2418',
  head: 'fluffy',
  muzzle: 'mask',
})
registerCharacter('cat', {
  fur: '#9aa3b2',
  dark: '#2c2f3a',
  light: '#f6f7fa',
  ears: 'pointy',
  inner: '#ffb3c1',
  nose: '#ff8fa3',
  head: 'fluffy',
  marks: stripes('#737c8c') + whiskers('#2c2f3a'),
})
registerCharacter('bear', { fur: '#a9714b', dark: '#3b2416', light: '#f3dcc2', ears: 'round', inner: '#f3dcc2' })
registerCharacter('panda', {
  fur: '#fbfbf8',
  dark: '#23232b',
  light: '#ffffff',
  ears: 'round',
  ear: '#2f2f39',
  inner: '#4b4b57',
  body: '#2f2f39',
  muzzle: 'none',
  marks: both('<ellipse cx="40" cy="56" rx="13.500" ry="15.500" transform="rotate(20 40 56)" fill="#3a3a45"/>'),
})
registerCharacter('bunny', {
  fur: '#f4ece3',
  dark: '#4a3b35',
  light: '#ffffff',
  ears: 'long',
  inner: '#ffc2cf',
  nose: '#ff8fa3',
})
registerCharacter('frog', {
  fur: '#7cc86a',
  dark: '#234a22',
  light: '#e4f6c8',
  ears: 'none',
  nose: 'none',
  head: 'frog',
  muzzle: 'belly',
  eyes: [39, 35, 7.5, 8.5],
  marks: '<circle cx="56" cy="62" r="1.300" fill="#234a22"/><circle cx="64" cy="62" r="1.300" fill="#234a22"/>',
})
registerCharacter('koala', {
  fur: '#a7adb8',
  dark: '#2f333d',
  light: '#eceef2',
  ears: 'round',
  inner: '#eceef2',
  nose: 'none',
  muzzle: 'none',
  marks:
    '<ellipse cx="60" cy="63.500" rx="7" ry="8.500" fill="#2f333d"/><ellipse cx="57.500" cy="59.500" rx="2.200" ry="1.300" fill="#fff" opacity=".5"/>',
})
registerCharacter('robot', {
  fur: '#8fd3c8',
  dark: '#1f3b3a',
  light: '#e9fbf7',
  ears: 'antenna',
  inner: '#ff6b6b',
  nose: 'none',
  head: 'square',
  muzzle: 'plate',
})
registerCharacter('mouse', {
  fur: '#b9bcc6',
  dark: '#33343d',
  light: '#f7f3f1',
  ears: 'big',
  inner: '#ffc2cf',
  nose: '#ff8fa3',
  marks: whiskers('#33343d') + '<rect x="57.500" y="77.500" width="5" height="4.500" rx="1" fill="#fff" stroke="#33343d" stroke-width="1.200"/>',
})
registerCharacter('penguin', { fur: '#3f4a66', dark: '#1d2233', light: '#ffffff', ears: 'none', nose: '#ffa12e', muzzle: 'mask' })
registerCharacter('hamster', {
  fur: '#f2b56b',
  dark: '#4a2f1a',
  light: '#fff4e2',
  ears: 'round',
  inner: '#ffb3c1',
  nose: '#ff8fa3',
  muzzle: 'mask',
})
registerCharacter('owl', {
  fur: '#9b7653',
  dark: '#3a281c',
  light: '#f3e3c8',
  ears: 'pointy',
  inner: '#7a5a3e',
  nose: '#ffa12e',
  muzzle: 'belly',
  marks: both('<circle cx="41" cy="55" r="15.500" fill="#f3e3c8"/>'),
})
registerCharacter('tiger', {
  fur: '#f7a13a',
  dark: '#33241a',
  light: '#fff3e0',
  ears: 'round',
  inner: '#fff3e0',
  nose: '#ff8fa3',
  head: 'fluffy',
  muzzle: 'mask',
  marks: stripes('#33241a') + both('<path d="M17 49l9 3M15 57l10 1.500" fill="none" stroke="#33241a" stroke-width="3" stroke-linecap="round"/>'),
})
registerCharacter('pig', {
  fur: '#ffb6c5',
  dark: '#6b3344',
  light: '#ffd3dc',
  ears: 'pointy',
  inner: '#ff8fa8',
  nose: 'none',
  muzzle: 'none',
  marks:
    '<ellipse cx="60" cy="65" rx="10.500" ry="7" fill="#ff9db3" stroke="#6b3344" stroke-width="2"/><ellipse cx="56" cy="65" rx="1.800" ry="2.600" fill="#6b3344"/><ellipse cx="64" cy="65" rx="1.800" ry="2.600" fill="#6b3344"/>',
})
registerCharacter('chick', {
  fur: '#ffd95a',
  dark: '#5a3a14',
  light: '#fff3b8',
  ears: 'none',
  nose: '#ff9a2e',
  head: 'fluffy',
  muzzle: 'none',
})
