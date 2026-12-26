/*
 * Types of the named exports in markdown.vue's plain `<script lang="ts">`
 * block, for TypeScript programs that do not compile SFCs. See
 * data-table/csv-export.d.vue.ts.
 */
export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; language: string; code: string; closed: boolean }

export interface InlinePart {
  type: 'text' | 'code' | 'link'
  text: string
  href?: string
}

export declare function withoutUndecidedLine(source: string): string

export declare function readBlocks(source: string): Block[]

export declare function readInline(source: string): InlinePart[]
