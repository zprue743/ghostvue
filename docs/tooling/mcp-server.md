# MCP server (`@ghostvue/mcp`)

GhostVue exposes a **local, read-only** [Model Context Protocol](https://modelcontextprotocol.io/) server so agents can discover components, manifests, executable examples, docs, and design tokens without the Vue runtime.

`@ghostvue/mcp` is [available on npm](https://www.npmjs.com/package/@ghostvue/mcp).
It serves six tools over stdio from its bundled offline assets.
See [GHO-17](../plans/gho-17-mcp-first-release.md) and
[ADR 0015](../adr/0015-mcp-server-first-release.md) for the contract.
The [2.0.0 tool contract](../plans/mcp-compact-protocol.md) makes compact
answers the default. `detail: "full"` gives the complete `1.0.0` answers.
For the order an agent should call the tools in, from a feature request to
working example source, see the
[discovery sequence](./ai-agents.md#discovery-sequence) in the AI agents guide.

## What ships in v1

<!-- @generated docs-api:mcp-tools begin -->

<!-- Source: defineTool calls in packages/mcp/src and packages/mcp/src/contract.ts. Run pnpm docs:api:write after they change. -->

| Tool              | Title             | Inputs                                                                   | Description                                                                                                                                                                       |
| ----------------- | ----------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_component`   | Get component     | `name`, `names`, `package`, `parts`, `detail`                            | How to use GhostVue components. GhostDialog brings its parts. Themed ones: package @ghostvue/themes.                                                                              |
| `get_doc`         | Get doc           | `link`, `cursor`                                                         | Read one docs page or section as Markdown, by the link search_docs returned. Add an #anchor from `headings` to read only that section.                                            |
| `get_examples`    | Get examples      | `id`, `component`, `detail`, `layer`, `includeSource`, `limit`, `cursor` | Find and read runnable GhostVue examples. `component` lists its examples, `id` returns one with its .vue source. With neither, page through all.                                  |
| `get_tokens`      | Get design tokens | `name`, `detail`, `prefix`, `tier`, `includeValues`, `limit`             | Look up GhostVue design tokens with their CSS variables and values. Without `name` or `prefix`, list the prefixes.                                                                |
| `list_components` | List components   | `package`, `status`, `query`, `detail`, `limit`, `cursor`                | Find GhostVue components by name or purpose. Read one with get_component.                                                                                                         |
| `search_docs`     | Search docs       | `query`, `detail`, `audience`, `limit`, `section`                        | Search the GhostVue docs by whole words for the best pages, each with a snippet. Read a page with get_doc. A component name, such as `DataTable` or `data table`, finds its page. |

Every tool also accepts `expectedGhostvueVersion`. Every successful payload carries tool contract `schemaVersion` `2.0.0` (`toolContractSchemaVersion`).

<!-- @generated docs-api:mcp-tools end -->

Transport is **stdio** only. HTTP (GHO-205) and `validate_usage` (GHO-206) are deferred. A [draft `validate_usage` contract](../plans/gho-206-validate-usage.md) awaits approval; it is not implemented.

## What is excluded

Arbitrary file access, executing examples, hosting a network endpoint, and importing `vue` inside `@ghostvue/mcp`.

## Install and host configuration

The package installs one executable, `ghostvue-mcp`. It speaks MCP over stdin
and stdout, needs Node 22 or later, and makes no network requests: every
answer comes from data bundled in the package. Use the same version as the
`@ghostvue/vue` and `@ghostvue/themes` packages in your app, so the manifests
and tokens match the components you use. Each tool's
`expectedGhostvueVersion` input can enforce that.

Hosts start the server with `npx`, which downloads the package on first use:

```bash
npx -y -p @ghostvue/mcp@0.11.0 ghostvue-mcp
```

For a faster start, install it once with `npm install --save-dev
@ghostvue/mcp@0.11.0` (or globally with `npm install -g`) and set `command` to
`ghostvue-mcp` with no `args`.

With no arguments, `ghostvue-mcp` serves MCP and waits for a client, so in a
terminal it looks idle. `--help` (or `-h`) prints what the program is, the tool
names, and a link to this page; `--version` prints the package version. A tool
name with hyphens runs [one lookup](#command-line-lookups). All of these exit
without starting the server. Any other argument prints a one-line error to
stderr and exits 2, so leave extra arguments out of a host's `args`.

### Cursor

Add to `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` for every
project:

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "npx",
      "args": ["-y", "-p", "@ghostvue/mcp@0.11.0", "ghostvue-mcp"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add ghostvue -- npx -y -p @ghostvue/mcp@0.11.0 ghostvue-mcp
```

Add `--scope project` to write the server to `.mcp.json` and share it with the
repository.

### Claude Desktop

Add to `claude_desktop_config.json` (Settings → Developer → Edit Config), then
restart Claude Desktop:

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "npx",
      "args": ["-y", "-p", "@ghostvue/mcp@0.11.0", "ghostvue-mcp"]
    }
  }
}
```

### VS Code

Add to `.vscode/mcp.json` in the workspace. VS Code uses `servers`, not
`mcpServers`:

```json
{
  "servers": {
    "ghostvue": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "-p", "@ghostvue/mcp@0.11.0", "ghostvue-mcp"]
    }
  }
}
```

### Windows

On Windows, `npx` is a `npx.cmd` batch script. Hosts that spawn `command`
directly without a shell, such as an app built on the MCP SDK's
`StdioClientTransport`, cannot start it, and the session closes before the
server answers. The `ghostvue-mcp` command from a local or global install is
a `.cmd` shim too. Start the server through `cmd.exe` instead:

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "cmd.exe",
      "args": ["/d", "/s", "/c", "npx -y -p @ghostvue/mcp@0.11.0 ghostvue-mcp"]
    }
  }
}
```

This runs `cmd.exe /d /s /c "npx -y -p @ghostvue/mcp@0.11.0 ghostvue-mcp"`.
For Claude Code on Windows, use
`claude mcp add ghostvue -- cmd /c npx -y -p @ghostvue/mcp@0.11.0 ghostvue-mcp`.

To skip `cmd.exe` and `npx`, install the package in your app and run its
bin file with `node`. Use the absolute path, with `\\` for each backslash in
JSON:

```bash
npm install --save-dev @ghostvue/mcp@0.11.0
```

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "node",
      "args": [
        "C:\\path\\to\\your-app\\node_modules\\@ghostvue\\mcp\\dist\\bin.js"
      ]
    }
  }
}
```

Either launch is working when the host can call `list_components`. Follow the
[discovery sequence](./ai-agents.md#discovery-sequence) to check it.

### Try it from a checkout

To test local changes, build the package in this repository and point the
host at the built bin with an absolute path:

```bash
pnpm install
pnpm build
node packages/mcp/dist/bin.js   # waits for MCP frames on stdin; Ctrl+C to quit
```

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "node",
      "args": ["/absolute/path/to/ghostvue/packages/mcp/dist/bin.js"]
    }
  }
}
```

Without a built asset bundle, `ghostvue-mcp` prints a diagnostic to stderr and
exits 1.

### What the package contains

Only `dist/` is published: the server code, its type declarations, and the
asset bundle in `dist/assets/`. A production install is about 16 MiB of
`node_modules` plus about 14 MiB of bundled assets, which are about 3.5 MiB to
download. Most of the dependency size is the MCP SDK's HTTP stack, which a stdio
server installs but never loads.

Tool responses use MCP **structured content** (`structuredContent`). Each payload includes top-level `schemaVersion` (`2.0.0` for the GhostVue MCP tool contract) and a `ghostvue` stamp (`version`, `assetBundleId`, `manifestSchemaId`). Every tool accepts an optional `expectedGhostvueVersion`; when it differs from the server version, the call fails with `VERSION_MISMATCH` before doing any work. Details: [GHO-17 plan §5](../plans/gho-17-mcp-first-release.md).

The first and only text block holds the same data as one line of JSON, so a host
that forwards only text loses nothing. Each tool's `outputSchema` declares the
top-level fields and leaves nested objects open, to keep the tool list small.
Hosts back to protocol `2024-10-07` are supported. A host that probes with
`server/discover` gets "method not found" and can continue with `initialize`.

### Compact answers {#compact-answers}

A tool with a `detail` input answers `"compact"` by default and repeats the
value in its result. `detail: "full"` returns the complete answer of contract
`1.0.0`, for programs written before `2.0.0`: the same fields, names, defaults
and limits, plus `detail`. A compact answer leaves out fields without content,
so `nextCursor` is absent on the last page. Check only the major version of
`schemaVersion`, and ignore fields you do not know.

`pnpm mcp:packed` measures the answers for every public component, example and
docs page against [`response-limits.json`](https://github.com/zprue743/ghostvue/blob/master/packages/mcp/test/contract/response-limits.json).
An answer above its limit fails the build.

## Command-line lookups

When a host cannot attach an MCP server, or a script needs one answer, run a
tool once from the command line. This needs `@ghostvue/mcp` 0.8.0 or later:

```bash
npm install --save-dev @ghostvue/mcp@0.11.0
npx ghostvue-mcp get-component GhostSelect --package @ghostvue/themes
npx ghostvue-mcp get-examples --component select
npx ghostvue-mcp get-examples --id select/billing-preferences
npx ghostvue-mcp search-docs "color mode" --limit 3
npx ghostvue-mcp get-doc /components/select#forms-and-reset
npx ghostvue-mcp get-doc https://ghostvue.dev/warnings#ghost161
npx ghostvue-mcp get-tokens --prefix action.primary
npx ghostvue-mcp list-components --query date --status beta --status stable
```

There is one command per tool, with the same inputs and the same result:

- The command is the tool name with hyphens: `get-component` runs
  `get_component`.
- Each option is a tool input in kebab case and always takes a value:
  `includeSource: true` is `--include-source true`. Repeat an option to pass
  several values, as with `--status` above.
- `get-component`, `search-docs` and `get-doc` take their main input (`name`,
  `query` and `link`) without its option name. Quote a value that contains spaces.
- `ghostvue-mcp <command> --help` lists the options.

stdout gets only the tool's structured content, as one line of JSON. Add
`--pretty`, which takes no value, to indent it. Errors go to stderr:

| Exit code | Meaning                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| `0`       | The result is on stdout.                                                                                      |
| `1`       | The lookup failed. stderr has the [error envelope](#errors), or a text line when the asset bundle is missing. |
| `2`       | The command or an option is not known, or an option has no value. stderr has one line that says which.        |

Use the commands instead of reading files in `dist/assets/`. Those files are
internal and can move or change shape in any release.

## Components

`list_components` finds components; `get_component` says how to use them.

`list_components` returns one row per component name:

```json
{
  "name": "GhostDialog",
  "summary": "Window over the page that asks for focus or a decision.",
  "packages": {
    "@ghostvue/vue": "beta",
    "@ghostvue/themes": "beta"
  }
}
```

| Input     | Default   | Meaning                                                                              |
| --------- | --------- | ------------------------------------------------------------------------------------ |
| `query`   | —         | A name or words that describe the component.                                         |
| `package` | `all`     | `@ghostvue/vue` or `@ghostvue/themes`.                                               |
| `status`  | all       | One or more manifest statuses.                                                       |
| `limit`   | 50        | 1 to 500 rows.                                                                       |
| `cursor`  | —         | `nextCursor` from the previous page. A cursor from other filters is `INVALID_INPUT`. |
| `detail`  | `compact` | `full` returns the `1.0.0` answer: one row per manifest, and 200 rows by default.    |

`query` ignores case, spaces, hyphens and the `Ghost` prefix, so `file upload`,
`file-upload`, `fileUpload` and `GhostFileUpload` find the same rows. The exact
name comes first, then names that start with the query, names that contain it,
and components whose summary or description contains every word.

`packages` lists each package that exports the component, with its status. A
component that only `@ghostvue/vue` has is listed with that package alone.
`nextCursor` is absent on the last page, and `totalApprox` counts the matches on
all pages.

With `detail: "full"`, `query` is a case-insensitive part of the name or
description, rows are ordered by `family` with headless before themed, and
`nextCursor` is `null` on the last page. Each row has `name`, `package`,
`family`, `manifestPath`, `relatedManifest`, `status`, `manifestSchemaVersion`
(the manifest's own `schemaVersion`), `description`, `exampleIds`, and `spec`
(`path` and `status`, omitted when the manifest has none). Themed exports that
share a headless manifest have no row of their own there.

### `get_component` {#get-component}

One request returns a component with all its parts, or up to ten components:

```json
{
  "name": "get_component",
  "arguments": {
    "names": ["GhostDialog", "GhostSelect"],
    "package": "@ghostvue/themes"
  }
}
```

| Input     | Default         | Meaning                                                                                       |
| --------- | --------------- | --------------------------------------------------------------------------------------------- |
| `name`    | —               | One component. Pass either `name` or `names`.                                                 |
| `names`   | —               | 1 to 10 components of the same package.                                                       |
| `package` | `@ghostvue/vue` | The package you import from, so `@ghostvue/themes` for themed components.                     |
| `parts`   | `true`          | A root such as `GhostDialog` brings its parts. `false` returns only the names you ask for.    |
| `detail`  | `compact`       | `styling` adds the styling hooks. `full` returns one [complete manifest](#complete-manifest). |

Names can be written as in `list_components`. The answer has one entry per
family, in the order asked:

```json
{
  "family": "button",
  "root": "GhostButton",
  "import": "import { GhostButton } from '@ghostvue/themes'",
  "styles": {
    "includedInDefault": true,
    "scope": "self",
    "palettes": ["@ghostvue/themes/tokens.css", "…"],
    "imports": [
      { "specifier": "@ghostvue/themes/base.css" },
      { "specifier": "@ghostvue/themes/recipes/button.css" }
    ]
  },
  "components": [
    {
      "name": "GhostButton",
      "summary": "Styled button with variants, tones, sizes, and an icon-only option.",
      "status": "beta",
      "props": ["size?: 'sm' | 'md' | 'lg' = \"md\" // Control size.", "…"],
      "slots": [
        "default() // Button label and optional decorative content such as an icon."
      ],
      "accessibility": { "role": "button", "keyboard": ["Enter", "Space"] },
      "exposed": ["element", "focus", "blur"],
      "examples": ["button/themed", "button/icon-only"]
    }
  ]
}
```

- **Lines.** A prop without `?` is required, and `= …` is its default. An event
  has its payload type, and a slot the bindings it receives. The text after `//`
  is the first sentence of the description. A deprecated prop starts with
  `Deprecated.` and has the whole text.
- **Themed components** list the headless props, models, events and slots they
  forward, so there is no second manifest to read.
- **`models`** has the props that work with `v-model`. `accessibility.aria` has
  the ARIA attributes the component needs or sets.
- **`renders`** is there when the component has no element of its own, and says
  that `class` and attributes on it are dropped.
- **`setup`** is there when a component needs another one around it
  (`providers`, where `A | B` means either) or renders in a portal.
- **`All of GhostScheduler except view`** as an entry of a part, or `Same as in
GhostScheduler: …`, stands for lines that the root of the family has word for word.
  A part that you ask for by itself has all of its lines.
- **`notExported`** names parts that the package does not export, with the
  package that has them.
- **`styles`** says which stylesheets the family needs. An app that loads
  `default.css` needs nothing more when `includedInDefault` is `true`. An app
  without it loads one of `palettes`, then `imports` in order. `when` is a
  condition, such as `appearance="button"` for a link. `scope: "host"` means an
  ancestor needs `class="ghost-theme"`. A family without a recipe of its own,
  such as the submenu, takes the styles of the component around it. A recipe for
  another look of a component, such as `progress-ring.css`, is not listed. The
  component's slots and examples name it. For
  `@ghostvue/vue`, only families with an
  [opt-in recipe](../themes/default.md#opt-in-theme-css) have `styles`.
- **`detail: "styling"`** adds `host` (the root element), `parts`, `states`,
  `attributes` and `cssProperties`.
- **`omitted`** lists the names that did not fit into 24 KB. Send the same list
  as `names` to get them. A family is never cut in the middle.

Fields without content are left out. One unknown name fails the whole request
with `NOT_FOUND`: the message names each one and says when the other package has
it, and `data.suggestions` has up to five close names.

### Complete manifest {#complete-manifest}

With `detail: "full"`, `get_component` takes one exact `name` and returns the
manifest as the package ships it. The payload and the rows of `list_components`
identify a manifest the same way
([GHO-17 plan §3.2](../plans/gho-17-mcp-first-release.md#32-component-identity)):

- `family` is the manifest filename stem (`ghost-button`), shared by a
  headless component and its themed wrapper.
- `manifestPath` is the bundle path, `manifests/vue/<family>.manifest.json` or
  `manifests/themes/<family>.manifest.json`.
- `relatedManifest` (`package`, `family`, `manifestPath`) names the paired
  manifest in the other package and is omitted when there is none. Every
  `@ghostvue/themes` manifest has a `@ghostvue/vue` pair.

Besides `family`, `package`, `relatedManifest`, and `manifest`, the payload
has:

- `exportPackage`: the requested package. `package` names the manifest's
  owner, so the two differ when a themed export shares a headless manifest.
- `importPaths`: the specifiers that export the name from `exportPackage`,
  `["@ghostvue/vue"]` or `["@ghostvue/themes", "@ghostvue/themes/components"]`.
  It is empty when the package has a manifest for the name but does not
  publicly export it.
- `inheritedManifest` (`package`, `family`, `manifestPath`, `manifest`): for a
  `@ghostvue/themes` manifest, the `@ghostvue/vue` manifest of the same name.
  A themed manifest lists only what the wrapper adds, such as `size` on
  `GhostRadioGroup`; the wrapper forwards the inherited props, models, events,
  and slots, such as `GhostRadioGroup`'s `v-model`.

Most themed compound parts, such as `GhostTabsTrigger` or
`GhostComboboxOption`, have no themed manifest because they forward the
headless part unchanged. The complete answer for one in `@ghostvue/themes` is the
shared `@ghostvue/vue` manifest with `package: "@ghostvue/vue"`,
`exportPackage: "@ghostvue/themes"`, and the themed `importPaths`. The server
decides this from the public export list bundled with the manifests
(`component-exports.json`), so a component that `@ghostvue/themes` does not export,
such as `GhostPortal`, still fails with `NOT_FOUND` there.

The server validates every bundled manifest against the bundled
`manifest.schema.json` with Ajv's 2020-12 build (the same options as
`pnpm manifests` in CI) before serving it; a manifest that fails, or that is
bundled under the wrong package, fails with `MANIFEST_INVALID`.

## `get_tokens`

Reads the bundled token catalog, a byte-for-byte copy of the
`@ghostvue/themes` `./tokens.json` export
([plan §5.5](../plans/gho-17-mcp-first-release.md#55-get_tokens)).

| Input           | Default   | Meaning                                                                                          |
| --------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `name`          | —         | One token by exact name, e.g. `action.primary.bg`. Unknown name: `NOT_FOUND`.                    |
| `prefix`        | —         | Every token whose name starts with `prefix.`, in catalog order.                                  |
| `detail`        | `compact` | `full` is the [complete `1.0.0` answer](#compact-answers), without `prefixes` and `suggestions`. |
| `tier`          | all       | `primitive` or `semantic`.                                                                       |
| `includeValues` | `true`    | `false` drops `value`, leaving names, types, tiers, and CSS variables.                           |
| `limit`         | `100`     | 1–2000; caps a `prefix` query.                                                                   |

`name` and `prefix` are mutually exclusive. With neither, the result has no
`tokens`. It shows what to ask for: `prefixes` has every prefix of one and two
segments with its number of tokens, such as `"action": 56` and
`"action.primary": 7`. `catalog` holds `schemaVersion`, `theme`, `modes`,
`densities`, `attributes`, and `tokenCount` in every answer.

```json
{
  "schemaVersion": "2.0.0",
  "ghostvue": {
    "version": "…",
    "assetBundleId": "sha256:…",
    "manifestSchemaId": "…"
  },
  "catalog": {
    "schemaVersion": "1.0.0",
    "theme": "default",
    "modes": ["light", "dark"],
    "…": "…"
  },
  "tokens": [
    {
      "name": "action.primary.bg",
      "type": "color",
      "tier": "semantic",
      "cssVar": "--ghost-action-primary-bg",
      "value": { "light": "…", "dark": "…" }
    }
  ],
  "matchCount": 7
}
```

`matchCount` appears on `prefix` queries and counts matches before `limit`, so
a client can tell when a page was cut short. `cssVar` is omitted for tokens the
themes build emits no custom property for (primitives, which are inlined into
semantic tokens). A prefix without tokens has `matchCount` 0, and `suggestions`
lists up to five close prefixes when there are any. `name` combined with a `tier` the token does not have is
`NOT_FOUND`.

## `search_docs`

Full-text search over the bundled docs corpus `dist/assets/docs/pages.json`
([plan §5.4](../plans/gho-17-mcp-first-release.md#54-search_docs)). The corpus
is exactly the pages linked from the docs sidebar, the same set as
`llms-full.txt` and `llms-contributor.txt` together, minus `docs/plans/*`. Generated TypeDoc output and specs
outside the sidebar are not searched. The generated component reference pages
are not bundled either: page text that links to one names the
`get_component` call for that component instead, and links to other pages
outside the corpus point at `https://ghostvue.dev`.

| Input      | Default    | Meaning                                                                                                                                                         |
| ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `query`    | —          | Required. Words separated by whitespace; words shorter than 2 characters are ignored. Blank: `INVALID_INPUT`.                                                   |
| `detail`   | `compact`  | `full` searches every page unless `audience` says otherwise, as in contract `1.0.0`.                                                                            |
| `audience` | `consumer` | `consumer`: everything except `Contribute`. `contributor`: only `Contribute`, which holds specifications, decision records and contributor guides. `all`: both. |
| `limit`    | `10`       | 1–25 hits.                                                                                                                                                      |
| `section`  | —          | Top-level sidebar label, matched exactly: `Docs`, `Components`, `Theming`, or `Contribute`. Other labels: `INVALID_INPUT`. `Contribute` needs no `audience`.    |

Ranking is a small BM25 over each page's title (weight 3), description
(weight 2), and body. Matching is on whole, lowercased words: `v-model` and
`action.primary.bg` stay one word, and there is no stemming or typo tolerance.
A component name counts as one more title word of that component's page,
however it is written: `DataTable`, `GhostDataTable`, `data-table`, and
`data table` all lead to the Data table page.
A specification describes a component as it was planned, so the search leaves
specifications out unless you ask for them. Pages with score 0 are dropped. Equal scores sort by sidebar section order,
then link path. A `section` filter narrows the list without changing scores.

```json
{
  "schemaVersion": "2.0.0",
  "ghostvue": { "…": "…" },
  "detail": "compact",
  "hits": [
    {
      "title": "Button",
      "link": "/components/button",
      "section": "Components",
      "score": 7.912,
      "snippet": "…Space and Enter activate the button…"
    }
  ]
}
```

`score` is rounded to 3 decimals. `snippet` is plain text of at most 280
characters around the first match in the body, with `…` where text was cut. A
page that matches only in its title or description shows the description or
the start of the body. A query with no usable words returns no hits. Read a hit
with `get_doc`.

## `get_doc`

Reads one page of the same corpus as Markdown, or one section of it.

| Input    | Default | Meaning                                                                                                        |
| -------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `link`   | —       | Required. A `link` from `search_docs`, with an optional `#anchor`. A `https://ghostvue.dev` address works too. |
| `cursor` | —       | `nextCursor` from the previous part of the same `link`.                                                        |

An answer is at most 8,192 bytes. A longer page continues with `cursor`: it is
cut between blocks, list items or table rows, and never inside a code block. The
first part lists the page's sections in `headings`, without the deepest levels
when the list itself is long. Pass one of those anchors to read only that
section, with everything below it.

```json
{
  "schemaVersion": "2.0.0",
  "ghostvue": { "…": "…" },
  "link": "/components/button",
  "title": "Button",
  "section": "Components",
  "headings": ["## Usage {#usage}", "### Keyboard {#keyboard}"],
  "content": "# Button\n\n…",
  "nextCursor": "…"
}
```

A docs example that `get_examples` serves is not repeated. The content names its
id instead. `get_doc` has no `detail`, because contract `1.0.0` did not have the
tool. An unknown page or anchor is `NOT_FOUND`, with close links in
[`suggestions`](#errors).

## `get_examples`

Reads the bundled example catalog (`examples/registry.ts` metadata) and the
bundled `.vue` sources. Example files are returned as text and never run
([plan §5.3](../plans/gho-17-mcp-first-release.md#53-get_examples)).

| Input           | Default   | Meaning                                                                                                                      |
| --------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `id`            | —         | One example with its source, e.g. `button/basic`. Unknown id: `NOT_FOUND`.                                                   |
| `component`     | —         | The examples of one component. `GhostSelect`, `ghost-select` and `select` are the same. No match: empty page.                |
| `detail`        | `compact` | `full` is the [complete `1.0.0` answer](#compact-answers): source for `component` too, `sourcePath`, and whole descriptions. |
| `layer`         | both      | `headless` or `themed`.                                                                                                      |
| `includeSource` | by query  | `true` for `id`, `false` for `component`. The value you pass wins.                                                           |
| `limit`         | `50`      | 1–100 examples per page. Without it, a compact page also ends at 12,288 bytes, or at 4,096 with `component`.                 |
| `cursor`        | —         | `nextCursor` from the previous page. A cursor from other filters is `INVALID_INPUT`.                                         |

Reading an example takes two calls: `component` lists ids, titles and
descriptions, then `id` returns the one that fits, with its exact `.vue` file.
When the manifest already names a fitting id in `examples`, skip the first
call. Data Table has more examples than fit in one page, so follow
`nextCursor` when it is present.

`id` and `component` are mutually exclusive. With neither, the result is a page
of the whole catalog, which never has source, whatever `includeSource` says.
`id` combined with a `layer` the example does not have is `NOT_FOUND`.

```json
{
  "schemaVersion": "2.0.0",
  "ghostvue": { "version": "…", "assetBundleId": "sha256:…", "…": "…" },
  "detail": "compact",
  "examples": [
    {
      "id": "button/basic",
      "title": "…",
      "description": "…",
      "layer": "headless",
      "source": "<script setup lang=\"ts\">…</template>\n"
    }
  ]
}
```

## Errors

A failed tool call is an MCP tool result with `isError: true`. Its first text
content block is the JSON error envelope from
[GHO-17 plan §10](../plans/gho-17-mcp-first-release.md#10-error-envelope):

```json
{
  "code": "VERSION_MISMATCH",
  "message": "Expected @ghostvue/mcp 0.1.0, but this server is 0.2.0.",
  "data": {
    "tool": "list_components",
    "ghostvueVersion": "0.2.0",
    "schemaVersion": "2.0.0"
  }
}
```

`data.suggestions` lists up to five close values to send instead: component
names, example ids, token names or docs links. It is absent when nothing is close.

`code` is one of `INVALID_INPUT`, `NOT_FOUND`, `VERSION_MISMATCH`,
`MANIFEST_INVALID`, or `INTERNAL`. Error results carry no `structuredContent`,
because MCP clients validate `structuredContent` against the tool's success
`outputSchema`. `INTERNAL` messages are fixed text; the server writes the
underlying detail only to its stderr log. Calling a tool name the server does
not have is a JSON-RPC invalid-params error, not a tool result.

## Dependencies

Direct runtime pins (approved Nov 22, 2026): `@modelcontextprotocol/sdk@1.32.2`,
`zod@4.6.7`, `ajv@8.20.0`, with production `node_modules` ≤ 18 MiB. Adoption and
measurements are recorded in [dependencies.md](../standards/dependencies.md)
§ `@ghostvue/mcp`. The package is released together with the other GhostVue
packages, with the same version.

## Release checks

`pnpm mcp:packed` (part of `pnpm verify:build`, and run by the release dry
run) checks what a consumer would install:

1. `pnpm pack` output holds only `dist/` and `CHANGELOG.md` plus
   `package.json`, the README, and the license.
2. The tarball installed with `pnpm install --prod` into a scratch project
   stays at or under **18 MiB** of `node_modules`, not counting
   `dist/assets/`. Sizes are apparent bytes as `du -sb` reports them. The
   measurement goes to the CI job summary.
3. The installed `ghostvue-mcp` starts over stdio with network proxies
   pointed at a closed port, lists exactly the six tools, and answers one
   call to each. Every answer must match the tool's `outputSchema` and carry
   the bundle's `assetBundleId` and the `manifestSchemaId`
   `https://ghostvue.dev/schemas/v1/manifest.schema.json`.
4. Every command in the packed `dist/SKILL.md`, the
   [skill for agents](./ai-agents.md#skill), answers. `pnpm consumer:packed`
   also builds the app that it shows and uses its form.

`pnpm published-exports` also checks that the `bin` file exists with a Node
shebang and that `files` is `["dist", "CHANGELOG.md"]`. Run
`pnpm audit --prod` in `packages/mcp` before publishing.

## Full contract

Authoritative tool I/O, bundles, identity rules, and errors:

- [GHO-17 MCP first-release contract](../plans/gho-17-mcp-first-release.md)
- [Agent eval harness](../tooling/eval-harness.md)
