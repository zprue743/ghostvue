# Assistive-technology review process

Assistive-technology (AT) review is required before promoting any interactive
component to `stable`. Automated browser and axe checks remain a baseline only:
they never mark `accessibility.verification.assistiveTechnology` as `passed`,
and components without recorded AT testing stay `not-reviewed`.

> This document establishes the review process and gate. It does **not** claim
> any screen-reader test has run, appoint an unavailable tester, or promote
> existing `experimental` components.

## Ownership and attribution

- **Coordination and final sign-off:** @zprue743 owns AT review coordination and
  final sign-off before a component is promoted to `stable`.
- **Tester attribution:** Identify and credit the actual person who ran each
  screen-reader session in both the review record and the manifest's
  `reviewer` field. Coordination or sign-off does not count as completed
  testing.

## Screen-reader and browser matrix

Before `stable`, every interactive component requires the **desktop baseline**
pairings. Conditional pairings are required whenever platform-specific
interactions, touch/virtual-cursor behavior, or known issues make them relevant.
For every conditional pairing that is not tested, record the explicit exclusion
reason in the review record.

| Pairing                      | Requirement | Target platform | When required / exclusion rule                                                                                                                            |
| ---------------------------- | ----------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **NVDA + Firefox**           | Required    | Windows desktop | Mandatory for every interactive component before `stable`.                                                                                                |
| **VoiceOver + Safari**       | Required    | macOS desktop   | Mandatory for every interactive component before `stable`.                                                                                                |
| **JAWS + Chrome**            | Conditional | Windows desktop | Required when enterprise Windows, virtual-cursor, or forms-mode interactions or known JAWS issues apply; otherwise record why excluded.                   |
| **VoiceOver + Safari (iOS)** | Conditional | iOS / iPadOS    | Required when touch exploration, rotor navigation, mobile virtual keyboard, or mobile overlay/focus-trap behavior applies; otherwise record why excluded. |
| **TalkBack + Chrome**        | Conditional | Android         | Required when Android touch exploration, swipe navigation, mobile input/virtual keyboard, or overlay dismissal applies; otherwise record why excluded.    |

## Required review evidence

Every AT review record must capture:

1. **Component and revision:** component name (`Ghost*`), package
   (`@ghostvue/vue` or `@ghostvue/themes`), and exact git commit SHA or
   published package version reviewed.
2. **Tester:** the person who executed the AT checks (distinct from coordinator
   and sign-off).
3. **Versions:** exact OS/platform, browser, and assistive-technology versions
   for every pairing tested.
4. **Scenarios:** concrete interaction scenarios checked (APG expectations,
   keyboard and focus flow, accessible names/descriptions/states, live-region
   or async announcements, disabled/read-only/error states, and portal/overlay
   entry and focus restoration where applicable).
5. **Results and exclusions:** pass/fail outcomes per pairing, any defects or
   workarounds found, and explicit rationale for any excluded conditional pairing.
6. **Sign-off:** @zprue743's coordination and final sign-off record before promotion.

## Review record template

Review records, and the review scripts that prepare them, live in
[`docs/contributing/reviews/`](../contributing/reviews/index.md).

Copy this template for each component AT review record (linked from the
component manifest's `reference` field via an `https://` URL or
repository-relative path):

```markdown
# Assistive-technology review: <GhostComponent>

- **Component:** `<GhostComponent>` (`<@ghostvue/vue | @ghostvue/themes>`)
- **Revision:** `<git-sha-or-package-version>`
- **Review date:** `<YYYY-MM-DD>`
- **Tester:** `<actual tester name / handle>`
- **Coordinator & final sign-off:** @zprue743 (`<pending | approved YYYY-MM-DD>`)

## Environment matrix

| Pairing                  | Requirement | OS version                 | Browser version           | AT version               | Outcome                    | Exclusion rationale / notes |
| ------------------------ | ----------- | -------------------------- | ------------------------- | ------------------------ | -------------------------- | --------------------------- |
| NVDA + Firefox           | Required    | `<e.g. Windows 11 24H2>`   | `<e.g. Firefox 140>`      | `<e.g. NVDA 2025.1>`     | `<pass / fail>`            | `—`                         |
| VoiceOver + Safari       | Required    | `<e.g. macOS 15.4>`        | `<e.g. Safari 18.4>`      | `<e.g. VoiceOver>`       | `<pass / fail>`            | `—`                         |
| JAWS + Chrome            | Conditional | `<OS or N/A>`              | `<Browser or N/A>`        | `<AT or N/A>`            | `<pass / fail / excluded>` | `<Required if excluded>`    |
| VoiceOver + Safari (iOS) | Conditional | `<iOS version or N/A>`     | `<Safari iOS or N/A>`     | `<VoiceOver iOS or N/A>` | `<pass / fail / excluded>` | `<Required if excluded>`    |
| TalkBack + Chrome        | Conditional | `<Android version or N/A>` | `<Chrome Android or N/A>` | `<TalkBack or N/A>`      | `<pass / fail / excluded>` | `<Required if excluded>`    |

## Scenarios tested

- [ ] Name, role, value, and state announcements match the component specification and APG pattern.
- [ ] Keyboard navigation, focus entry, focus trapping (if modal), and focus restoration work with the virtual cursor / screen reader active.
- [ ] Disabled, read-only, invalid/error, loading, and expanded/selected state changes announce as expected.
- [ ] `<Add component-specific scenarios here>`

## Results and findings

- **Overall outcome:** `<pass / fail>`
- **Summary:** `<Concise summary of what was verified, defects found, and conditional exclusions>`
- **Follow-up issues:** `<None or links to GitHub issues>`
```

## One record for several components

A test session usually covers many components in one sitting. Use this template
when the same person, version, and setup apply to all of them. It replaces the
single-component template and covers all three test passes: keyboard only, NVDA,
and VoiceOver. Save it as
`docs/contributing/reviews/<YYYY-MM-DD>-<session>.md`.

- **One version per record.** Start a new record when you test a newer version.
- **One row per component.** Every result is `pass`, `fail`, or `not tested`.
  Never leave a cell empty, and never copy a result from another row or column.
- **A `fail` needs a finding** with the step, what was expected, what happened,
  and the issue that tracks it.
- **Keep a pass that did not run** in both tables. Write `not tested` in its
  column, and the reason in its row under "Setup".

```markdown
# Review: <session name>

- **Version:** `<git-sha-or-package-version>`
- **Steps:** `<link to the test steps that were followed>`
- **Coordinator & final sign-off:** @zprue743 (`<pending | approved YYYY-MM-DD>`)

## Setup

| Pass               | Date           | Tester            | OS version               | Browser version      | Screen reader version |
| ------------------ | -------------- | ----------------- | ------------------------ | -------------------- | --------------------- |
| Keyboard           | `<YYYY-MM-DD>` | `<GitHub handle>` | `<e.g. Windows 11 24H2>` | `<e.g. Firefox 140>` | none                  |
| NVDA + Firefox     | `<YYYY-MM-DD>` | `<GitHub handle>` | `<e.g. Windows 11 24H2>` | `<e.g. Firefox 140>` | `<e.g. NVDA 2025.1>`  |
| VoiceOver + Safari | `<YYYY-MM-DD>` | `<GitHub handle>` | `<e.g. macOS 15.4>`      | `<e.g. Safari 18.4>` | VoiceOver             |

## Results

| Component          | Package                             | Keyboard                     | NVDA + Firefox               | VoiceOver + Safari           | Finding        |
| ------------------ | ----------------------------------- | ---------------------------- | ---------------------------- | ---------------------------- | -------------- |
| `<GhostComponent>` | `<@ghostvue/vue, @ghostvue/themes>` | `<pass / fail / not tested>` | `<pass / fail / not tested>` | `<pass / fail / not tested>` | `<none, or 1>` |

## Conditional pairings

| Pairing                  | Components              | Outcome                    | Versions, or why excluded |
| ------------------------ | ----------------------- | -------------------------- | ------------------------- |
| JAWS + Chrome            | `<all, or their names>` | `<pass / fail / excluded>` | `<required>`              |
| VoiceOver + Safari (iOS) | `<all, or their names>` | `<pass / fail / excluded>` | `<required>`              |
| TalkBack + Chrome        | `<all, or their names>` | `<pass / fail / excluded>` | `<required>`              |

## Findings

1. `<GhostComponent>`, `<pass>`, step `<number>`: expected `<text>`, got `<text>`. Issue: `<link>`
```

The keyboard column becomes `manual` evidence in the component's manifest, and
each screen-reader column becomes one `assistiveTechnology` entry. All of them
point `reference` at the same record.

## Manifest integration

Record completed AT review evidence in the component manifest under
`accessibility.verification.assistiveTechnology` using manifest `schemaVersion`
`1.1.0` (see
[accessibility verification](../architecture/component-manifest.md#accessibility-verification)):

- Keep `status: "not-reviewed"` and `evidence: []` until real AT testing has
  been completed.
- When AT testing completes, set `status` to `"passed"` (or `"failed"` if a
  blocking defect was found) and add one `evidence` entry per tested pairing.
- Credit the **actual tester** in `reviewer`, record exact versions in
  `environment` (`platform`, `browser`, `assistiveTechnology`), point
  `reference` to the review record, and summarize the outcome and any
  conditional exclusions in `summary`.
- Keep `automatedKeyboard` and `manual` independent; never copy automated
  results into `assistiveTechnology`.

```json
{
  "schemaVersion": "1.1.0",
  "accessibility": {
    "verification": {
      "assistiveTechnology": {
        "status": "passed",
        "evidence": [
          {
            "component": "GhostButton",
            "package": "@ghostvue/vue",
            "revision": "0.1.0",
            "date": "2026-11-20",
            "reviewer": "Actual Tester",
            "environment": {
              "assistiveTechnology": "NVDA 2025.1",
              "browser": "Firefox 140",
              "platform": "Windows 11 24H2"
            },
            "reference": "https://github.com/zprue743/ghostvue/issues/...",
            "summary": "NVDA+Firefox passed name, role, disabled, and activation checks; conditional mobile/JAWS pairings excluded (native button semantics only)."
          },
          {
            "component": "GhostButton",
            "package": "@ghostvue/vue",
            "revision": "0.1.0",
            "date": "2026-11-20",
            "reviewer": "Actual Tester",
            "environment": {
              "assistiveTechnology": "VoiceOver",
              "browser": "Safari 18.4",
              "platform": "macOS 15.4"
            },
            "reference": "https://github.com/zprue743/ghostvue/issues/...",
            "summary": "VoiceOver+Safari desktop passed focus, activation, and state announcements."
          }
        ]
      }
    }
  }
}
```

## Testing again after a change

`pnpm reviews:changed` lists every reviewed component whose files changed after
the tested version, with those files. Start with these components instead of
testing all of them again. `pnpm -s reviews:changed --json` is for tools.

- It reads the `manual` and `assistiveTechnology` evidence in the manifests, so
  a result counts once it is in the manifest. For each pairing it uses the
  latest entry. Evidence on a part is compared on its own.
- The files of a component are its source and its parts, the modules they
  import, the types that define its props, the themed wrappers, and the theme
  stylesheets. Development warnings are left out. Base styles and tokens, which
  every themed component uses, are listed once.
- A listed file can have changed in a way nobody can notice. Read its diff
  first. Then either test the component again, or say in the pull request why
  the earlier result still holds.
- A tested version that is not in your checkout is reported as such. Run
  `git fetch --tags` and try again: until then nothing is known about that
  component.

It cannot see everything. Check these by hand:

- a new version of an npm dependency, such as the positioning or date library;
- components that an app or example combines, such as an input inside a field.
  Only submenus are counted with the menus they open from.

The command only reports. It changes no status and is not part of
`pnpm verify`.

## Promoting a component to `stable`

A component manifest may set `"status": "stable"` only when all of the following
hold:

1. The [component gate](../contributing/component-gate.md) is satisfied (approved
   spec, unit/Vue/type/browser tests, public docs, and valid manifest).
2. `accessibility.verification.assistiveTechnology.status` is `"passed"`.
3. `assistiveTechnology.evidence` includes recorded desktop evidence for both
   **NVDA + Firefox** and **VoiceOver + Safari**, plus any relevant conditional
   pairings (with explicit exclusions documented in the review record).
4. @zprue743 has recorded final sign-off on the review record, and the actual tester
   is credited in `reviewer`.

`pnpm manifests` (run by `pnpm verify:static`) enforces items 2 and 3
automatically: any manifest with `"status": "stable"` fails validation if
`assistiveTechnology.status` is not `"passed"` or if either **NVDA + Firefox**
or **VoiceOver + Safari** desktop evidence is missing.
