import { rm } from 'node:fs/promises'
import { build } from 'esbuild'

await rm('dist', { recursive: true, force: true })

const shared = {
  bundle: true,
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  logLevel: 'info',
}

// ESM for bundlers. Splitting keeps one copy of the element however many entry points
// an app imports; React and Vue stay external so the wrappers add almost nothing.
await build({
  ...shared,
  entryPoints: ['src/index.ts', 'src/core.ts', 'src/react.ts', 'src/vue.ts'],
  outdir: 'dist',
  format: 'esm',
  splitting: true,
  chunkNames: 'chunk-[hash]',
  external: ['react', 'vue'],
  // Lets Next.js server components import the package directly.
  banner: { js: "'use client';" },
})

// One self-registering file for a plain <script> tag.
await build({
  ...shared,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/peek-mascot.global.js',
  format: 'iife',
  globalName: 'PeekMascot',
})
