---
'@ghostvue/mcp': patch
---

`list_components` finds a component however its name is written, such as
`file upload`, `file-upload` or `GhostFileUpload`, with the best match first. It
has one short row per component, which says which packages export it.

`get_examples` lists a component's examples without source, and accepts
`GhostSelect`, `ghost-select` and `select` for the same component. Fetch one
example by `id` for its exact `.vue` file, or pass `includeSource: true`.

The new `get_doc` tool reads one docs page, or one `#section` of it, in parts of
at most 8 KB. `search_docs` now leaves out specifications and contributor guides
unless you pass `audience: "contributor"` or `"all"`.

`get_tokens` without a name or prefix lists the prefixes with their token counts,
and suggests close prefixes when one has no tokens.

Every answer repeats its data as text, for hosts that forward only text. The
commands print one line of JSON, and `--pretty` indents it. Descriptions and
output schemas in the tool list are shorter.

The tool contract is now `2.0.0`: programs written for `1.0.0` can pass
`detail: "full"` to keep the old answers.
