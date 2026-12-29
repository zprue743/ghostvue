# @ghostvue/mcp

Read-only [Model Context Protocol](https://modelcontextprotocol.io/) server
that lets AI coding agents look up GhostVue components, prop and slot
contracts, runnable examples, docs, and design tokens. It runs offline over
stdio: everything it serves is bundled into the package, so answers match the
GhostVue version you install.

| Tool              | Returns                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| `list_components` | Components by name or purpose, with the packages that export them                |
| `get_component`   | How to use components and their parts: import, stylesheets, props, slots, events |
| `get_examples`    | A component's examples, and the `.vue` source of one by id                       |
| `search_docs`     | Ranked hits with snippets from the ghostvue.dev pages                            |
| `get_doc`         | One of those pages, or one section of it, as Markdown                            |
| `get_tokens`      | Design tokens from `@ghostvue/themes`, by name or prefix                         |

## Usage

Node 22 or later is required. Register the server with your agent host; for
Claude Code:

```bash
claude mcp add ghostvue -- npx -y -p @ghostvue/mcp@0.10.0 ghostvue-mcp
```

Hosts that read an `mcpServers` JSON file (Cursor, Claude Desktop) take:

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "npx",
      "args": ["-y", "-p", "@ghostvue/mcp@0.10.0", "ghostvue-mcp"]
    }
  }
}
```

Pin the same version as the `@ghostvue/vue` and `@ghostvue/themes` packages
in your app (for example `@ghostvue/mcp@0.10.0`) so the manifests and tokens
match the components you use.

`ghostvue-mcp --help` prints this setup and the tool names, and
`ghostvue-mcp --version` prints the package version. With no arguments the
program serves MCP and waits for a client.

## Command-line lookups

For scripts, and for agents whose host cannot attach an MCP server, each tool
is also a command that prints its result as JSON and exits. Install the package in
your project first:

```bash
npm install --save-dev @ghostvue/mcp@0.10.0
npx ghostvue-mcp get-component GhostSelect --package @ghostvue/themes
npx ghostvue-mcp get-examples --component select
npx ghostvue-mcp get-examples --id select/billing-preferences
npx ghostvue-mcp search-docs "color mode"
npx ghostvue-mcp get-doc /components/select#forms-and-reset
```

Options are the tool's inputs in kebab case; `ghostvue-mcp <command> --help`
lists them. Errors go to stderr with a non-zero exit code. Use the commands
rather than the files in `dist/assets/`, whose layout is internal.

## Skill for agents

The package ships `dist/SKILL.md`, short instructions that teach an agent to set
up a theme, look components up and check the result. Copy it into your agent's
skills folder; for Claude Code:

```bash
node -e "fs.cpSync('node_modules/@ghostvue/mcp/dist/SKILL.md', '.claude/skills/ghostvue/SKILL.md', { force: false, errorOnExist: true })"
```

Other folders and upgrades are in the
[AI agents guide](https://ghostvue.dev/tooling/ai-agents#skill).

## Documentation

[MCP server guide](https://ghostvue.dev/tooling/mcp-server): VS Code setup,
every tool input, response stamps, and error codes.

## Maintainers

The rest of this README documents how the package is built and checked. The
contract is the
[first-release plan](https://github.com/zprue743/ghostvue/blob/master/docs/plans/gho-17-mcp-first-release.md).

### Published contents

Only `dist/` and the changelog are published (plus `package.json`, this
README, and the license):

- `dist/bin.js`: the `ghostvue-mcp` executable, and `dist/index.js` with its
  type declarations.
- `dist/assets/`: the offline asset bundle described below.
- `dist/SKILL.md`: the [skill for agents](#skill-for-agents), a copy of
  `SKILL.md` in this folder.
- `CHANGELOG.md`: what changed in each version, with migration notes.

No file in the tarball points back into the monorepo, so the server works
without network access once the package is installed. `pnpm mcp:packed`
checks the packed contents, the 18 MiB installed-size budget, and a stdio
smoke test of the installed bin; `pnpm verify:build` runs it.

### Offline asset bundle

`pnpm --filter @ghostvue/mcp build` compiles the TypeScript entry points and
then runs `scripts/bundle-assets.mjs`, which replaces `dist/assets/` with:

| Bundled path (`dist/assets/…`)            | Source                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| `manifests/vue/<family>.manifest.json`    | `packages/vue/manifests/*.manifest.json`, byte for byte                                     |
| `manifests/themes/<family>.manifest.json` | `packages/themes/manifests/*.manifest.json`, byte for byte                                  |
| `manifest.schema.json`                    | `packages/core/manifest.schema.json` (must equal `schemas/component-manifest.schema.json`)  |
| `examples/catalog.json`                   | `examples/registry.ts` as `{ "examples": [{ id, title, description, layer, sourcePath }] }` |
| `examples/sources/<id>.vue`               | `examples/<id>.vue`, byte for byte                                                          |
| `docs/pages.json`                         | `{ "pages": [...] }` from the docs site's `generateLlmsDocuments`                           |
| `tokens.json`                             | `packages/themes/dist/tokens.json`, byte for byte                                           |
| `bundle.json`                             | Bundle metadata, including `assetBundleId` (not part of the hash)                           |

The docs corpus has the same pages and plain-text transforms as
`llms-full.txt` and `llms-contributor.txt` together: every page linked from the docs sidebar, in sidebar order,
except `docs/plans/*`, which is never searchable. Links to pages the bundle
does not carry are rewritten: a generated component reference page
(`/reference/<package>/<component>`) becomes a `get_component` call with that
component's `name` and `package`, and any other page links to
`https://ghostvue.dev`. Links between bundled pages stay as written.

The bundler refuses to write a bundle, and lists every problem, when:

- the two manifest schema copies differ;
- an example is in the catalog without a source file, or the reverse;
- a manifest `examples` entry names an id that does not exist;
- a docs page links, by a relative or site path, to a page that is not in
  `docs/pages.json`;
- `packages/themes/dist/tokens.json` is missing or differs from
  `packages/themes/src/generated/tokens.json` (the themes build did not run
  or is outdated).

#### Build order

The bundle copies generated files, so it must run after the steps that
produce them: `pnpm registries:write` (run by this package's `prebuild`),
`pnpm manifests` (manifests are committed and checked in CI), and
`pnpm --filter @ghostvue/themes build`. The root `pnpm build` builds every
other package first and this package last. The docs corpus is generated
inside the bundler, which first writes the API reference pages under
`docs/reference/`, as `pnpm docs:build` does.

#### `assetBundleId`

`assetBundleId` identifies the exact bundled bytes. It is written to
`dist/assets/bundle.json` and will be reported in every tool response's
`ghostvue` stamp.

- **Algorithm:** SHA-256, written as `sha256:<64 lowercase hex digits>`.
- **File set:** every file under `dist/assets/` except `bundle.json`, keyed
  by its POSIX path relative to `dist/assets/`.
- **Byte stream:** the UTF-8 string `ghostvue-mcp-assets/v1`, a NUL byte,
  then, for each file in ascending code-unit order of its path: the path, a
  NUL byte, the file's length in bytes as a decimal string, a NUL byte, and
  the file's bytes.

The same sources always give the same id, whatever the machine, file system
order, or build time. The length framing means moving bytes from one file to
the next still changes the id.

#### Freshness check

There is no committed lock hash, so docs-only changes never need to update
one. Instead, the bundle is rebuilt by every `pnpm build`, and

```bash
pnpm --filter @ghostvue/mcp assets:check
```

rebuilds the bundle in memory from the current sources and compares it with
`dist/assets/`. It fails, and names each missing, unexpected, or stale file,
when the ids differ or when `bundle.json` does not match the bundled bytes.
CI runs it after the build in the `verify-build` job and in the release dry
run.
