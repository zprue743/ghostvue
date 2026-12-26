import type { TypeNode } from 'typescript'

/** Exported type aliases by name; `null` when two files define the name. */
export type TypeAliases = Map<string, TypeNode | null>

export function readTypeAliases(
  directories: readonly string[],
): Promise<TypeAliases>

export function propLiterals(
  type: string,
  aliases: TypeAliases,
): string[] | null
