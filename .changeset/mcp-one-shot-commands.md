---
'@ghostvue/mcp': minor
---

`ghostvue-mcp` can look things up from the command line, for scripts and for agents whose host cannot attach an MCP server. Each tool is also a command that prints the tool's JSON and exits: `ghostvue-mcp get-component GhostSelect --package @ghostvue/themes`, `list-components`, `get-examples`, `search-docs` and `get-tokens`. Options are the tool's inputs in kebab case, and `ghostvue-mcp <command> --help` lists them. Errors go to stderr with a non-zero exit code.

Use the commands instead of reading files in the package's `dist/assets/`, whose layout is internal. With no arguments the server starts as before.
