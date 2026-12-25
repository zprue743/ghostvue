import type { ExecFileSyncOptions } from 'node:child_process'

export function buildWorkspaceForSmoke(
  root: string,
  run?: (
    command: string,
    args?: string[],
    execOptions?: ExecFileSyncOptions,
  ) => string | Buffer,
): void
