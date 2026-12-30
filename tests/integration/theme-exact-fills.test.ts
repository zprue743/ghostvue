import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { readRecipeFiles } from '../support/recipe-styles'

/*
 * A theme can give a button an exact color that is hard to read on the page
 * (ADR 0008, "Button fills"). A recipe reads that color only behind a label.
 * Everywhere else it reads `--_ghost-accent-<tone>`, with the token as fallback.
 */

const sheets: Record<string, string> = {
  ...(await readRecipeFiles(process.cwd())),
  recipes: await readFile(
    resolve(process.cwd(), 'packages/themes/src/recipes.css'),
    'utf8',
  ),
}

const FILL = /^--ghost-action-(?:primary|neutral|danger)-(?:bg|border)/u

/** Every read of a tone's fill or edge that has no accent in front of it. */
function exactReads(source: string): string[] {
  const css = source
    .replaceAll(/\/\*[\s\S]*?\*\//gu, '')
    .replaceAll(/\s+/gu, ' ')
    .replaceAll(
      /var\( ?--_ghost-(?:[\w-]+-)?accent(?:-\w+)?, var\(--[\w-]+\) ?\)/gu,
      'accent',
    )
  // A recipe passes the tone on through private properties of its own.
  const wired = new Set(
    [...css.matchAll(/(--_ghost-[\w-]+): var\((--[\w-]+)\)/gu)]
      .filter(([, , source = '']) => FILL.test(source))
      .map(([, name = '']) => name),
  )
  const counts = new Map<string, number>()
  for (const [, property = '', value = ''] of css.matchAll(
    /([\w-]+): ([^;{}]+);/gu,
  )) {
    for (const [, name = ''] of value.matchAll(/var\( ?(--[\w-]+)/gu)) {
      if (!FILL.test(name) && !wired.has(name)) continue
      const read = `${property} < ${name}`
      counts.set(read, (counts.get(read) ?? 0) + 1)
    }
  }
  return [...counts].map(([read, count]) => `${read} (${String(count)})`)
}

describe('recipes and exact button fills', () => {
  // Each line is a place that shows a bright exact fill as it is. Add one only
  // for the fill or edge of an area with a label or mark in `action.<tone>.fg`.
  // For text, lines, bars and tints read the accent instead.
  it('read the exact color only for filled areas', () => {
    const reads = Object.entries(sheets)
      .map(([name, css]) => [name, exactReads(css)] as const)
      .filter(([, list]) => list.length > 0)
    expect(Object.fromEntries(reads)).toMatchInlineSnapshot(`
      {
        "alert-dialog": [
          "--ghost-button-background < --ghost-action-danger-bg (1)",
          "--ghost-button-border-color < --ghost-action-danger-border (1)",
          "--ghost-button-background < --ghost-action-neutral-bg (1)",
          "--ghost-button-border-color < --ghost-action-neutral-border (1)",
        ],
        "badge": [
          "--_ghost-badge-tone-color < --ghost-action-neutral-bg (1)",
          "--_ghost-badge-tone-border < --ghost-action-neutral-border (1)",
          "--_ghost-badge-tone-color < --ghost-action-primary-bg (1)",
          "--_ghost-badge-tone-border < --ghost-action-primary-border (1)",
          "--_ghost-badge-tone-color < --ghost-action-danger-bg (1)",
          "--_ghost-badge-tone-border < --ghost-action-danger-border (1)",
          "--_ghost-badge-color < --_ghost-badge-tone-color (2)",
          "--_ghost-badge-background < --_ghost-badge-tone-color (1)",
          "--_ghost-badge-border-color < --_ghost-badge-tone-border (1)",
        ],
        "button": [
          "--_ghost-button-tone-color < --ghost-action-primary-bg (1)",
          "--_ghost-button-tone-border < --ghost-action-primary-border (1)",
          "--_ghost-button-background < --_ghost-button-tone-color (1)",
          "--_ghost-button-border-color < --_ghost-button-tone-border (1)",
          "--_ghost-button-tone-color < --ghost-action-neutral-bg (1)",
          "--_ghost-button-tone-border < --ghost-action-neutral-border (1)",
          "--_ghost-button-tone-color < --ghost-action-danger-bg (1)",
          "--_ghost-button-tone-border < --ghost-action-danger-border (1)",
        ],
        "calendar": [
          "background-color < --ghost-action-primary-bg (1)",
          "border-color < --ghost-action-primary-border (1)",
        ],
        "chat-message": [
          "--_ghost-chat-message-bubble-bg < --ghost-action-primary-bg (1)",
          "background-color < --_ghost-chat-message-bubble-bg (1)",
        ],
        "checkbox": [
          "--_ghost-checkbox-tone-color < --ghost-action-primary-bg (1)",
          "--_ghost-checkbox-tone-border < --ghost-action-primary-border (1)",
          "--_ghost-checkbox-tone-color < --ghost-action-neutral-bg (1)",
          "--_ghost-checkbox-tone-border < --ghost-action-neutral-border (1)",
          "--_ghost-checkbox-tone-color < --ghost-action-danger-bg (1)",
          "--_ghost-checkbox-tone-border < --ghost-action-danger-border (1)",
          "--_ghost-checkbox-fill < --_ghost-checkbox-tone-color (2)",
        ],
        "editable": [
          "background < --ghost-action-primary-bg (1)",
          "border-color < --ghost-action-primary-border (1)",
        ],
        "file-upload": [
          "--_ghost-file-upload-trigger-bg < --ghost-action-neutral-bg (1)",
          "--_ghost-file-upload-trigger-border < --ghost-action-neutral-border (1)",
          "background-color < --_ghost-file-upload-trigger-bg (1)",
          "border < --_ghost-file-upload-trigger-border (1)",
          "--_ghost-file-upload-trigger-bg < --ghost-action-neutral-bg-hover (1)",
          "--_ghost-file-upload-trigger-bg < --ghost-action-neutral-bg-active (1)",
        ],
        "gantt": [
          "background-color < --ghost-action-primary-bg (1)",
          "background-color < --ghost-action-neutral-bg (1)",
        ],
        "inline-alert": [
          "--_ghost-inline-alert-tone-color < --ghost-action-neutral-bg (1)",
          "--_ghost-inline-alert-tone-border < --ghost-action-neutral-border (1)",
          "--_ghost-inline-alert-tone-color < --ghost-action-primary-bg (1)",
          "--_ghost-inline-alert-tone-border < --ghost-action-primary-border (1)",
          "--_ghost-inline-alert-tone-color < --ghost-action-danger-bg (1)",
          "--_ghost-inline-alert-tone-border < --ghost-action-danger-border (1)",
          "--_ghost-inline-alert-background < --_ghost-inline-alert-tone-color (1)",
          "--_ghost-inline-alert-border-color < --_ghost-inline-alert-tone-border (1)",
        ],
        "pagination": [
          "background-color < --ghost-action-primary-bg (1)",
          "border-color < --ghost-action-primary-border (1)",
        ],
        "recipes": [
          "background < --ghost-action-primary-bg (1)",
        ],
        "stepper": [
          "background-color < --ghost-action-primary-bg (1)",
          "border-color < --ghost-action-primary-border (1)",
          "background-color < --ghost-action-danger-bg (1)",
          "border-color < --ghost-action-danger-border (1)",
        ],
        "switch": [
          "background-color < --_ghost-switch-track (1)",
          "--_ghost-switch-track < --ghost-action-primary-bg (1)",
          "--_ghost-switch-track < --ghost-action-neutral-bg (1)",
          "--_ghost-switch-track < --ghost-action-danger-bg (1)",
        ],
        "tag": [
          "--_ghost-tag-tone < --ghost-action-neutral-bg (1)",
          "--_ghost-tag-line < --ghost-action-neutral-border (1)",
          "--_ghost-tag-tone < --ghost-action-primary-bg (1)",
          "--_ghost-tag-line < --ghost-action-primary-border (1)",
          "--_ghost-tag-tone < --ghost-action-danger-bg (1)",
          "--_ghost-tag-line < --ghost-action-danger-border (1)",
          "--_ghost-tag-background < --_ghost-tag-tone (1)",
          "--_ghost-tag-border < --_ghost-tag-line (1)",
        ],
        "tags-input": [
          "background < --ghost-action-neutral-bg (1)",
          "background < --ghost-action-neutral-bg-hover (1)",
        ],
        "toast": [
          "--_ghost-toast-tone-color < --ghost-action-neutral-bg (1)",
          "--_ghost-toast-tone-border < --ghost-action-neutral-border (1)",
          "--_ghost-toast-tone-color < --ghost-action-primary-bg (1)",
          "--_ghost-toast-tone-border < --ghost-action-primary-border (1)",
          "--_ghost-toast-tone-color < --ghost-action-danger-bg (1)",
          "--_ghost-toast-tone-border < --ghost-action-danger-border (1)",
          "--_ghost-toast-background < --_ghost-toast-tone-color (1)",
          "--_ghost-toast-border-color < --_ghost-toast-tone-border (1)",
        ],
        "tree": [
          "background-color < --ghost-action-primary-bg (1)",
          "border-color < --ghost-action-primary-border (1)",
        ],
      }
    `)
  })
})
