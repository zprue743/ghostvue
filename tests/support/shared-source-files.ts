import type ts from 'typescript'

type TypeScript = typeof ts

/**
 * `typescript` for a test whose code starts many small programs.
 *
 * Every program parses the standard library again, about a second under
 * coverage, while the file a test looks at has a few lines. Programs made here
 * share a parsed file as long as its text and its language settings are the
 * same, which is how the TypeScript language service shares files too. Type
 * checking itself is not shared.
 *
 * ```ts
 * vi.mock('typescript', async (importOriginal) => {
 *   const { shareSourceFiles } = await import('../support/shared-source-files')
 *   return shareSourceFiles(await importOriginal())
 * })
 * ```
 */
export function shareSourceFiles({
  default: typescript,
}: {
  default: TypeScript
}): { default: TypeScript } {
  const files = new Map<string, ts.SourceFile>()

  function createProgram(
    rootNames: readonly string[],
    options: ts.CompilerOptions,
  ): ts.Program {
    const host = typescript.createCompilerHost(options)
    const settings = JSON.stringify(options)
    host.getSourceFile = (fileName, languageVersionOrOptions) => {
      const text = host.readFile(fileName)
      if (text === undefined) return undefined
      const key = JSON.stringify([fileName, settings, languageVersionOrOptions])
      const known = files.get(key)
      if (known?.text === text) return known
      const file = typescript.createSourceFile(
        fileName,
        text,
        languageVersionOrOptions,
      )
      files.set(key, file)
      return file
    }
    return typescript.createProgram(rootNames, options, host)
  }

  return { default: { ...typescript, createProgram } as TypeScript }
}
