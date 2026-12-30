/*
 * Build-time data for Theme Studio. JavaScript, because the project that checks
 * the types of the Studio has none for Node.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../../../../../../', import.meta.url)

/** @param {string} path */
function read(path) {
  return readFileSync(new URL(path, root), 'utf8')
}

export default {
  watch: [fileURLToPath(new URL('.changeset/*.md', root))],
  load() {
    /** @type {{ version: string }} */
    const { version: released } = JSON.parse(
      read('packages/themes/package.json'),
    )
    // The site can show master before its release. A release uses up all its
    // changesets, so one that is still there means that npm has something else.
    const unreleased = readdirSync(new URL('.changeset/', root))
      .filter((file) => file.endsWith('.md') && file !== 'README.md')
      .some((file) =>
        read(`.changeset/${file}`)
          .split(/^---$/m)[1]
          ?.includes('@ghostvue/themes'),
      )
    return {
      label: unreleased ? `${released} with unreleased changes` : released,
      released,
      unreleased,
    }
  },
}
