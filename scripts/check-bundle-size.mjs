import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { BUNDLE_DIRECTORY, initialChunks } from './lazy-styles.mjs'

const ENTRY = 'calendar-widget.js'
const BUDGET_KB = 210

const loaded = initialChunks(ENTRY)
const gzipBytes = [...loaded].reduce(
  (sum, file) => sum + gzipSync(readFileSync(join(BUNDLE_DIRECTORY, file))).length,
  0,
)
const sizeKb = Math.round(gzipBytes / 1024)
console.log(`Initial load of ${ENTRY}: ${loaded.size} files, ${sizeKb} KB gzip (budget ${BUDGET_KB} KB)`)
if (sizeKb > BUDGET_KB) {
  console.error('The initial bundle is over budget. Load the new code lazily with import().')
  process.exit(1)
}
