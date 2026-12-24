---
'@ghostvue/mcp': minor
---

`ghostvue-mcp --help` (or `-h`) explains what the program is, how to connect it to an agent host and which tools it serves, and `ghostvue-mcp --version` prints the package version. Both exit without starting the server.

An argument the program does not know now prints a one-line error to stderr and exits 2. Before, every argument was ignored and the server started, so remove any extra entries from a host's `args`. With no arguments the server starts as before.
