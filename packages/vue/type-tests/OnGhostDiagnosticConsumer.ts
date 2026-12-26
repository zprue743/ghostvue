import { onGhostDiagnostic, type GhostDiagnostic } from '../src'

const seen: GhostDiagnostic[] = []

const stop: () => void = onGhostDiagnostic((diagnostic) => {
  seen.push(diagnostic)
})
stop()

export const texts: string[] = seen.flatMap(({ code, message, url }) => [
  code,
  message,
  url,
])
export const levels: ('warn' | 'error')[] = seen.map(({ level }) => level)

// Codes are added in minor releases, so a comparison takes any text.
export const isDeprecation = seen.some(({ code }) => code === 'GHOST005')

// @ts-expect-error A listener is required.
onGhostDiagnostic()
