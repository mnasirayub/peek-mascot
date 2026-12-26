<div align="center">

# peek-mascot

**Cute mascots that follow your mouse cursor and react when poked.**

A tiny character for the top of your page. It watches the cursor, blinks, dozes off when ignored and wakes up startled.

[![live demo](https://img.shields.io/badge/demo-peek--mascot.vercel.app-14162e)](https://peek-mascot.vercel.app)
[![npm](https://img.shields.io/npm/v/peek-mascot?color=cb3837&label=npm)](https://www.npmjs.com/package/peek-mascot)
[![gzip size](https://img.shields.io/badge/gzip-~7%20KB-2ea44f)](#how-small-is-it)
[![dependencies](https://img.shields.io/badge/dependencies-0-2ea44f)](https://github.com/mnasirayub/peek-mascot/blob/main/package.json)
[![license](https://img.shields.io/badge/license-GPL--3.0-blue)](https://github.com/mnasirayub/peek-mascot/blob/main/LICENSE)

<a href="https://peek-mascot.vercel.app"><img src="https://raw.githubusercontent.com/mnasirayub/peek-mascot/main/.github/preview.png" alt="The peek-mascot demo page: a fox character on a soft peach stage with its name in large letters behind it, a code snippet beside it, and a strip of other characters below" width="820"></a>

**[Try the live demo](https://peek-mascot.vercel.app)**

</div>

## Why

- **One element, every framework.** `<peek-mascot>` is a standard custom element. React and Vue get thin typed wrappers; Angular and plain HTML use it as is.
- **Small.** About 7 KB gzipped for the element and sixteen built-in characters. No dependencies, no images required.
- **Alive.** The head follows the pointer, it blinks on its own, falls asleep after 25 seconds without attention and wakes up startled.
- **Two ways to draw.** Characters drawn in code (SVG, sharp at any size) or painted sprite sheets for a richer look.
- **Considerate.** One shared pointer listener for any number of mascots, no tracking on touch screens, and `prefers-reduced-motion` is respected.

## Install

```bash
npm i peek-mascot
```

## Quick start

### Plain HTML

```html
<script src="https://unpkg.com/peek-mascot"></script>

<peek-mascot character="fox"></peek-mascot>
```

### React (18 and 19)

```tsx
import { PeekMascot } from 'peek-mascot/react'

export function Header() {
  return <PeekMascot character="panda" size={160} onBoop={(reaction) => console.log(reaction)} />
}
```

A `ref` gives you the element, so `ref.current.react('heart')` works. The import is safe in a Next.js server component.

### Vue 3

```vue
<script setup>
import { PeekMascot } from 'peek-mascot/vue'
</script>

<template>
  <PeekMascot character="bunny" :size="160" @boop="(reaction) => console.log(reaction)" />
</template>
```

### Angular (17 and later)

Angular talks to custom elements natively, so there is no wrapper to keep in step with Angular releases.

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core'
import type { BoopEvent } from 'peek-mascot'
import 'peek-mascot'

@Component({
  selector: 'app-header',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<peek-mascot character="koala" [size]="160" (boop)="onBoop($event)"></peek-mascot>`,
})
export class HeaderComponent {
  onBoop(event: BoopEvent) {
    console.log(event.detail.reaction)
  }
}
```

## Characters

### Drawn in code

Sixteen characters ship inside the package, with nothing to download:

`tv` (the default), `fox`, `cat`, `bear`, `panda`, `bunny`, `frog`, `koala`, `robot`, `mouse`, `penguin`, `hamster`, `owl`, `tiger`, `pig`, `chick`

```html
<peek-mascot character="penguin"></peek-mascot>
```

### Painted sprite sheets

For a painted look, the element can show image sheets instead of SVG. Each character is two WebP files: a 3x3 sheet of head directions and a 3x3 sheet of expressions.

Put the files in a folder your site serves, named `{character}-directions.webp` and `{character}-reactions.webp`, and point `sheets` at the folder:

```html
<peek-mascot sheets="/mascots" character="otter"></peek-mascot>
```

Or pass the two files directly:

```html
<peek-mascot directions="/img/me-a.webp" reactions="/img/me-b.webp"></peek-mascot>
```

The [live demo](https://peek-mascot.vercel.app) shows 64 ready-made characters in this format, each with download links for its two files. They are also in the [`demo/mascots`](https://github.com/mnasirayub/peek-mascot/tree/main/demo/mascots) folder. Image files are **not** in the npm package, so the install stays small: copy the ones you want into your own project.

<details>
<summary>Sheet layout</summary>

| Sheet | Row 1 | Row 2 | Row 3 |
|---|---|---|---|
| `directions` | up-left, up, up-right | left, facing you, right | down-left, down, down-right |
| `reactions` | blink, heart, sparkle | surprised, (unused), bashful | sleepy, dizzy, delighted |

`scripts/build-sheets.browser.js` turns two raw 3x3 drawings into aligned atlases in the browser, pinning every frame on the shoulders so the body does not move while the head turns.

</details>

### Your own character, in code

```ts
import { registerCharacter } from 'peek-mascot'

registerCharacter('axolotl', {
  fur: '#f9a8c9',   // head and body
  dark: '#5b2a3c',  // outline and eyes
  light: '#ffe6f0', // muzzle and chest
  ears: 'none',     // 'pointy' | 'round' | 'big' | 'long' | 'bumps' | 'antenna' | 'aerial' | 'human' | 'none'
  head: 'round',    // 'round' | 'fluffy' | 'square' | 'frog'
  muzzle: 'snout',  // 'snout' | 'mask' | 'belly' | 'plate' | 'none'
  nose: 'none',
})
```

```html
<peek-mascot character="axolotl"></peek-mascot>
```

`marks` and `hair` accept extra SVG for stripes, whiskers, hats and the like. They are inserted as markup, so only pass strings you wrote yourself.

## API

Every attribute is also a property of the element and a prop of the React and Vue wrappers.

| Attribute | Default | Description |
|---|---|---|
| `character` | `tv` | A built-in or registered character, or the file name prefix when `sheets` is set |
| `size` | `140` | Width and height in px |
| `label` | the character name | What a screen reader calls it: "Boop the *label*" |
| `sheets` | | Folder of sprite sheets; switches to painted mode |
| `directions`, `reactions` | | Two sprite sheets given directly |
| `tracking` | on | `off` stops the head following the pointer |
| `idle` | on | `off` stops the idle blink and the falling asleep |

| Member | Description |
|---|---|
| `react(reaction, ms = 900)` | Show a reaction from code |
| `boop` event | Fired on click, tap or Enter. `event.detail.reaction` is what it answered with |
| `::part(button)` | Style the inner button, for example its focus ring |

**Reactions:** `blink`, `heart`, `sparkle`, `delighted`, `dizzy`, `sleepy`, `surprised`, `bashful`.

Poke it four times within a second and a half and it gets dizzy.

### Exports

| Import | What you get |
|---|---|
| `peek-mascot` | Registers `<peek-mascot>` and exports the API below |
| `peek-mascot/core` | The same API without registering anything: `define()`, `registerCharacter()`, `characterNames()`, `getCharacter()`, `renderSvg()` |
| `peek-mascot/react` | `PeekMascot` component |
| `peek-mascot/vue` | `PeekMascot` component |

## Behaviour

- Tracking runs only on devices with a mouse or trackpad. On touch screens the mascot still blinks and reacts to taps.
- With `prefers-reduced-motion`, the idle life, transitions and the squash on click are switched off.
- Any number of mascots share one set of window listeners and update at most once per animation frame.
- Importing the package on a server does nothing and does not throw.
- It is a real `<button>`: focusable, and Enter or Space pokes it.

## How small is it

| File | gzip |
|---|---|
| Element + 16 characters | ~6.8 KB |
| React wrapper | ~0.4 KB |
| Vue wrapper | ~0.4 KB |

`npm run size` fails the build if the core grows past 7 KB.

## Develop

```bash
npm install
npm test            # unit tests
npm run typecheck
npm run build       # writes dist/
npm run size
npm run demo        # builds the demo site and serves it at http://127.0.0.1:4173/
```

### Deploying the demo

The demo is a static site. `npm run build:site` writes it to `site/`, and `vercel.json` tells Vercel to run that command and serve that folder, so importing this repository in Vercel needs no extra settings.

## Credits

- The idea and the two-sheet format come from [page-mascot](https://github.com/nilbuild/page-mascot) by Kamran Ahmed.
- The painted sprite sheets in [`demo/mascots`](https://github.com/mnasirayub/peek-mascot/tree/main/demo/mascots) are from that project and are used under its MIT licence, which is included in that folder as `LICENSE-page-mascot.txt`. Keep that file with the images wherever you copy them.
- The code of this package and the sixteen code-drawn characters are original.

## License

The code is licensed under [GPL-3.0](https://github.com/mnasirayub/peek-mascot/blob/main/LICENSE). The artwork in `demo/mascots` is MIT licensed by its author, as described above.
