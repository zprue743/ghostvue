/** @vitest-environment node */

import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { Linter } from 'eslint'
import vue from 'eslint-plugin-vue'
import { check, resolveConfig } from 'prettier'
import { describe, expect, it } from 'vitest'

import ghostvue from '../../packages/eslint-plugin/src/index.js'
import { builtInTools } from '../../packages/mcp/src/cli.js'
import {
  AI_AGENTS_GUIDE_PATH,
  CHECKOUT_PLACEHOLDER,
  extractFences,
  extractMcpLaunchSnippets,
  mentionedEslintRuleIds,
  mentionedMcpToolNames,
  resolveMcpLaunch,
} from '../../scripts/lib/ai-agents-guide.js'
import {
  findMcpVersionPins,
  MCP_VERSION_PIN_PATHS,
  syncMcpVersionPins,
} from '../../scripts/sync-mcp-version-pins.mjs'

// GHO-48: the consumer AI agents guide is copy-paste material, so its
// snippets are checked against the real packages. These checks need no build;
// `pnpm agents-guide` (verify:build) also launches the built server the way
// each snippet does.

const root = process.cwd()
const guide = await readFile(join(root, AI_AGENTS_GUIDE_PATH), 'utf8')
const mcpPackageDirectory = join(root, 'packages/mcp')
const mcpPackage = JSON.parse(
  await readFile(join(mcpPackageDirectory, 'package.json'), 'utf8'),
) as { name: string; version: string; bin: Record<string, string> }
const eslintPackage = JSON.parse(
  await readFile(join(root, 'packages/eslint-plugin/package.json'), 'utf8'),
) as { name: string }

const pkg = {
  name: mcpPackage.name,
  bin: mcpPackage.bin,
  packageDirectory: mcpPackageDirectory,
  repositoryRoot: root,
}

describe('AI agents guide MCP snippets', () => {
  const snippets = extractMcpLaunchSnippets(guide)

  it('configures every documented host', () => {
    expect(new Set(snippets.map((snippet) => snippet.host))).toEqual(
      new Set([
        'Claude Code',
        'Cursor',
        'VS Code (GitHub Copilot)',
        'Windsurf',
        'Codex CLI',
        'Claude Desktop',
        'Faster start without `npx`',
        'Run from a checkout',
      ]),
    )
    expect(new Set(snippets.map((snippet) => snippet.format))).toEqual(
      new Set(['json', 'toml', 'cli']),
    )
  })

  it('launches the package bin, pinned to the package version', () => {
    const versions = new Set<string>()
    for (const snippet of snippets) {
      const launch = resolveMcpLaunch(snippet, pkg)
      expect(launch.binPath, snippet.host).toBe(
        join(mcpPackageDirectory, 'dist/bin.js'),
      )
      if (launch.pinnedVersion) versions.add(launch.pinnedVersion)
    }
    expect([...versions]).toEqual([mcpPackage.version])
  })

  it('mentions exactly the tools the server registers', () => {
    expect(mentionedMcpToolNames(guide)).toEqual(
      builtInTools.map((tool) => tool.name).sort(),
    )
  })

  it('documents expectedGhostvueVersion, which every tool accepts', () => {
    expect(guide).toContain('`expectedGhostvueVersion`')
    for (const tool of builtInTools) {
      expect(
        Object.keys(tool.descriptor.inputSchema.properties ?? {}),
        tool.name,
      ).toContain('expectedGhostvueVersion')
    }
  })
})

describe('@ghostvue/mcp version pins', () => {
  it.each(MCP_VERSION_PIN_PATHS)(
    '%s pins the package version',
    async (path) => {
      const pins = findMcpVersionPins(await readFile(join(root, path), 'utf8'))
      expect(pins.length).toBeGreaterThan(0)
      expect(
        [...new Set(pins)],
        'run `node scripts/sync-mcp-version-pins.mjs` to update the examples',
      ).toEqual([mcpPackage.version])
    },
  )

  it('pins every launch command in the package README', async () => {
    const readme = await readFile(
      join(mcpPackageDirectory, 'README.md'),
      'utf8',
    )
    const snippets = extractMcpLaunchSnippets(readme)
    expect(snippets).toHaveLength(2)
    for (const snippet of snippets) {
      expect(resolveMcpLaunch(snippet, pkg).pinnedVersion).toBe(
        mcpPackage.version,
      )
    }
  })

  it('runs after `pnpm changeset version`', async () => {
    const { scripts } = JSON.parse(
      await readFile(join(root, 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> }
    expect(scripts['postchangeset']).toBe(
      'node scripts/sync-mcp-version-pins.mjs',
    )
  })

  it('keeps a page formatted when a candidate makes a config line too long', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-pins-'))
    try {
      const path = 'docs/tooling/mcp-server.md'
      const page = join(workspace, path)
      const setVersion = (version: string) =>
        writeFile(
          join(workspace, 'packages/mcp/package.json'),
          JSON.stringify({ version }),
        )
      for (const file of MCP_VERSION_PIN_PATHS) {
        await mkdir(dirname(join(workspace, file)), { recursive: true })
        await cp(join(root, file), join(workspace, file))
      }

      await cp(
        join(root, '.prettierrc.json'),
        join(workspace, '.prettierrc.json'),
      )

      await setVersion('1.0.0-rc.1')
      await syncMcpVersionPins(workspace)
      const candidate = await readFile(page, 'utf8')
      expect(candidate).toContain('@ghostvue/mcp@1.0.0-rc.1')
      expect(
        await check(candidate, {
          ...(await resolveConfig(page)),
          filepath: page,
        }),
      ).toBe(true)

      await setVersion(mcpPackage.version)
      await syncMcpVersionPins(workspace)
      expect(await readFile(page, 'utf8')).toBe(
        await readFile(join(root, path), 'utf8'),
      )
    } finally {
      await rm(workspace, { recursive: true, force: true })
    }
  })

  it('moves stale pins, prereleases included, to a raised version', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-pins-'))
    try {
      const write = async (path: string, content: string) => {
        await mkdir(dirname(join(workspace, path)), { recursive: true })
        await writeFile(join(workspace, path), content)
      }
      const page = (version: string) =>
        `"@ghostvue/mcp@${version}", \`@ghostvue/mcp@${version}\`. @ghostvue/mcp @ghostvue/vue@0.1.0\n`
      const [current, stale, prerelease] = MCP_VERSION_PIN_PATHS as [
        string,
        string,
        string,
      ]
      await write('packages/mcp/package.json', '{"version":"1.10.0"}')
      await write(current, page('1.10.0'))
      await write(stale, page('0.9.0'))
      await write(prerelease, page('1.10.0-next.2'))

      expect(await syncMcpVersionPins(workspace)).toEqual({
        version: '1.10.0',
        changed: [stale, prerelease],
      })
      for (const path of MCP_VERSION_PIN_PATHS) {
        expect(await readFile(join(workspace, path), 'utf8')).toBe(
          page('1.10.0'),
        )
      }
    } finally {
      await rm(workspace, { recursive: true, force: true })
    }
  })
})

describe('AI agents guide ESLint snippet', () => {
  const configFence = extractFences(guide).find(
    (fence) => fence.lang === 'js' && fence.body.includes(eslintPackage.name),
  )

  it('mentions only rule ids the plugin defines, and all of them', () => {
    expect(mentionedEslintRuleIds(guide)).toEqual(
      Object.keys(ghostvue.rules)
        .map((rule) => `ghostvue/${rule}`)
        .sort(),
    )
  })

  it('uses a config the plugin exports, and that config reports misuse', () => {
    expect(configFence?.body).toContain(
      `import ghostvue from '${eslintPackage.name}'`,
    )
    const configNames = [
      ...(configFence?.body ?? '').matchAll(/ghostvue\.configs\.(\w+)/g),
    ].map((match) => match[1])
    expect(configNames).toEqual(['recommended'])

    // The same array the snippet exports, built from the real modules.
    const config: Linter.Config[] = [
      ...vue.configs['flat/recommended'],
      ghostvue.configs.recommended,
    ]
    const messages = new Linter().verify(
      [
        '<script setup>',
        "import { GhostDialog } from '@ghostvue/themes'",
        '</script>',
        '<template><GhostDialog v-model="open" /></template>',
      ].join('\n'),
      config,
      'Fixture.vue',
    )
    expect(messages.map((message) => message.ruleId)).toContain(
      'ghostvue/no-undeclared-v-model',
    )
  })
})

describe('AI agents guide snippet parser', () => {
  const host = (body: string, lang = 'json') =>
    `### Host\n\n\`\`\`${lang}\n${body}\n\`\`\`\n`

  it('reads mcpServers, VS Code servers, Codex TOML, and claude mcp add', () => {
    const markdown = [
      host('{"mcpServers":{"ghostvue":{"command":"npx","args":["-y"]}}}'),
      host(
        '{"servers":{"ghostvue":{"type":"stdio","command":"ghostvue-mcp"}}}',
      ),
      host(
        '[mcp_servers.ghostvue]\ncommand = "npx"\nargs = ["-y", "x"]\n\n[other]\nargs = ["no"]',
        'toml',
      ),
      host('claude mcp add ghostvue -- npx -y -p a b', 'bash'),
      host('{"name":"not an MCP config"}'),
    ].join('\n')

    expect(extractMcpLaunchSnippets(markdown)).toEqual([
      { host: 'Host', format: 'json', command: 'npx', args: ['-y'] },
      { host: 'Host', format: 'json', command: 'ghostvue-mcp', args: [] },
      { host: 'Host', format: 'toml', command: 'npx', args: ['-y', 'x'] },
      {
        host: 'Host',
        format: 'cli',
        command: 'npx',
        args: ['-y', '-p', 'a', 'b'],
      },
    ])
  })

  it('rejects a config without a ghostvue server or with a non-stdio type', () => {
    expect(() =>
      extractMcpLaunchSnippets(host('{"mcpServers":{"other":{}}}')),
    ).toThrow('no "ghostvue" server')
    expect(() =>
      extractMcpLaunchSnippets(
        host('{"servers":{"ghostvue":{"type":"http","command":"x"}}}'),
      ),
    ).toThrow('must use stdio')
  })

  it('accepts an npx launch pinned to a release candidate', () => {
    const args = ['-y', '-p', '@ghostvue/mcp@1.0.0-rc.1', 'ghostvue-mcp']
    expect(resolveMcpLaunch({ command: 'npx', args }, pkg).pinnedVersion).toBe(
      '1.0.0-rc.1',
    )
  })

  it.each([
    ['another package', ['-y', '-p', '@ghostvue/vue@0.1.0', 'ghostvue-mcp']],
    ['an unknown bin', ['-y', '-p', '@ghostvue/mcp@0.1.0', 'ghostvue']],
    [
      'an unpinned version',
      ['-y', '-p', '@ghostvue/mcp@latest', 'ghostvue-mcp'],
    ],
    [
      'extra args',
      ['-y', '-p', '@ghostvue/mcp@0.1.0', 'ghostvue-mcp', '--http'],
    ],
  ])('rejects an npx launch of %s', (_case, args) => {
    expect(() => resolveMcpLaunch({ command: 'npx', args }, pkg)).toThrow()
  })

  it('accepts only the built bin path under the checkout placeholder', () => {
    expect(
      resolveMcpLaunch(
        {
          command: 'node',
          args: [`${CHECKOUT_PLACEHOLDER}/packages/mcp/dist/bin.js`],
        },
        pkg,
      ).binName,
    ).toBe('ghostvue-mcp')
    expect(() =>
      resolveMcpLaunch(
        {
          command: 'node',
          args: [`${CHECKOUT_PLACEHOLDER}/packages/mcp/src/bin.ts`],
        },
        pkg,
      ),
    ).toThrow('is not a @ghostvue/mcp bin file')
    expect(() =>
      resolveMcpLaunch({ command: 'ghostvue-mcp', args: ['--stdio'] }, pkg),
    ).toThrow('takes no args')
  })

  it('finds rule ids but not package names or paths', () => {
    expect(
      mentionedEslintRuleIds(
        '`ghostvue/no-unknown-props`, @ghostvue/vue, /to/ghostvue/packages, ghostvue/*',
      ),
    ).toEqual(['ghostvue/no-unknown-props'])
  })
})
