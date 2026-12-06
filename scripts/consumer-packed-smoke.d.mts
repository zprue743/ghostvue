/** Options for `scripts/consumer-packed-smoke.mjs`. */
export interface ConsumerPackedOptions {
  /** Build the workspace first when artifacts are missing. */
  ensureBuilt: boolean
  /** Run just this consumer; null runs all three. */
  only: 'vite' | null
  /** Absolute directory to install into and leave in place; null uses a removed scratch directory. */
  keep: string | null
}

export function parseConsumerPackedArgs(
  argv: string[],
  cwd?: string,
): ConsumerPackedOptions
