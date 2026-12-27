#!/usr/bin/env node
// Runs `vitepress build` for apps/docs with at least DOCS_BUILD_HEAP_MB of heap.
// See that constant for why the docs build cannot rely on Node's default.
// The script runs from the apps/docs package directory, as its build script does.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { constants } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { getHeapStatistics } from 'node:v8'

import { docsBuildNodeOptions, isHeapAbort } from './lib/docs-build-heap.js'

// This launcher runs on the same Node binary and machine as the build, so its
// own default heap limit is the one the build would get without a flag.
const nodeOptions = docsBuildNodeOptions(
  process.env.NODE_OPTIONS,
  getHeapStatistics().heap_size_limit / 1024 / 1024,
)

// Start the VitePress CLI on this Node directly instead of through
// `pnpm exec`: pnpm reports a child killed by SIGABRT as a plain exit 1, which
// would hide the heap abort this launcher exists to explain.
const require = createRequire(resolve('package.json'))
const vitepressBin = join(
  dirname(require.resolve('vitepress/package.json')),
  'bin',
  'vitepress.js',
)

// NODE_OPTIONS rather than a `--max-old-space-size` argument, so the limit
// also reaches any Node process VitePress or Vite starts.
const result = spawnSync(
  process.execPath,
  [vitepressBin, 'build', '.', ...process.argv.slice(2)],
  { stdio: 'inherit', env: { ...process.env, NODE_OPTIONS: nodeOptions } },
)

if (result.error) throw result.error

if (isHeapAbort(result)) {
  console.error(
    `\nThe docs build ran out of memory (NODE_OPTIONS="${nodeOptions}").\n` +
      'Raise the limit for this run, for example:\n' +
      '  NODE_OPTIONS=--max-old-space-size=10240 pnpm docs:build',
  )
}

// A child killed by a signal has no status. Follow the shell convention of
// 128 + signal number (134 for SIGABRT) so callers still see a failure.
process.exit(
  result.status ?? (result.signal ? 128 + constants.signals[result.signal] : 1),
)
