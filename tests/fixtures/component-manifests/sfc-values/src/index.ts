import type { DefineComponent } from 'vue'

import type { GhostPanelLength, GhostPanelSide } from './ghost-panel'

type Tag = 'a' | { setup: () => void }

/** Like a themed wrapper that keeps the target type of its component. */
export declare const GhostPanelLink: new <Target extends Tag>() => {
  $props: { as?: (Target & Tag) | undefined; width?: GhostPanelLength }
}

export declare const GhostPanelBar: DefineComponent<{ side: GhostPanelSide }>

export declare function useGhostPanel(): void
