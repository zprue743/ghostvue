#!/usr/bin/env node
/**
 * First-publish readiness gate for `@ghostvue/mcp` (GHO-232). Run after
 * `pnpm build`:
 *
 *   pnpm mcp:packed                 # part of `pnpm verify:build`
 *   node scripts/mcp-packed-smoke.mjs --ensure-built
 *
 * 1. Packs the package with `pnpm pack` and checks that the tarball holds
 *    `dist/` and the changelog only (GHO-17 plan §4).
 * 2. Installs the tarball with `pnpm install --prod` into a scratch project
 *    outside the monorepo and gates the production `node_modules` size,
 *    excluding the bundled `dist/assets/`, at 18 MiB (plan §7). The report
 *    goes to stdout and, in GitHub Actions, the job summary.
 * 3. Starts the installed `ghostvue-mcp` bin over stdio with every proxy
 *    variable pointed at a closed local port, lists the six tools, and calls
 *    each one once (plan §9), checking that every `ghostvue.manifestSchemaId`
 *    stamp is the hosted schema URL (GHO-217). Then repeats each call as a
 *    one-shot command and requires the same payload, and runs every command
 *    that the packed skill for agents, `dist/SKILL.md`, shows.
 * 4. Measures the answers for every public component and example against
 *    `packages/mcp/test/contract/response-limits.json`, and runs the
 *    compatibility matrix (docs/plans/mcp-compact-protocol.md §7 and §8).
 *
 * Nothing is published; the package stays `"private": true`.
 */
import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import {
  appendFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import {
  CONSUMER_SKILL_PATH,
  PUBLISHED_SKILL_PATH,
  skillLookups,
} from './lib/consumer-skill.js'
import {
  COMPACT_TOOLS,
  checkContractMatrix,
  checkOlderHosts,
  checkResponseLimits,
} from './lib/mcp-contract.js'
import {
  apparentSize,
  evaluateInstallSize,
  openMcpSession,
  publishedContentProblems,
  renderInstallSizeReport,
  runMcpCommandSmoke,
  runMcpStdioSmoke,
} from './lib/mcp-packed.js'
import { execPackageManagerSync } from './lib/package-manager.js'
import { buildWorkspaceForSmoke } from './lib/smoke-build.js'
import { ensureWorkspaceBuilt } from './lib/workspace-build-lock.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const packageDirectory = join(root, 'packages', 'mcp')

/**
 * An environment in which any proxy-aware network call fails fast, so the
 * smoke test shows the server answers from its bundle alone.
 *
 * @returns {NodeJS.ProcessEnv}
 */
function offlineEnv() {
  /** @type {NodeJS.ProcessEnv} */
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (/^(https?|all|no)_proxy$/i.test(key)) continue
    env[key] = value
  }
  const closedPort = 'http://127.0.0.1:9'
  env.HTTP_PROXY = closedPort
  env.HTTPS_PROXY = closedPort
  env.ALL_PROXY = closedPort
  // Node 22.21+/24 route fetch and http(s) through these when set.
  env.NODE_USE_ENV_PROXY = '1'
  return env
}

const temporary = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-packed-'))
try {
  const mcpBuilt = () =>
    existsSync(join(packageDirectory, 'dist', 'assets', 'bundle.json'))
  if (!mcpBuilt()) {
    if (!process.argv.includes('--ensure-built')) {
      throw new Error('@ghostvue/mcp is not built. Run `pnpm build` first.')
    }
    ensureWorkspaceBuilt({
      root,
      isBuilt: mcpBuilt,
      build: () => {
        buildWorkspaceForSmoke(root)
      },
    })
  }

  // 1. Published contents.
  const packDirectory = join(temporary, 'pack')
  await mkdir(packDirectory)
  execPackageManagerSync(
    'pnpm',
    ['pack', '--pack-destination', packDirectory],
    { cwd: packageDirectory, stdio: 'pipe' },
  )
  const [archive] = (await readdir(packDirectory)).filter((file) =>
    file.endsWith('.tgz'),
  )
  if (!archive) throw new Error('pnpm pack produced no @ghostvue/mcp tarball')
  const tarball = join(packDirectory, archive)
  const entries = execFileSync('tar', ['-tzf', archive], {
    cwd: packDirectory,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split(/\r?\n/)
    .filter(Boolean)
  const contentProblems = publishedContentProblems(entries)
  if (contentProblems.length) {
    throw new Error(
      `@ghostvue/mcp tarball contents:\n- ${contentProblems.join('\n- ')}`,
    )
  }
  console.log(
    `Packed ${archive}: ${String(entries.length)} entries, dist/ and the changelog only.`,
  )

  // 2. Installed size of a consumer's production install.
  const consumer = join(temporary, 'consumer')
  await mkdir(consumer)
  await writeFile(
    join(consumer, 'package.json'),
    `${JSON.stringify(
      {
        name: 'ghostvue-mcp-packed-consumer',
        private: true,
        dependencies: { '@ghostvue/mcp': `file:${tarball}` },
      },
      null,
      2,
    )}\n`,
  )
  // No lockfile: the consumer resolves dependency ranges as a real install
  // would. `CI` makes pnpm default to a frozen lockfile, so opt out.
  execPackageManagerSync(
    'pnpm',
    [
      'install',
      '--prod',
      '--ignore-scripts',
      '--ignore-workspace',
      '--no-frozen-lockfile',
    ],
    { cwd: consumer, stdio: 'pipe' },
  )
  const nodeModules = join(consumer, 'node_modules')
  const installed = await realpath(join(nodeModules, '@ghostvue', 'mcp'))
  const assets = join(installed, 'dist', 'assets')
  const totalBytes = await apparentSize(nodeModules)
  const assetBytes = await apparentSize(assets)
  const packageCount = (
    await readdir(join(nodeModules, '.pnpm'), { withFileTypes: true })
  ).filter(
    (entry) => entry.isDirectory() && entry.name !== 'node_modules',
  ).length
  const measurement = { totalBytes, assetBytes, packageCount }
  const report = renderInstallSizeReport(measurement)
  console.log(`\n${report}`)
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
  }
  if (!evaluateInstallSize(measurement).withinBudget) {
    throw new Error('@ghostvue/mcp production node_modules exceed 18 MiB.')
  }

  // 3. Stdio smoke test of the installed bin.
  const { assetBundleId } = JSON.parse(
    await readFile(join(assets, 'bundle.json'), 'utf8'),
  )
  // The stamp must name the hosted schema URL from the canonical schema, not
  // whatever the bundle happens to carry (ADR 0006, GHO-217).
  const { $id: manifestSchemaId } = JSON.parse(
    await readFile(
      join(root, 'schemas', 'component-manifest.schema.json'),
      'utf8',
    ),
  )
  const bin = join(installed, 'dist', 'bin.js')
  const launch = {
    // The `.bin` shim exercises the `bin` link and shebang; Windows shims are
    // `.cmd` files that `spawn` cannot run without a shell.
    ...(process.platform === 'win32'
      ? { command: process.execPath, args: [bin] }
      : { command: join(nodeModules, '.bin', 'ghostvue-mcp') }),
    // Outside the monorepo, so nothing but the installed package is readable
    // by relative path.
    cwd: consumer,
    env: offlineEnv(),
  }
  const smoke = await runMcpStdioSmoke({
    ...launch,
    assetBundleId,
    manifestSchemaId,
  })
  console.log(
    `ghostvue-mcp stdio smoke passed offline: listed ${smoke.tools.join(', ')}; called ${smoke.calls.join(', ')}; manifestSchemaId ${manifestSchemaId}.`,
  )
  const commands = await runMcpCommandSmoke({
    ...launch,
    results: smoke.results,
  })
  console.log(`One-shot commands match the server: ${commands.join(', ')}.`)
  const skill = await readFile(join(installed, PUBLISHED_SKILL_PATH), 'utf8')
  if (skill !== (await readFile(join(root, CONSUMER_SKILL_PATH), 'utf8'))) {
    throw new Error(`The packed skill is not ${CONSUMER_SKILL_PATH}.`)
  }
  const lookups = skillLookups(skill)
  await Promise.all(
    lookups.map((words) =>
      promisify(execFile)(
        launch.command,
        [...('args' in launch ? launch.args : []), ...words],
        { ...launch, maxBuffer: 64 * 1024 * 1024 },
      ),
    ),
  )
  console.log(
    `Every command in the packed SKILL.md answered: ${String(lookups.length)}.`,
  )

  // 4. Response limits and compatibility.
  const contractFile = async (/** @type {string} */ name) =>
    JSON.parse(
      await readFile(join(packageDirectory, 'test', 'contract', name), 'utf8'),
    )
  /** @type {{ pages: { link: string }[] }} */
  const docsPages = JSON.parse(
    await readFile(
      join(packageDirectory, 'dist', 'assets', 'docs', 'pages.json'),
      'utf8',
    ),
  )
  const session = await openMcpSession(launch)
  try {
    /** @type {import('./lib/mcp-contract.d.ts').CallMcpTool} */
    const call = async (name, args) =>
      /** @type {import('./lib/mcp-contract.d.ts').McpToolResult} */ (
        /** @type {unknown} */ (
          await session.request('tools/call', { name, arguments: args })
        )
      )
    const limits = await checkResponseLimits(
      call,
      await contractFile('response-limits.json'),
      {
        tools: /** @type {{ name: string }[]} */ (
          (await session.request('tools/list')).tools
        ),
        docsLinks: docsPages.pages.map((page) => page.link),
      },
    )
    for (const [name, answer] of Object.entries(limits.measured)) {
      console.log(
        `${name}: largest ${String(answer.largest)} bytes of ${String(answer.count)} answers, ${answer.request}`,
      )
    }
    const matrix = await checkContractMatrix(call, {
      outputSchemas: await contractFile('output-schemas-1.0.0.json'),
      tools: COMPACT_TOOLS,
    })
    const older = await checkOlderHosts((handshake) =>
      openMcpSession({ ...launch, ...handshake }),
    )
    const contractProblems = [
      ...limits.problems,
      ...matrix.problems,
      ...older.problems,
    ]
    if (contractProblems.length) {
      throw new Error(
        `@ghostvue/mcp tool contract:\n- ${contractProblems.join('\n- ')}`,
      )
    }
    console.log(
      `Response limits and ${String(matrix.passed.length + older.passed.length)} compatibility cases passed.`,
    )
  } finally {
    await session.close()
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await rm(temporary, { recursive: true, force: true })
}
