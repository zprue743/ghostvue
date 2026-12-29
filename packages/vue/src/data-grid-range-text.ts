/*
 * The text of a rectangle of cells, as spreadsheets read and write it on the
 * clipboard: tabs between cells and line breaks between rows
 * (docs/components/data-grid-spec.md#grid-ranges-contract). A cell with a tab,
 * a line break or a quotation mark is put in quotation marks, and those inside
 * it are doubled. Nothing is trimmed or guarded against formulas, so a copy
 * pastes back unchanged.
 */

export function writeCellText(rows: readonly (readonly string[])[]): string {
  const text = rows
    .map((row) =>
      row
        .map((cell) =>
          /[\t\r\n"]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell,
        )
        .join('\t'),
    )
    .join('\n')
  // A reader drops one line break at the end, so an empty last line needs its
  // own. Only a single column can end with one.
  return rows.at(-1)?.join('\t') === '' ? `${text}\n` : text
}

/**
 * One cell and what ends it. A quotation mark that does not open and close the
 * whole cell is part of its text, as in `5" pipe`.
 */
const CELL = /(?:"([^"]*(?:""[^"]*)*)"|([^\t\r\n]*))(\t|\r\n?|\n|$)/y

/**
 * The cells of a text, row by row. Rows can differ in length. Spreadsheets end
 * a copy with a line break, so one at the end starts no row.
 */
export function readCellText(text: string): string[][] {
  let row: string[] = []
  const rows = [row]
  CELL.lastIndex = 0
  for (;;) {
    const match = CELL.exec(text)
    row.push(match?.[1]?.replaceAll('""', '"') ?? match?.[2] ?? '')
    const end = match?.[3]
    if (!end) return rows
    if (end === '\t') continue
    if (CELL.lastIndex === text.length) return rows
    rows.push((row = []))
  }
}
