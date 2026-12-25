export const MCP_VERSION_PIN_PATHS: readonly string[]

export function findMcpVersionPins(markdown: string): string[]

export function syncMcpVersionPins(
  root: string,
): Promise<{ version: string; changed: string[] }>
