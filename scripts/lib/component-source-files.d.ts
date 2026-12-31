export interface SourceGraph {
  /** Repository paths of every file the named components load. */
  filesOf(packageName: string, names: readonly string[]): Set<string>
}

export function createSourceGraph(repositoryRoot: string): SourceGraph
