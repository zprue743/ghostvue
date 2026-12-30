/** Puts a file into the person's downloads. */
export function saveFile(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  // Outside the document, where the docs' own handler of links does not see it.
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // The browser may start to read only after this task.
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 10_000)
}
