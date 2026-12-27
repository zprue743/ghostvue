/**
 * Minimum V8 heap limit, in MiB, for the VitePress docs build.
 *
 * Node sizes its default heap from system memory and its own version, so the
 * same build gets several GiB on a 16 GB CI runner but about 2 GiB on a 7 GB
 * machine, where bundling the docs aborts with "JavaScript heap out of
 * memory". This is a floor, not a fixed size: a machine whose default is
 * already larger keeps it, so CI never builds with less headroom than before.
 *
 * With 716 pages on Vite 6 the build's heap peaks near 6.7 GiB, above Node's
 * own 4 GiB default on a 16 GB CI runner. It grows with every page. To measure it,
 * run the VitePress build with `node --trace-gc`.
 */
export const DOCS_BUILD_HEAP_MB = 8192

// Node accepts `-` or `_` between the words of a V8 flag, NODE_OPTIONS can
// pass the value after `=` or as the next word, and a token may be wrapped in
// double quotes.
const HEAP_FLAG = /(?:^|\s)"?--max[-_]old[-_]space[-_]size(?:=|\s|"|$)/

/**
 * Return the NODE_OPTIONS value for the docs build.
 *
 * A heap size the caller already set wins, so a contributor who needs more (or
 * less) memory can still override it from the environment. Otherwise the heap
 * is raised to DOCS_BUILD_HEAP_MB only when Node's default is below it. Other
 * options are kept as they are.
 *
 * @param {string | undefined} nodeOptions current NODE_OPTIONS value
 * @param {number} defaultHeapMb this Node's default heap limit in MiB, from
 *   `v8.getHeapStatistics().heap_size_limit`
 * @returns {string}
 */
export function docsBuildNodeOptions(nodeOptions, defaultHeapMb) {
  const current = (nodeOptions ?? '').trim()
  if (HEAP_FLAG.test(current) || defaultHeapMb >= DOCS_BUILD_HEAP_MB) {
    return current
  }
  return [current, `--max-old-space-size=${DOCS_BUILD_HEAP_MB}`]
    .filter(Boolean)
    .join(' ')
}

/**
 * Whether a failed child exit looks like a V8 heap abort. V8 calls `abort()`
 * when it runs out of heap, which surfaces as SIGABRT on the process itself or
 * as exit status 134 (128 + SIGABRT) through a wrapper such as `pnpm exec`.
 *
 * @param {{ status?: number | null, signal?: NodeJS.Signals | null }} exit
 * @returns {boolean}
 */
export function isHeapAbort({ status, signal }) {
  return signal === 'SIGABRT' || status === 134
}
