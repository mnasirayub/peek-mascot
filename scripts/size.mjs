import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET = 7 * 1024
const gzip = (file) => gzipSync(readFileSync(`dist/${file}`), { level: 9 }).length

for (const file of readdirSync('dist').filter((name) => name.endsWith('.js'))) {
  console.log(`${String(gzip(file)).padStart(6)} B gzip  ${file}`)
}

// The global build is the whole core in one file: element, tracker and all characters.
const core = gzip('peek-mascot.global.js')
console.log(`\ncore: ${core} B gzip, budget ${BUDGET} B`)
if (core > BUDGET) {
  console.error('Over budget.')
  process.exit(1)
}
