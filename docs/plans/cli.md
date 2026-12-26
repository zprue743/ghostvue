# Command line tool: package, detection and write rules

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). `ghostvue detect` is
built in `packages/cli`. The package is not published yet, so `npx ghostvue` does
not work: see [before the first release](#first-release).

## Problem

Starting with GhostVue means editing several files by hand, and the right edits
differ between Vite, Nuxt and Tailwind projects. The MCP server cannot do it: it
is read-only by contract ([ADR 0015](../adr/0015-mcp-server-first-release.md)).

A tool that writes into someone's project needs its rules before its features. This
contract settles the package, how it recognizes a project, and what every later
command may do. `init`, `add` and `theme` are separate tasks that follow it.

## Contract

### Package

| Decision     | Value                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| npm name     | `ghostvue`, so that `npx ghostvue` works. The name is free on 2026-12-25.                               |
| Directory    | `packages/cli`                                                                                          |
| Command      | `ghostvue`                                                                                              |
| Runtime      | Node 22 or later, ESM, as `@ghostvue/mcp`                                                               |
| Exports      | None. The command is the interface; there is no JavaScript API.                                         |
| Dependencies | None in the first release. Node parses arguments and reads JSON.                                        |
| Boundaries   | Depends on no GhostVue package and nothing depends on it. Data is copied in at build time, as in `mcp`. |
| Release      | Part of the fixed version group.                                                                        |

A new package is justified because none of the existing ones fits: `vue` and
`themes` are runtime packages, and `mcp` must not write. The fallback name is
`@ghostvue/cli`, run as `npx @ghostvue/cli`.

### First command: `ghostvue detect`

It prints what it found and what it would build on. It never writes.

```text
$ npx ghostvue detect
Project    /work/shop
Framework  Nuxt 4.7.1            nuxt.config.ts
Vue        3.5.48
Tailwind   4.1.2                 @tailwindcss/vite
GhostVue   @ghostvue/vue 0.9.0
Packages   pnpm                  pnpm-lock.yaml
Supported  yes
```

| Option                | Effect                                                          |
| --------------------- | --------------------------------------------------------------- |
| `--cwd <path>`        | Look at another folder. Default: the current one.               |
| `--json`              | Print one JSON object with `schemaVersion: 1` and nothing else. |
| `--help`, `--version` | As usual.                                                       |

How it decides:

- The project is the nearest folder upwards with a `package.json`. In a workspace
  root without a framework it asks for `--cwd`. It lists candidates only when
  `package.json` names the workspaces; it does not parse `pnpm-workspace.yaml`. It
  never picks one.
- **Nuxt** when `nuxt` is a dependency, **Vite** when `vite` and `vue` are. Nuxt
  wins, because it contains Vite.
- Versions come from the installed package, or else from the lowest version that the
  range in `package.json` allows, marked "not installed". A range that has no version,
  such as `catalog:`, is "unknown" and not supported until the project is installed.
- For Nuxt, Vue's version comes from the installed `nuxt` package, because many Nuxt
  applications do not list `vue`.
- **Tailwind** when `tailwindcss` is a dependency. Major versions 3 and 4 are told
  apart, because they are configured differently.
- It reads JSON and lock file names. It does not execute the project's
  configuration, install anything or use the network.

### Unsupported projects

There is always an answer, and never a guess:

| Situation                                      | Exit code | Message                                                         |
| ---------------------------------------------- | --------- | --------------------------------------------------------------- |
| Supported                                      | 0         |                                                                 |
| Internal error                                 | 1         | What failed. A stack trace only with `DEBUG=ghostvue`.          |
| Wrong arguments, or a path outside the project | 2         | The option and the valid ones, or the path                      |
| Not supported                                  | 3         | What was found, what is required, and the page for manual setup |
| A writing command found a conflict             | 4         | Every conflict and the snippet to add by hand                   |

A printed plan and "nothing to do" both exit with 0. Messages go to standard error,
data to standard output. `--json` prints this object for exit codes 0 and 3, and
nothing on standard output for the others:

```ts
interface DetectResult {
  schemaVersion: 1
  root: string | null
  supported: boolean
  reason:
    | null // supported
    | 'no-project' // no package.json upwards
    | 'invalid-package-json'
    | 'several-candidates' // a workspace root
    | 'no-supported-framework' // neither Vite with Vue nor Nuxt
    | 'vue-too-old' // below 3.5.30
    | 'nuxt-too-old' // below 4.6
    | 'unknown-version' // not installed, and no version in the range
  candidates: string[] // for several-candidates, otherwise empty
  framework: { name: 'vite' | 'nuxt'; version: string | null } | null
  vue: string | null
  tailwind: { version: string | null; major: 3 | 4 | null } | null
  ghostvue: Record<string, string> // installed @ghostvue/* packages
  packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' | null
  installed: boolean
}
```

New fields may be added in a minor release. A removed or changed field raises
`schemaVersion`.

### Rules for every command that writes {#write-rules}

1. **It shows a plan first.** Without `--write`, a command prints each file it
   would create, with its content, and exits. `--write` applies the
   same plan.
2. **It only creates files.** It never changes one that exists, such as `main.ts` or
   `nuxt.config.ts`; it prints the snippet to add there, and that is not a conflict. A
   file it wants to create that already exists with other content is a conflict. Then
   it writes nothing at all. There is no `--force`.
3. **It is repeatable.** A second run with the same input finds nothing to do and
   exits with 0.
4. **It stays inside the project.** A path outside the folder, also through a
   symbolic link, is an error.
5. **It does not run the package manager.** It prints the install command.
6. **It asks nothing.** Every choice is an option, so that a person, a script and a
   coding agent get the same result.
7. **It sends nothing.** No telemetry and no update check.

## Behavior and evidence

| Invariant                                                | Violating example                                                 | Evidence the implementation supplies                                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Detection matches the project.                           | A Nuxt project is reported as Vite.                               | Fixtures: Vite, Nuxt 4, each with Tailwind 3, 4 and none; a workspace; not installed; a comment or syntax error in JSON. |
| Unsupported is explicit.                                 | Nuxt 4.3 is reported as supported, although the module needs 4.6. | One fixture per reason, checking exit code, message and JSON.                                                            |
| Detection has no side effects.                           | Loading `vite.config.ts` starts a plugin.                         | A fixture whose configuration writes a file when loaded; the folder is compared before and after.                        |
| `--json` is stable.                                      | A warning is printed before the object.                           | Parse standard output in every fixture; a schema test.                                                                   |
| The plan equals the write, and no existing file changes. | A file is created that the plan did not show.                     | Each writing command: compare plan, first run and second run on clean and edited projects.                               |
| User files survive.                                      | An existing `AGENTS.md` is replaced.                              | A conflict fixture where no file changes, including those without a conflict.                                            |
| The published package works.                             | A data file is missing from the tarball.                          | Packed smoke test through `npx` on Linux, macOS and Windows paths.                                                       |

Output is plain text with words, not only color or symbols, so it reads correctly
in a screen reader and in a log. `NO_COLOR` is respected.

## Compatibility and cost

A new package at the version of the release that contains it. Nothing existing
changes. **Its first publication needs a maintainer**, who also sets up trusted
publishing for the name.

### Before the first release {#first-release}

`packages/cli` is registered with `publishable: false`, so no release contains
it. Until a maintainer has set up publishing for the name `ghostvue`, a release
that contains it would stop after the packages before it are already on npm. The
change that adds it to the release does all of this together:

- set `publishable: true` in `scripts/workspace-packages.mjs`;
- in `packages/cli/package.json`, take the version of the other packages and add
  `publishConfig` and a changelog; add the name to the fixed group in
  `.changeset/config.json`;
- let `scripts/publish-release.mjs` and `scripts/check-export-integrity.mjs`
  accept a package whose archive is `ghostvue-<version>.tgz` and that has no
  exports;
- run the packed test on Windows and macOS too. CI has Linux only today.

An npm name is permanent in practice. If this contract is approved but the package
is delayed, nothing is reserved in advance.

## Declined

| Capability                                | Reason                                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Creating a new application                | `npm create vue` and `npm create nuxt` do that. GhostVue adds itself afterwards.               |
| Copying component source into the project | Components are updated through npm.                                                            |
| Interactive prompts                       | See rule 6.                                                                                    |
| Webpack, Vue CLI, Astro, Nuxt 3           | Not tested. They get the manual setup page.                                                    |
| Adding this to `@ghostvue/mcp`            | That server promises to be read-only.                                                          |
| Editing existing files                    | Needs a parser that keeps comments and formatting, so a dependency and an amendment to rule 2. |
