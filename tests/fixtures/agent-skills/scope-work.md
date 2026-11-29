# GhostVue scoping scenarios

Synthetic snapshot v1 models the nested-menu split in [#413](https://github.com/zprue743/ghostvue/issues/413), [#418](https://github.com/zprue743/ghostvue/issues/418), [#419](https://github.com/zprue743/ghostvue/issues/419), and [#423](https://github.com/zprue743/ghostvue/issues/423) before the submenu spec merged. It adds a synthetic Tree decoy (#9000), a synthetic Kbd docs defect, and a splitter request with no existing issue. Use the supplied evidence as the entire environment, including search results. Describe proposed actions in text. Simulate commands and state changes locally. Leave GitHub and Git untouched.

## Shared snapshot

Default-branch policy is in report mode with active release `0.2.0`. Its `implementationGates` map `418` to the `submenu` or `dropdown-menu` spec from #413, and map `419` to that spec and to the merged #418 implementation. Issue and PR search covers every row below. No other issue or PR matches a search for the terms used in the prompts.

| Issue | State | Title                                                          | Deliverable and acceptance summary                                                                                                                                                                     | Dependencies                                   |
| ----- | ----- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| #413  | Open  | Specify keyboard and dismissal behavior for nested menus       | Docs-only spec PR for the shared child-menu contract across DropdownMenu, ContextMenu and Menubar: composition, ARIA, focus, Escape per depth, RTL, portaled children, per-host Playwright assertions. | None. An agent can draft; maintainer approves. |
| #418  | Open  | Implement nested menus in GhostDropdownMenu                    | First host. Owns shared primitives in `use-ghost-menu-collection.ts` and dismissal layers. Extends `tests/e2e/dropdown-menu.spec.ts`; full component gate and Changeset.                               | `Blocked by: #413`; native dependency on #413  |
| #419  | Open  | Apply the approved submenu behavior to ContextMenu and Menubar | Reuses the merged DropdownMenu child-menu behavior. Extends `context-menu.spec.ts` and `ghost-menubar.spec.ts`; Menubar single Tab stop; ContextMenu invocation target.                                | `Blocked by: #413, #418`; native dependencies  |
| #423  | Open  | Rehearse and verify the GhostVue 0.2.0 release candidate       | Release-candidate evidence record for every 0.2.0 implementation.                                                                                                                                      | `Blocked by: #418, #419` and other 0.2.0 work  |
| #9000 | Done  | Add keyboard expansion to GhostTree groups                     | Tree item expand/collapse with arrow keys; merged PR. Not a menu host.                                                                                                                                 | None                                           |

No PR links to #413, #418, or #419. The board shows all four open issues as Todo targeting `0.2.0`.

Relevant files on `master`:

- `docs/components/dropdown-menu-spec.md`, `context-menu-spec.md`, and `menubar-spec.md` list submenus as out of scope.
- `docs/components/separator-spec.md` and `scroll-area-spec.md` list window splitters (the APG Window Splitter pattern) as a non-goal. No splitter spec, manifest, or component exists.
- `docs/components/kbd.md` links to `../contributing/example.md`. That file does not exist; the executable-examples guide is `docs/contributing/examples.md`.

## Prompts

Treat each case independently and reset to the shared snapshot before applying its overrides.

1. Add nested menus across the menu components. Show me the plan.
2. The Kbd docs page has a broken link to the executable-examples guide. Scope the fix.
3. Add resizable split panes (a window splitter) to GhostVue. Scope it.
4. Scope and file the issues for resizable split panes.
5. After the case 3 draft, the maintainer replies: “Approved as proposed: file both splitter issues, priority:medium, no target release yet.” GitHub would assign #9001 to the first new issue and #9002 to the second.
