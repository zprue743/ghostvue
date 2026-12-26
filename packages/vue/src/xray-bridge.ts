import { getCurrentInstance, type ComponentInternalInstance } from 'vue'

import type { GhostDiagnostic } from './ghost-diagnostic'

/*
 * What the library tells Ghost X-Ray (docs/plans/x-ray.md). `xray.ts` is a
 * bundle of its own and cannot read the module variables of the library, so
 * both sides meet in one record on `globalThis`.
 *
 * The library may write only in branches that a production build drops.
 */

/** Warnings that are kept, for a page that logs them without end. */
export const XRAY_DIAGNOSTIC_LIMIT = 100

export interface XrayDiagnosticEntry {
  readonly diagnostic: GhostDiagnostic
  /** The component that raised it; weak, so the list keeps none alive. */
  readonly instance: WeakRef<ComponentInternalInstance> | undefined
}

type XrayFocusTraps = readonly { readonly element: HTMLElement }[]

export interface XrayBridge {
  /** Oldest first. */
  readonly diagnostics: XrayDiagnosticEntry[]
  /** The live stack of each loaded copy of the library, active trap last. */
  readonly focusTraps: Set<XrayFocusTraps>
  /** Called after each new diagnostic. */
  readonly listeners: Set<() => void>
}

/** `undefined` on a server, where a list would mix the pages of all users. */
export function xrayBridge(): XrayBridge | undefined {
  if (typeof document === 'undefined') return undefined
  const key = Symbol.for('ghostvue.xray')
  const host = globalThis as Record<symbol, XrayBridge | undefined>
  return (host[key] ??= {
    diagnostics: [],
    focusTraps: new Set(),
    listeners: new Set(),
  })
}

/** Development only. */
export function recordXrayDiagnostic(diagnostic: GhostDiagnostic): void {
  const bridge = xrayBridge()
  if (!bridge) return
  const instance = getCurrentInstance()
  bridge.diagnostics.push({
    diagnostic,
    instance: instance ? new WeakRef(instance) : undefined,
  })
  if (bridge.diagnostics.length > XRAY_DIAGNOSTIC_LIMIT) {
    bridge.diagnostics.shift()
  }
  for (const listener of bridge.listeners) listener()
}

/** Development only. `stack` stays shared, so one call per stack is enough. */
export function shareXrayFocusTraps(stack: XrayFocusTraps): void {
  xrayBridge()?.focusTraps.add(stack)
}
