#!/usr/bin/env node
/**
 * `ghostvue` executable. Setting `exitCode` (rather than calling
 * `process.exit`) lets pending output flush.
 */
import { runCli } from './cli.js'

// A reader that stops early, as in `ghostvue detect | head -1`, is no failure.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code !== 'EPIPE') throw error
})

process.exitCode = await runCli({
  args: process.argv.slice(2),
  cwd: process.cwd(),
  env: process.env,
  stdout: process.stdout,
  stderr: process.stderr,
})
