# Using GhostVue with AI agents

An agent's training data may not cover GhostVue, or may cover another version.
GhostVue publishes the contracts of your version, so an agent can look up names
and values. They come in four forms:

| Surface                                     | What the agent gets                                                            | Needs                |
| ------------------------------------------- | ------------------------------------------------------------------------------ | -------------------- |
| [MCP server](#mcp-server)                   | Component manifests, example source, docs search, and design tokens, on demand | An MCP-capable agent |
| [Text files](#llms-txt-and-llms-full-txt)   | Signatures of every component, and the docs as plain text, on the docs site    | Nothing; plain text  |
| [Component manifests](#component-manifests) | One JSON contract per component, validated against a published JSON Schema     | Installed GhostVue   |
| [ESLint plugin](#eslint-plugin)             | Errors for props, slots, events and values that a component does not accept    | ESLint 9 or 10       |

This page shows how to wire each one into a consumer app. To teach an agent when
to use them, copy the [skill](#skill) or paste the
[instruction block](#instructions-for-your-repository) into your repository's
`AGENTS.md`.

The snippets pin the current release. If your app has another version of
`@ghostvue/vue` installed, use that version instead (`npm ls @ghostvue/vue`
prints it).

## MCP server

`@ghostvue/mcp` is a local, read-only
[Model Context Protocol](https://modelcontextprotocol.io/) server. It installs
one executable, `ghostvue-mcp`, which speaks MCP over stdio, needs Node 22 or
later, and makes no network requests: every answer comes from data bundled in
the package. It exposes six read-only tools: `list_components` and
`get_component` for how to use them (import, stylesheets, props, models, events,
slots, styling hooks, and accessibility), `get_examples` for the `.vue` source of the docs
examples, `search_docs` to find a docs page, `get_doc` to read it, and
`get_tokens` for design tokens. The [generated tool list](./mcp-server.md#what-ships-in-v1) in
the MCP server reference is the authoritative list, built from the server
source by `pnpm docs:api`.

Inputs, outputs, pagination, and error codes are in the
[MCP server reference](./mcp-server.md). The server does not write files, run
examples, or validate your code; use the [ESLint plugin](#eslint-plugin) and
`vue-tsc` for that.

### Host configuration

Each host starts the server with `npx`, which downloads the package on first
use. Pin the same version as the `@ghostvue/vue` and `@ghostvue/themes`
packages in your app so the manifests match the components you use. On
Windows, a host that spawns `npx` without a shell cannot start it; see
[Windows](./mcp-server.md#windows) for a `cmd.exe` or `node` launch.

#### Claude Code

```bash
claude mcp add ghostvue -- npx -y -p @ghostvue/mcp@0.10.0 ghostvue-mcp
```

Add `--scope project` to write the server to `.mcp.json` and share it with
your team. You can also write `.mcp.json` by hand:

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

#### Cursor

Add to `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` for every
project:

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

#### VS Code (GitHub Copilot)

Add to `.vscode/mcp.json` in the workspace. VS Code uses `servers`, not
`mcpServers`, and the tools are available in Copilot's agent mode:

```json
{
  "servers": {
    "ghostvue": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "-p", "@ghostvue/mcp@0.10.0", "ghostvue-mcp"]
    }
  }
}
```

#### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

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

#### Codex CLI

Add to `~/.codex/config.toml`:

```toml
[mcp_servers.ghostvue]
command = "npx"
args = ["-y", "-p", "@ghostvue/mcp@0.10.0", "ghostvue-mcp"]
```

#### Claude Desktop

Add to `claude_desktop_config.json` (Settings → Developer → Edit Config), then
restart Claude Desktop:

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

#### Faster start without `npx`

Install the package as a dev dependency so the host does not resolve it on
every start:

```bash
pnpm add -D @ghostvue/mcp@0.10.0
```

Then point the host at the installed bin, for example in `.mcp.json`:

```json
{
  "mcpServers": {
    "ghostvue": {
      "command": "ghostvue-mcp",
      "args": []
    }
  }
}
```

Hosts look the command up on their own `PATH`, which may not include
`node_modules/.bin`. If the server fails to start, use `npx` or the absolute
path to the bin.

### Run from a checkout

Build the server in a clone of this repository and point the host at the built
bin with an absolute path:

```bash
git clone https://github.com/zprue743/ghostvue.git
cd ghostvue
pnpm install
pnpm build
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

Use the same `command` and `args` in any host above (`servers` for VS Code).
Without a build, `ghostvue-mcp` prints a diagnostic to stderr and exits 1, so
the host reports a failed server.

### Check the connection

Ask the agent something only the server can answer, such as "Which slots does
`GhostCard` declare? Use the ghostvue MCP server." It should call
`get_component` and answer from its `slots`.

To check the version, compare `ghostvue.version` in any response with the
`@ghostvue/vue` version in your app. Every tool also accepts an optional
`expectedGhostvueVersion`. When it differs from the server version, the call
fails with `VERSION_MISMATCH` instead of answering for the wrong release. The
fix is to change the version the host configuration pins, not to drop the
check.

### Without an MCP host

Some hosts cannot attach an MCP server, and some agents only have a shell.
From version 0.8.0, `ghostvue-mcp` also runs each tool once from the command
line. Install it as a dev dependency, at the same version as your GhostVue
packages, and call it from the project:

```bash
pnpm add -D @ghostvue/mcp@0.10.0
pnpm exec ghostvue-mcp list-components --query collapsible
pnpm exec ghostvue-mcp get-component GhostCollapsible --package @ghostvue/themes
pnpm exec ghostvue-mcp get-examples --id collapsible/release-notes
```

A command is the tool name with hyphens, its options are the tool's inputs in
kebab case, and it prints the same JSON the tool returns. A failed lookup
writes an error to stderr and exits non-zero. The rules are in
[command-line lookups](./mcp-server.md#command-line-lookups).

Do not have an agent read files inside the installed package, such as
`dist/assets/`. They are internal and can change in any release. If the agent
cannot run commands either, give it
[`llms-components.txt`](#llms-txt-and-llms-full-txt).

### Discovery sequence

Tell agents to call the tools in this order, which keeps the answers
small: `list_components` to find candidates, `get_component` for the
contract of the one they pick, then `get_examples` for the source of one
example. Here is that path for one feature request:

> Add a collapsible "Release notes" section to the settings page. The app
> uses the themed components.

1. **Find candidates.** Search names and descriptions:

   ```json
   { "name": "list_components", "arguments": { "query": "collapsible" } }
   ```

   `GhostCollapsible` comes first, followed by its parts and by components that
   mention the word in their description. `packages` says which packages export
   it. The app is themed, so the agent continues with `@ghostvue/themes`.

2. **Read the contract.** Ask for the component from the package the app
   imports:

   ```json
   {
     "name": "get_component",
     "arguments": { "name": "GhostCollapsible", "package": "@ghostvue/themes" }
   }
   ```

   The answer covers the root and its parts, `GhostCollapsibleTrigger` and
   `GhostCollapsibleContent`: the props (`open`, `defaultOpen`, `disabled`), the
   `v-model:open` binding, the default slot and its `open` and `toggle` slot
   props, and the disclosure keyboard and ARIA facts. `import` is ready to copy,
   and `styles` says which stylesheets an app without `default.css` needs. For
   several components, pass `names`.

3. **Read one example.** The root's `examples` include
   `collapsible/release-notes`, which matches the request. Fetch that one by
   its id:

   ```json
   {
     "name": "get_examples",
     "arguments": { "id": "collapsible/release-notes" }
   }
   ```

   The result is one example with its `.vue` source.

When no id clearly fits the request, list the titles and descriptions first,
then fetch the one that fits by its id:

```json
{
  "name": "get_examples",
  "arguments": { "component": "GhostCollapsible" }
}
```

The list has no source. `"includeSource": true` adds the source of every
example for the component, which fills the agent's context with code it does not
need, so ask for it only to compare them all.

The agent then writes the section from the example and the contract, and
runs the [ESLint plugin](#eslint-plugin) to catch any name it got wrong. Use
`search_docs` to find a guide, such as theming or SSR, `get_doc` with the link
of the best hit to read it, and `get_tokens` when a change needs design tokens.

## Text files for agents {#llms-txt-and-llms-full-txt}

The docs build writes four plain-text files to the root of the docs site, for
agents that can neither attach an MCP server nor run
[commands](#without-an-mcp-host). The first follows
[llmstxt.org](https://llmstxt.org/).

| File                                                                 | Contents                                                                                                              | Size in tokens  |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------- |
| [`/llms.txt`](https://ghostvue.dev/llms.txt)                         | A link and one line for every page for users                                                                          | About 12,000    |
| [`/llms-components.txt`](https://ghostvue.dev/llms-components.txt)   | Package, props, `v-model` names, events, slots, exposed members and one small tested example of each public component | About 37,000    |
| [`/llms-full.txt`](https://ghostvue.dev/llms-full.txt)               | The text of every page for users, with the source of the live examples                                                | About 1,100,000 |
| [`/llms-contributor.txt`](https://ghostvue.dev/llms-contributor.txt) | Specifications, decision records, the roadmap and the guides for working on GhostVue itself                           | About 1,100,000 |

Start with `llms-components.txt`: add its URL as a docs source, or attach the
file to the conversation. It is small enough to read whole, and its lines are
the ones `get_component` returns, without the descriptions. `llms-full.txt` is
larger than most context windows, so it suits a tool that indexes and searches
it. An agent that builds an app has no use for `llms-contributor.txt`.

`search_docs` and `get_doc` cover the pages of both long files, minus internal
planning documents. By default the search leaves out specifications and
contributor guides. The files describe the docs as published, which may be
ahead of the version you have installed; the MCP server and manifests are
pinned to your version.

## Component manifests

Every component has a JSON manifest that the docs, the MCP server, and the
ESLint plugin all read. It lists props with types and defaults, `v-model`
bindings, events, slots and slot props, exposed members, styling hooks
(`data-part`, `data-state`, and `--ghost-*` custom properties), accessibility
facts (role, keyboard map, required ARIA), and the ids of its examples.

Agents usually read the same facts through `get_component`. Build tools can
import manifests from the packages:

```ts
import headless from '@ghostvue/vue/manifest.json' with { type: 'json' }
import themed from '@ghostvue/themes/manifest.json' with { type: 'json' }
```

Both files are manifest collections. Besides the manifests, each lists the
components its package exports and the paths to import them from, and the
headless one lists every public composable with its signature, options and
result. The themed one lists the
[stylesheets](../architecture/component-manifest.md#stylesheets) in load order. The schemas they follow ship in
`@ghostvue/core`:

- `@ghostvue/core/manifest.schema.json` for one manifest
- `@ghostvue/core/manifest-collection.schema.json` for a collection

Accessibility verification has three separate categories (automated keyboard,
manual review, and assistive-technology review). Treat each status on its
own; a passing keyboard test does not mean a screen reader review happened.
Field-by-field rules are in
[component manifests](../architecture/component-manifest.md).

## ESLint plugin

`@ghostvue/eslint-plugin` checks `.vue` templates against the same manifests,
so an agent that runs ESLint after editing gets a precise error instead of a
silent mistake:

```bash
pnpm add -D @ghostvue/eslint-plugin eslint eslint-plugin-vue
```

```js
// eslint.config.js
import ghostvue from '@ghostvue/eslint-plugin'
import vue from 'eslint-plugin-vue'

export default [
  ...vue.configs['flat/recommended'],
  ghostvue.configs.recommended,
]
```

`configs.recommended` enables these rules for `**/*.vue`, as errors except
`no-deprecated`, which warns:

| Rule                               | Reports                                                    |
| ---------------------------------- | ---------------------------------------------------------- |
| `ghostvue/no-unknown-props`        | An attribute that is not a declared prop or a native one   |
| `ghostvue/no-unknown-slots`        | Slot content for a slot the component does not declare     |
| `ghostvue/no-undeclared-v-model`   | `v-model` or `v-model:name` the component does not declare |
| `ghostvue/no-unknown-events`       | A listener for an event the component does not emit        |
| `ghostvue/no-invalid-literals`     | A literal value the prop does not accept                   |
| `ghostvue/no-deprecated`           | A deprecated component or prop                             |
| `ghostvue/require-accessible-name` | A button or component without an accessible name           |

The rules only report what they can prove from a static import of
`@ghostvue/vue` or `@ghostvue/themes`. They skip values and names that the
template does not show, and a missing error is not proof that a usage is
correct. Pair the plugin with `vue-tsc`. Details and limits:
[ESLint plugin](./eslint-plugin.md).

## Skill for agents {#skill}

A skill is a file of instructions that an agent loads only for a task that fits
it. `@ghostvue/mcp` ships one for apps, from version 0.9.0: how to set up the
theme, which lookup to run, a tested form to start from, and what to check at the
end. It takes about 1,300 tokens, and its lookups run as
[commands](#without-an-mcp-host), so it works with and without an MCP host.

It is opt-in. Install `@ghostvue/mcp` as a dev dependency, then copy the file
into the skills folder of your agent. For Claude Code:

```bash
node -e "fs.cpSync('node_modules/@ghostvue/mcp/dist/SKILL.md', '.claude/skills/ghostvue/SKILL.md', { force: false, errorOnExist: true })"
```

For agents that read `.agents/skills`, such as Codex:

```bash
node -e "fs.cpSync('node_modules/@ghostvue/mcp/dist/SKILL.md', '.agents/skills/ghostvue/SKILL.md', { force: false, errorOnExist: true })"
```

The command stops with an error when the file is already there, so it never
replaces your changes. After an upgrade, delete your copy and run it again to get
the new text. Commit the file to share it with your team.

Prefer the [instruction block](#instructions-for-your-repository) below when every
task in the repository should follow the rules, or when your agent has no
skills.

## Instructions for your repository

Most coding agents read an `AGENTS.md` file at the repository root. Paste this
block into it and adjust the commands to your project. For tools that read
their own file, such as Claude Code's `CLAUDE.md` or GitHub Copilot's
`.github/copilot-instructions.md`, paste the same block there or point that
file at `AGENTS.md`.

```markdown
## GhostVue components

This app uses GhostVue: headless components from `@ghostvue/vue` and themed
wrappers (with `variant`, `tone`, and `size` props) from `@ghostvue/themes`.

- Before using a GhostVue component, read its contract with the `ghostvue`
  MCP server: `list_components` to find it, `get_component` for its import,
  stylesheets, parts, props, slots, `v-model` bindings, events, and accessibility
  notes. Pass `names` for several components in one call. Use
  `search_docs` and `get_doc` for guides and `get_tokens` for design tokens. Without the MCP
  server, run the same lookups as commands, such as
  `pnpm exec ghostvue-mcp get-component GhostButton` (`--help` lists them). Do
  not read files inside `node_modules/@ghostvue/mcp`.
- For working usage, pick one id from the component's `examples` and call
  `get_examples` with that `id`. If no id clearly fits, call it with
  `component` to read the descriptions first. Do not fetch the source of every
  example.
- On the first lookup, pass the installed `@ghostvue/vue` version as
  `expectedGhostvueVersion`. If it fails with `VERSION_MISMATCH`, say that the
  MCP server version needs to match the app instead of guessing.
- Use only the props, slots, models, and events the answer lists. Do not
  guess names from other UI libraries.
- Style through the hooks that `get_component` lists with `detail: "styling"`
  (`data-part`, `data-state`, and `--ghost-*` custom properties), not internal
  markup or class names.
- Follow each component's accessibility section. Give icon-only controls an
  accessible name; the lint rules find only the clear cases.
- After editing `.vue` files, run `pnpm exec eslint .` and
  `pnpm exec vue-tsc --noEmit`. Fix `ghostvue/*` errors instead of disabling
  them.
```

### Prompt snippets

Point the agent at the server in the request itself when a task depends on
exact APIs:

```text
Build a notification settings form with GhostField, GhostSwitch, and
GhostButton from @ghostvue/themes. Before writing the template, call
get_component with all three names, pick the example id that fits best, and call
get_examples with that id. Then run ESLint and fix any ghostvue/* errors.
```

```text
Restyle GhostSwitch from @ghostvue/vue to match our brand. Use get_component
with detail "styling" for its data-part and data-state hooks and get_tokens with prefix "action" for
token names. Do not target internal class names.
```

## Related

- [MCP server reference](./mcp-server.md)
- [ESLint plugin](./eslint-plugin.md)
- [Component manifests](../architecture/component-manifest.md)
- [Getting started](../getting-started.md)
