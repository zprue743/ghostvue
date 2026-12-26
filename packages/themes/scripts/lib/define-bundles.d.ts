import type { BuildOptions, BuildResult } from 'esbuild'

export function bundleNodeDefine<Options extends BuildOptions>(
  options: Options,
): Promise<BuildResult<Options>>
export function bundleBrowserDefine<Options extends BuildOptions>(
  options: Options,
): Promise<BuildResult<Options>>
