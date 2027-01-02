# MCP compact responses and compatibility (specification)

**Status:** approved by @zprue743 on 2026-12-25; target 0.9.0. Proposed and
independently reviewed in
[#1107](https://github.com/zprue743/ghostvue/pull/1107). Implemented;
the [MCP server page](/tooling/mcp-server) describes what ships. "Today" in this
note is the 0.8.0 server.

**Related:** [first MCP release](/plans/gho-17-mcp-first-release) (the 1.0.0
tool contract), [ADR 0015](/adr/0015-mcp-server-first-release),
[component manifests](/architecture/component-manifest#proposed-1-3-0) (the
data the compact response needs), [AI agents](/tooling/ai-agents).

## 1. What changes for a client {#summary}

An agent that adds a dialog today makes one call for each of its seven parts
and reads 25 KB of JSON. A host that passes only text to its model gets a
one-line sentence instead of the data. This contract fixes both:

- Tools answer in a **compact** form by default. The complete answers of
  today stay available with `detail: "full"`.
- One request can return a component with all its parts, or several components.
- The text block carries the same data as the structured result.
- Every compact response has a size limit that CI measures.

Changing a default breaks clients that read the old one, so the tool contract
moves from `1.0.0` to `2.0.0`, once ([section 3](#versions)).

## 2. Measured today {#baseline}

Measured on 2026-12-25 against the built 0.8.0 server. Sizes in this document
are UTF-8 bytes of the serialized structured result. The compact sizes come
from a prototype over the same manifests.

| Task                               | Today                    | Compact prototype |
| ---------------------------------- | ------------------------ | ----------------- |
| `tools/list`, all five tools       | 15,552                   | not prototyped    |
| `list_components` without filters  | 123,695 for 200 of 280   | 8,613 for 50      |
| `list_components` for "data table" | 0 rows                   | not prototyped    |
| Themed Button                      | 14,670                   | 1,619             |
| Themed Dialog with every part      | 25,325 in 7 calls        | 4,781 in 1 call   |
| Themed Select with every part      | 32,643 in 7 calls        | 4,672 in 1 call   |
| Dialog and Select together         | 57,968 in 14 calls       | 9,220 in 1 call   |
| Examples for Select                | 52,998 with every source | 2,239 metadata    |
| Text block next to any of these    | one sentence, 60 to 75   | the same data     |

"File upload" and "dropdown menu" find no component today either, because the
search matches the exact spelling of a name or description.

## 3. Versions and negotiation {#versions}

**Tool contract.** `schemaVersion` in every payload is the version of the tool
contract.

| Change                                                                      | Bump  |
| --------------------------------------------------------------------------- | ----- |
| New optional input, new output field, new tool, new error code              | minor |
| Removed or renamed field, changed type or meaning, changed default or limit | major |
| Other text inside a signature line, with the same grammar                   | none  |

- The first change that alters a default sets `2.0.0`. All other changes in
  this document, except [accepted values](#get-component), ship in the same npm
  release as that one, so clients adapt
  once.
- Clients check the major version only, ignore fields they do not know and
  treat an unknown error code as a general failure.
- `schemaVersion` is `2.0.0` in every mode, also with `detail: "full"`.
- [Accepted values](#get-component) are a change of the last kind: a `props`
  line keeps its grammar, with a TypeScript type in the same place. A manifest
  inside a full answer carries its own `schemaVersion`.
- The server does not vary answers by client name. Behavior that depends on
  who asks cannot be tested or documented.

**Staying on the old behavior.** A program written for `1.0.0` has two
choices, and neither needs a server setting:

1. Keep the package pinned, for example `@ghostvue/mcp@0.8.0`.
2. Upgrade and add `detail: "full"` to its calls. All five existing tools
   accept it. Every `1.0.0` field is then present with the same name, type and
   meaning, defaults and limits are those of `1.0.0`, and the only new fields
   are `detail` and what the embedded manifests gained.

**Package version.** `expectedGhostvueVersion` keeps working as today: a
mismatch fails with `VERSION_MISMATCH` before any work. The `ghostvue` stamp
stays on every payload. Its `version` and `assetBundleId` tell a client when a
cached answer is stale.

**MCP protocol version.** Unchanged. The server negotiates `2025-11-25`,
`2025-06-18`, `2025-03-26`, `2024-11-05` and `2024-10-07`, and offers
`2025-11-25` to a client that asks for anything else. Clients built for the
newer protocol without a handshake try `server/discover` first. The server
answers that with "method not found", and those clients then use the
handshake. Moving to the next major version of the MCP SDK is a separate
dependency decision, needed when a documented host drops that fallback or the
current SDK stops getting fixes.

## 4. Detail levels {#detail}

The five existing tools accept `detail`. The result repeats it, so a stored
answer says what it left out. `get_doc` is new and has one form.

| Value       | For                         | Contains                                                                          |
| ----------- | --------------------------- | --------------------------------------------------------------------------------- |
| `"compact"` | Writing a feature; default  | What a consumer types: imports, props, models, events, slots, labels, example ids |
| `"styling"` | Writing CSS                 | Compact, plus parts, states, attributes, custom properties and the root element   |
| `"full"`    | Tools and existing programs | The `1.0.0` payload                                                               |

`"styling"` applies to `get_component` only; elsewhere it is `INVALID_INPUT`.

**A compact answer never drops these**, because leaving one out produces code
that fails:

- a required prop, a `v-model` name, an event payload type or a slot binding;
- a required ARIA attribute or a required provider;
- the package to import from, and a stylesheet that `default.css` lacks;
- a `deprecated` note.

It leaves out verification evidence, the specification link, schema
identifiers, bundle paths, descriptions after their first sentence, the name of
a type whose accepted values it shows, and key
descriptions. Fields without content are absent rather than empty.

## 5. Tools {#tools}

### `list_components` {#list-components}

One row per component name, not one per package:

```json
{
  "name": "GhostDialog",
  "summary": "Window over the page that asks for focus or a decision.",
  "packages": {
    "@ghostvue/vue": "experimental",
    "@ghostvue/themes": "experimental"
  }
}
```

- `packages` maps each package that exports the name to its status. A
  component without a themed export is listed with `@ghostvue/vue` alone and is
  never left out.
- `query` ignores case, spaces, hyphens and the `Ghost` prefix. "file upload",
  "file-upload", "fileUpload" and "GhostFileUpload" give the same rows. Order:
  exact name, name that starts with the query, name that contains it, summary
  or description that contains every word; then by name.
- Default `limit` is 50. With `detail: "full"` it stays 200, with today's rows
  and order.
- `nextCursor` belongs to one combination of filters, detail level and asset
  bundle. Using it with another fails with `INVALID_INPUT`. Following it to
  the end returns every match exactly once.

### `get_component` {#get-component}

| Input     | Rule                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------- |
| `name`    | One component. Exactly one of `name` and `names`.                                                  |
| `names`   | 1 to 10 components of the same `package`.                                                          |
| `package` | As today; default `@ghostvue/vue`.                                                                 |
| `parts`   | Default `true`: the root of a family brings its members. `false` returns only the names asked for. |
| `detail`  | [Section 4](#detail). `"full"` takes one `name`; `names` or `parts` with it is `INVALID_INPUT`.    |

Asking for a part, such as `GhostDialogTitle`, returns that part and names its
root. Two names from one family give one family entry.

```json
{
  "schemaVersion": "2.0.0",
  "ghostvue": { "…": "…" },
  "detail": "compact",
  "package": "@ghostvue/themes",
  "families": [
    {
      "family": "button",
      "root": "GhostButton",
      "import": "import { GhostButton } from '@ghostvue/themes'",
      "styles": {
        "includedInDefault": true,
        "scope": "self",
        "palettes": [
          "@ghostvue/themes/tokens.css",
          "@ghostvue/themes/calm.css",
          "@ghostvue/themes/vibrant.css",
          "@ghostvue/themes/mono.css"
        ],
        "imports": [
          { "specifier": "@ghostvue/themes/base.css" },
          { "specifier": "@ghostvue/themes/recipes/button.css" }
        ]
      },
      "components": [
        {
          "name": "GhostButton",
          "summary": "Styled button with variants, tones, sizes, and an icon-only option.",
          "status": "experimental",
          "props": [
            "variant?: 'solid' | 'soft' | 'outline' | 'ghost' = \"solid\" // Visual treatment.",
            "size?: 'sm' | 'md' | 'lg' = \"md\" // Control size."
          ],
          "slots": [
            "default() // Button label and optional decorative content such as an icon."
          ],
          "accessibility": { "role": "button", "keyboard": ["Enter", "Space"] },
          "exposed": ["blur", "element", "focus"],
          "examples": ["button/themed", "button/icon-only"]
        }
      ]
    }
  ]
}
```

- **Signature lines.** A prop is `name: type // text` when required and
  `name?: type = default // text` when optional. An event is
  `name: payload type // text`. A slot is `name(binding: type, …) // text`, or
  `name(bindingType)` when the manifest records only the type. The type is
  copied from the manifest, unshortened, except that accepted values replace the
  name of a type.
  - **Accepted values** (accepted on 2026-12-29 for `0.10.0`, implemented;
    see [component manifests](/architecture/component-manifest#accepted-values)): a
    prop whose manifest entry has `values` shows them in place of the type:
    `side?: 'bottom' | 'end' | 'start' | 'top' = "end" // …` instead of
    `side?: GhostDrawerSide = "end" // …`. The name of the type stays in
    `detail: "full"`.
- **Inheritance is resolved.** A themed component lists the headless props it
  forwards, so there is no second manifest to merge.
- `models` lists `v-model` prop names. `accessibility.aria` lists required
  attributes. `setup` appears when a provider is needed or the component
  renders in a portal.
- `import` names only what the requested package exports. A member that the
  package lacks is left out of `components` and named in `notExported` with the
  package that has it. This matters for the table parts until the
  [themed exports](/plans/themed-exports) are complete.
- `styles` is present for a `@ghostvue/themes` request, and for a
  `@ghostvue/vue` request when the family has an opt-in recipe. Other headless
  requests have none, because the recipes do not style headless parts.
  - An app that loads `default.css` needs nothing more when
    `includedInDefault` is true.
  - An app without `default.css` loads exactly one of `palettes`, then
    `imports` in order. An app with it skips `palettes` and `base.css`.
  - `when` on an import is a condition, such as `appearance="button"` for the
    button recipe of a link.
  - `scope: "host"` means an ancestor needs `class="ghost-theme"`. Without it
    the recipe does nothing.

**When a batch is too large.** A compact or styling result is at most 24,576
bytes. The server adds whole families in the order asked, and the first is
always included. `omitted` holds the component names of the request whose
family did not fit, exactly as they were sent, so the client can pass the list
back as `names`. A family is never cut in the middle, and nothing is dropped
without being named.

**Unknown names.** One unknown name fails the whole request with `NOT_FOUND`,
because code written from half an answer looks complete. The message names
each unknown entry. `data.suggestions` holds up to five close names.

### `get_examples` {#get-examples}

- `component` returns metadata without source: id, title, description and
  layer. It accepts `GhostSelect`, `ghost-select` and `select`.
- `id` returns one example with its exact source.
- `includeSource` still wins when given, in every mode. `detail: "full"`
  restores source for `component`.

### `get_tokens` {#get-tokens}

- Without `name` or `prefix`, the header gains `prefixes`: each prefix of one
  and two segments with its token count. No token is listed.
- `detail: "full"` returns the `1.0.0` header without `prefixes`.
- An unknown `prefix` still succeeds with `matchCount: 0`, as in `1.0.0`, and
  adds `suggestions` with up to five close prefixes.

### `search_docs` and `get_doc` {#docs}

- `search_docs` gains `audience`: `"consumer"` (default), `"contributor"` or
  `"all"`. Specifications, architecture records and contributor guides are
  contributor pages. An explicit `section` on a contributor section without
  `audience` still searches that section. With `detail: "full"` the default is
  `"all"`.
- A new tool, `get_doc`, reads one page or section by the `link` a search hit
  returned, with an optional `#anchor`. Without an anchor it returns the
  heading list and the start of the page. Long content continues with
  `cursor`. A page is cut between blocks, never inside a code block; a single
  block above the limit is returned whole, and its size counts as a failure
  in the budget check. An unknown page or anchor is `NOT_FOUND` with
  suggestions.

### Errors {#errors}

The error envelope and codes stay as they are. `data.suggestions`, an array of
strings, is new and optional. No tool adds a code in this contract.

## 6. Structured and text results {#text}

`content` has exactly one text block. It is
`JSON.stringify(structuredContent)`, without indentation, in every mode.

- A host that forwards only text gives its model the same data. The MCP
  specification recommends this for structured results.
- `JSON.parse(content[0].text)` deep-equals `structuredContent`. That is the
  parity rule, with no second format to maintain.
- A host that forwards both spends more than twice the tokens, because quotes
  in the text are escaped. Dialog and Select together then cost about 20 KB,
  less than Select alone costs today.
- An error stays text only, as today.

Rejected: Markdown text, which needs its own tests and can disagree with the
data, and text only, which breaks clients that read structured results.

`outputSchema` stays declared for every tool. It describes the envelope and
the top-level fields and leaves nested objects open, which cuts most of the
tool list's size. The server still validates its own output strictly in tests.

**Command line.** `ghostvue-mcp <command>` prints the same compact JSON on one
line. `--pretty`, an option without a value, indents it. Both parse to the
same value. `ghostvue-mcp get-component GhostSelect` keeps working: today a
bare value is accepted when a tool has exactly one required input, and
`get_component` no longer has one. Each tool therefore states which input a
bare value fills, `name` for `get_component` and `query` for `search_docs`.

## 7. Response limits {#budgets}

| Response                                               | Limit in bytes                        | Measured, prototype    |
| ------------------------------------------------------ | ------------------------------------- | ---------------------- |
| `tools/list`, each tool                                | 1,800                                 | today 3,110 average    |
| `list_components`, default page                        | 10,240                                | 8,613                  |
| `get_component`, one component, compact                | 9,216, was 6,144                      | 5,504 (DataTable)      |
| `get_component`, Dialog with parts, compact            | 8,192                                 | 4,781                  |
| `get_component`, any one family, compact               | 18,432, was 16,384 and 12,288         | 11,772 (DataTable)     |
| `get_component`, any one family, styling               | 24,576, was 22,528, 18,432 and 14,336 | 12,305 (DataTable)     |
| `get_component`, Dialog and Select, compact            | 16,384                                | 9,220                  |
| `get_component`, any batch, compact or styling         | 24,576                                | enforced at runtime    |
| `get_examples` by component, without source            | 4,096                                 | 2,239 (Select)         |
| `get_examples` by id                                   | source plus 1,024                     | not prototyped         |
| `get_examples` by component with `includeSource: true` | sources plus 1,024 for each example   | 52,998 today (Select)  |
| `list_components`, each row above the default page     | 256                                   | 172                    |
| `get_examples` without a filter, default page          | 12,288                                | 9,665 today            |
| `get_tokens` without a filter                          | 3,072                                 | not prototyped         |
| `get_tokens` by prefix, default limit                  | 20,480                                | 18,246 today (`color`) |
| `search_docs`, default page                            | 5,120                                 | 4,032 today            |
| `get_doc`, one page of results                         | 8,192                                 | not prototyped         |
| Any error                                              | 1,024                                 | 274 today              |

`detail: "full"` has no limit. Its structured result is as large as today, and
the text block now repeats it, so the message is a little over twice as large.
A larger `limit` than the default in `get_examples`, `get_tokens` and
`search_docs` has no limit of its own either.

- Three limits were raised when `get_component` was built. The default slot of
  the data table lists each binding with its type since manifests have them, and
  the prototype had only the name of the bindings type. The data table is now
  7,925, 14,625 and 16,139 bytes. Every other component and family is within the
  first limits.
- The limits live in one checked-in file next to the MCP tests. The test
  measures the real server over stdio for every public component and family,
  not a sample. It also measures the whole tool result with its text block,
  which may be at most 2.25 times the limit in the table.
- Raising a limit is a change to that file. The pull request states the old
  size, the new size and the field that needs it, and a maintainer reviews it.
  A generated or automatic update of the file is not allowed.
- The build fails above a limit. It does not shorten text to fit.
- [Accepted values](#get-component) fit within every limit, and no limit
  changes. Measured on 2026-12-29 with a prototype over every component and
  family:

  | Response                        | Before | After  | Limit  |
  | ------------------------------- | ------ | ------ | ------ |
  | Largest component, compact      | 8,137  | 8,137  | 9,216  |
  | Largest family, compact         | 17,453 | 17,447 | 18,432 |
  | Largest family, styling         | 21,068 | 21,062 | 22,528 |
  | Family that grows most, compact | 7,148  | 7,302  | 18,432 |
  | `list_components`, default page | 8,137  | 8,137  | 10,240 |
  | `tools/list`, `get_component`   | 1,796  | 1,796  | 1,800  |

  All 1,288 measured compact and styling answers together grow by 0.7%. A batch
  still stops at 24,576 bytes and names what it left out, so a request of
  many overlay families can need one more call.

## 8. Compatibility matrix {#matrix}

Every row is one automated case against the packed server.

| Client                         | Request                                                                        | Expected                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Program written for `1.0.0`    | Its old calls to all five tools plus `detail: "full"`                          | Validates against the frozen `1.0.0` output schemas, apart from `schemaVersion`, the added `detail` and new manifest fields |
| Program written for `1.0.0`    | Its old calls unchanged                                                        | Compact result with `schemaVersion` `2.0.0`, so a check of the major version stops it cleanly                               |
| Program pinned to 0.8.0        | `expectedGhostvueVersion: "0.8.0"` on a newer server                           | `VERSION_MISMATCH` before any work                                                                                          |
| Structured host, `2025-11-25`  | `get_component` for Dialog and Select, themed                                  | Two families in `structuredContent`, 14 components, at most 16,384 bytes                                                    |
| Text-only host                 | The same request; the test reads only `content`                                | One text block that parses to the same value                                                                                |
| Oldest protocol, `2024-11-05`  | `initialize`, `tools/list`, one compact call                                   | Same protocol version back, and the text block has the data; `structuredContent` may be ignored                             |
| Client without a handshake     | `server/discover`, then `initialize`                                           | "Method not found", then a normal session                                                                                   |
| Client that asked for too much | Ten large families, then requests with `omitted` as `names` until it is absent | Each request succeeds, and together they hold every family once                                                             |
| Shell script                   | `ghostvue-mcp get-component GhostSelect`, with and without `--pretty`          | Both outputs parse to the same value; exit code 0                                                                           |

## 9. Rules, failing examples and evidence {#invariants}

| Rule                                                                                                | An example that must fail                                                                              | Evidence belongs to the task that builds |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| Compact keeps everything in the [section 4](#detail) list                                           | A Dialog answer without the required `aria-labelledby` note of its content part                        | Compact family lookup                    |
| Compact, styling and full agree with the canonical manifests, and a themed default is the wrapper's | A slot binding is renamed in a manifest and the old name is still served                               | Compact family lookup                    |
| Full equals `1.0.0`                                                                                 | `inheritedManifest` is missing for a themed component                                                  | Compact family lookup                    |
| Nothing is dropped silently                                                                         | A batch of ten families returns seven and no `omitted`, or `omitted` holds a name that `names` rejects | Compact family lookup                    |
| Responses stay within [section 7](#budgets)                                                         | A second description sentence takes the DataTable family over 18,432                                   | The task that builds each tool           |
| Differently written names find the same component                                                   | "data table" returns no rows, or the headless-only viewport is missing                                 | Ranked component search                  |
| Paging returns each match once                                                                      | A cursor is accepted after the asset bundle changed                                                    | Ranked component search                  |
| Looking for examples returns no source; an id returns the exact file                                | `component: "select"` contains `<script setup>`                                                        | Example lookup                           |
| An empty token lookup lists prefixes, not tokens                                                    | The header response contains a `tokens` array                                                          | Token lookup                             |
| Consumer search excludes contributor pages, and a late heading can be read                          | A specification is a default hit; a heading after 12,000 characters is unreachable                     | Documentation lookup                     |
| Text equals structured data, in tools and on the command line                                       | The text block is a sentence, or `--pretty` changes a value                                            | Text and command-line output             |
| Older protocols and changed bundles are handled                                                     | The `2024-11-05` case returns an empty text block                                                      | Text and command-line output             |

The first of these tasks to merge brings the limits file, the frozen `1.0.0`
schemas and the matrix test. Each later one adds its rows. A task is done when
its failing examples were seen to fail once and pass afterwards.

## 10. Not included {#out-of-scope}

- A server-wide setting for the old defaults: the same call would mean
  different things on two machines.
- Separate compact tools next to the current ones: every host would pay for
  twice the tool list.
- An HTTP transport and `validate_usage`, which have their own plans.
- A tool that returns a complete workflow. It can follow once these answers
  exist, and it adds a tool without changing this contract.
