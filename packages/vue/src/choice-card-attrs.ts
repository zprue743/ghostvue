/**
 * Attribute split shared by GhostRadioCard and GhostCheckboxCard. Internal; not
 * exported from the package.
 *
 * A card replaces a plain item or member without moving the consumer's wiring,
 * so only the keys that style the card itself stay on the `<label>` root.
 * Everything else (id, name, aria-*, data-*, listeners) reaches the inner
 * input through that part's own fallthrough rules.
 */
const ROOT_KEYS = new Set(['class', 'style', 'data-visual-state'])

const LABELLEDBY_KEYS = new Set(['aria-labelledby', 'ariaLabelledby'])
const DESCRIBEDBY_KEYS = new Set(['aria-describedby', 'ariaDescribedby'])

export interface ChoiceCardAttrs {
  root: Record<string, unknown>
  input: Record<string, unknown>
}

export function splitChoiceCardAttrs(
  attrs: Readonly<Record<string, unknown>>,
  ids: { label: string; description: string | undefined },
  dropKeys: ReadonlySet<string> = new Set(),
): ChoiceCardAttrs {
  const root: Record<string, unknown> = {}
  const input: Record<string, unknown> = {}
  let labelledBy: string | undefined
  let describedBy: string | undefined

  for (const [key, value] of Object.entries(attrs)) {
    if (ROOT_KEYS.has(key)) {
      root[key] = value
    } else if (LABELLEDBY_KEYS.has(key)) {
      labelledBy = typeof value === 'string' && value.trim() ? value : undefined
    } else if (DESCRIBEDBY_KEYS.has(key)) {
      describedBy =
        typeof value === 'string' && value.trim() ? value : undefined
    } else if (!dropKeys.has(key)) {
      input[key] = value
    }
  }

  // Without an explicit aria-labelledby the wrapping <label> would name the
  // input with the whole card's text, description included. A consumer value
  // replaces the generated one rather than joining it, so the name stays theirs.
  input['aria-labelledby'] = labelledBy ?? ids.label
  const described = [ids.description, describedBy].filter(Boolean).join(' ')
  input['aria-describedby'] = described || undefined

  return { root, input }
}
