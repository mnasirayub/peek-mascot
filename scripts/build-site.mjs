// Assembles the demo site into site/: the demo page and artwork, plus the freshly built
// library file the page loads. Vercel serves this folder as is.
import { cp, rm } from 'node:fs/promises'

await rm('site', { recursive: true, force: true })
await cp('demo', 'site', { recursive: true })
await cp('dist/peek-mascot.global.js', 'site/peek-mascot.global.js')

console.log('site/ is ready')
