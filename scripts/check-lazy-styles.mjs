import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CSS_DIRECTORY, LAZY_DIRECTORY, PIN, createClassifier, isInKeyframes, isPinned, parseCss } from './lazy-styles.mjs'

const isLazy = createClassifier('calendar-widget.js')
const cssFiles = (directory) => readdirSync(directory).filter((name) => name.endsWith('.css'))
const lazyIndex = readFileSync(join(LAZY_DIRECTORY, 'index.ts'), 'utf8')
const problems = []

const rulesOf = (path) => {
  const rules = []
  parseCss(path).walkRules((rule) => {
    if (!isInKeyframes(rule)) rules.push(rule)
  })
  return rules
}

for (const name of cssFiles(CSS_DIRECTORY))
  for (const rule of rulesOf(join(CSS_DIRECTORY, name)))
    if (isLazy(rule) && !isPinned(rule))
      problems.push(
        `${name}: "${rule.selector}" is only used by lazily loaded code, move it to lazy/${name} or mark it with /* ${PIN} <reason> */`,
      )

for (const name of cssFiles(LAZY_DIRECTORY)) {
  if (!lazyIndex.includes(`'./${name}?inline'`)) problems.push(`lazy/${name} is missing in lazy/index.ts`)
  for (const rule of rulesOf(join(LAZY_DIRECTORY, name)))
    if (!isLazy(rule)) problems.push(`lazy/${name}: "${rule.selector}" is used by the initial bundle, move it to ${name}`)
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('Lazy styles ok')
