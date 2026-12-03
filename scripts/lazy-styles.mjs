import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import postcss from 'postcss'

export const CSS_DIRECTORY = 'src/assets/css'
export const LAZY_DIRECTORY = join(CSS_DIRECTORY, 'lazy')
export const BUNDLE_DIRECTORY = 'dist-lib/cdn'
const STATIC_IMPORT = /(?:from|import)\s*"\.\/([^"]+\.js)"/g
const CLASS = /\.([a-zA-Z][\w-]*)/g
const PSEUDO_WITH_SELECTOR = /:(?:not|has|is|where)\((?:[^()]|\([^()]*\))*\)/g

export const initialChunks = (entry) => {
  const loaded = new Set()
  const pending = [entry]
  while (pending.length > 0) {
    const file = pending.pop()
    if (loaded.has(file)) continue
    loaded.add(file)
    for (const [, dependency] of readFileSync(join(BUNDLE_DIRECTORY, file), 'utf8').matchAll(STATIC_IMPORT))
      pending.push(dependency)
  }
  return loaded
}

const initialSourceText = (entry) => {
  const sources = new Set()
  for (const chunk of initialChunks(entry)) {
    const mapPath = join(BUNDLE_DIRECTORY, `${chunk}.map`)
    if (!existsSync(mapPath)) continue
    for (const source of JSON.parse(readFileSync(mapPath, 'utf8')).sources) {
      const path = resolve(dirname(mapPath), source)
      if (/[\\/]src[\\/].*\.tsx?$/.test(path) && existsSync(path)) sources.add(path)
    }
  }
  return [...sources].map((path) => readFileSync(path, 'utf8')).join('\n')
}

export const createClassifier = (entry) => {
  const text = initialSourceText(entry)
  const prefixes = (name) =>
    [...name.matchAll(/-+/g)].map((match) => name.slice(0, match.index + match[0].length))
  const isInitialClass = (name) =>
    text.includes(name) ||
    prefixes(name).some((prefix) => ['${', "'", '"', '`'].some((next) => text.includes(prefix + next)))
  const needsLazyCode = (selector) =>
    [...selector.replace(PSEUDO_WITH_SELECTOR, '').matchAll(CLASS)].some(([, name]) => !isInitialClass(name))
  return (rule) => rule.selectors.every(needsLazyCode)
}

export const PIN = 'initial:'

export const isPinned = (rule) => {
  const previous = rule.prev()
  return previous?.type === 'comment' && previous.text.startsWith(PIN)
}

export const isInKeyframes = (rule) => {
  for (let parent = rule.parent; parent; parent = parent.parent)
    if (parent.type === 'atrule' && /keyframes$/.test(parent.name)) return true
  return false
}

export const parseCss = (path) => postcss.parse(readFileSync(path, 'utf8'), { from: path })
