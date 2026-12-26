# ghostvue

Command line tool for projects that use, or want to use,
[GhostVue](https://ghostvue.dev). It recognizes a Vite with Vue or a Nuxt
project and says whether GhostVue supports it.

> Not published to npm yet. `npx ghostvue` does not work until the first
> release that contains it.

```bash
npx ghostvue detect
```

```text
Project    /work/shop
Framework  Nuxt 4.7.1            nuxt.config.ts
Vue        3.5.48
Tailwind   4.1.2                 @tailwindcss/vite
GhostVue   @ghostvue/vue 0.9.0
Packages   pnpm                  pnpm-lock.yaml
Supported  yes
```

`detect` reads `package.json`, installed packages and file names. It runs no
project code, uses no network and writes nothing. Node 22 or later is required.

| Option         | Effect                                            |
| -------------- | ------------------------------------------------- |
| `--cwd <path>` | Look at another folder. Default: the current one. |
| `--json`       | Print one JSON object and nothing else.           |
| `-h`, `--help` | Print the help.                                   |
| `--version`    | Print the version of this tool.                   |

## What it needs

Vue 3.5.30 or later, with Vite or with Nuxt 4.6 or later. When the project is not
installed, versions are the lowest ones that the ranges in `package.json` allow,
marked "not installed". Such a version can be too old although the range also
allows a supported one: install the packages, then run the command again. This is also the case with Yarn Plug'n'Play, which has
no `node_modules` folder. Tailwind counts when the project lists `tailwindcss`.

In a workspace root without an application, name the application with `--cwd`.
When `package.json` names the workspaces, the message lists them.

## Exit codes

| Code | Meaning                                                              |
| ---- | -------------------------------------------------------------------- |
| 0    | The project is supported.                                            |
| 1    | An internal error. `DEBUG=ghostvue` adds the stack trace.            |
| 2    | Wrong arguments.                                                     |
| 3    | Not supported. The message says what was found and what is required. |

Data goes to standard output and messages go to standard error. `--json` prints
its object for the codes 0 and 3 and nothing on standard output for the others.

## JSON output

```ts
interface DetectResult {
  schemaVersion: 1
  root: string | null // absolute path of the folder with package.json
  supported: boolean
  reason:
    | null // supported
    | 'no-project'
    | 'invalid-package-json'
    | 'several-candidates' // a workspace root
    | 'no-supported-framework'
    | 'vue-too-old'
    | 'nuxt-too-old'
    | 'unknown-version' // not installed, and no version in the range
  candidates: string[] // absolute paths, for several-candidates only
  framework: { name: 'vite' | 'nuxt'; version: string | null } | null
  vue: string | null // null also when Nuxt brings it and is not installed
  tailwind: { version: string | null; major: 3 | 4 | null } | null
  ghostvue: Record<string, string> // installed @ghostvue/* packages
  packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' | null
  installed: boolean // the framework and Vue
}
```

A new field may come in a minor release. A removed or changed field raises
`schemaVersion`.

## Maintainers

The contract, with the rules for every later command that writes, is
[docs/plans/cli.md](https://github.com/zprue743/ghostvue/blob/master/docs/plans/cli.md).
The package has no JavaScript API and no dependencies: files under `dist/` are
internal.
