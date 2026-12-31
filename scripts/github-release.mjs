import { execFileSync, spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { distributionTag } from './publish-release.mjs'
import { publishableWorkspacePackages } from './workspace-packages.mjs'

function changelogSection(markdown, version) {
  const lines = markdown.split(/\r?\n/)
  const start = lines.indexOf(`## ${version}`)
  if (start === -1) throw new Error(`Missing changelog entry for ${version}.`)
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith('## '),
  )
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim()
}

/** How GitHub shows a release from each npm tag. */
const releaseFlags = {
  latest: ['--latest'],
  next: ['--prerelease', '--latest=false'],
  maintenance: ['--latest=false'],
}

const siblingBump = /^\s*- @ghostvue\/[\w-]+@[\w.-]+$/

// GitHub refuses a release body over 125,000 characters.
const maxNotesLength = 120_000

/** Split a changelog section into its headings and its list entries. */
function changelogBlocks(section) {
  const blocks = []
  for (const line of section.split('\n')) {
    const heading = line.startsWith('### ')
    if (heading || line.startsWith('- ')) {
      blocks.push({ heading, lines: [line] })
    } else if (blocks.length > 0) {
      blocks.at(-1).lines.push(line)
    }
  }
  return blocks.map(({ heading, lines }) => ({
    heading,
    text: lines.join('\n').trim(),
  }))
}

/**
 * Each entry appears once, under the first package that lists it, with the names
 * of the others. Bumps of sibling packages say nothing to a reader.
 */
export function releaseNotes({ intro, packages, version, changelogUrl }) {
  const owners = new Map()
  const parsed = packages.map(({ name, directory, section }) => {
    const blocks = changelogBlocks(section).filter(
      ({ text }) =>
        !text.startsWith('- Updated dependencies') &&
        !text.split('\n').every((line) => siblingBump.test(line)),
    )
    for (const { heading, text } of blocks) {
      if (heading) continue
      if (!owners.has(text)) owners.set(text, new Set())
      owners.get(text).add(name)
    }
    return { name, directory, blocks }
  })

  const render = (withEntries) =>
    [
      intro,
      ...parsed.map(({ name, directory, blocks }) => {
        const lines = [
          `## ${name}`,
          `[Install from npm](https://www.npmjs.com/package/${name}/v/${version}) · [Changelog](${changelogUrl(directory)})`,
        ]
        if (!withEntries) return lines.join('\n\n')
        let heading
        for (const block of blocks) {
          if (block.heading) {
            heading = block.text
            continue
          }
          const [first, ...others] = owners.get(block.text)
          if (first !== name) continue
          if (heading) lines.push(heading)
          heading = undefined
          const also = others.map((other) => `\`${other}\``).join(', ')
          lines.push(also ? `${block.text}\n\n  Also in ${also}.` : block.text)
        }
        return lines.join('\n\n')
      }),
    ].join('\n\n') + '\n'

  const notes = render(true)
  return notes.length <= maxNotesLength ? notes : render(false)
}

export async function createRelease({
  GITHUB_REF,
  GITHUB_REPOSITORY,
  GITHUB_SHA,
  GITHUB_RUN_ID,
  EXPECTED_VERSION,
}) {
  const channel = distributionTag(GITHUB_REF, EXPECTED_VERSION)
  const tag = `v${EXPECTED_VERSION}`
  const tagRef = `refs/tags/${tag}`
  const remote = execFileSync(
    'git',
    ['ls-remote', '--tags', 'origin', tagRef, `${tagRef}^{}`],
    {
      encoding: 'utf8',
    },
  ).trim()
  const refs = new Map(
    remote
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [sha, ref] = line.split('\t')
        return [ref, sha]
      }),
  )
  const target = refs.get(`${tagRef}^{}`) ?? refs.get(tagRef)
  if (target && target !== GITHUB_SHA)
    throw new Error(`${tag} points to a different commit.`)

  if (target) {
    const existing = spawnSync(
      'gh',
      [
        'release',
        'view',
        tag,
        '--repo',
        GITHUB_REPOSITORY,
        '--json',
        'isDraft,url',
      ],
      { encoding: 'utf8' },
    )
    if (existing.status === 0) {
      const release = JSON.parse(existing.stdout)
      if (release.isDraft)
        throw new Error(
          `${tag} has a draft release. Review it before continuing.`,
        )
      console.log(release.url)
      return
    }
  }

  const packages = await Promise.all(
    publishableWorkspacePackages.map(async ({ name, directory }) => ({
      name,
      directory,
      section: changelogSection(
        await readFile(`packages/${directory}/CHANGELOG.md`, 'utf8'),
        EXPECTED_VERSION,
      ),
    })),
  )
  const notes = releaseNotes({
    intro: `[Verified npm publication](https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID})`,
    packages,
    version: EXPECTED_VERSION,
    changelogUrl: (directory) =>
      `https://github.com/${GITHUB_REPOSITORY}/blob/${tag}/packages/${directory}/CHANGELOG.md`,
  })
  execFileSync(
    'gh',
    [
      'release',
      'create',
      tag,
      '--repo',
      GITHUB_REPOSITORY,
      '--target',
      GITHUB_SHA,
      '--title',
      `GhostVue ${EXPECTED_VERSION}`,
      '--notes-file',
      '-',
      ...releaseFlags[channel],
    ],
    { input: notes, stdio: ['pipe', 'inherit', 'inherit'] },
  )
}

if (import.meta.main) {
  await createRelease(process.env)
}
