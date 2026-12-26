import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

/** The parts of one menu family, for the fixture in MenuMarks.vue. */
function menuMarksKind(kind: string | null, parts: typeof themed) {
  if (kind === 'context') {
    return {
      bar: 'div',
      root: parts.GhostContextMenu,
      trigger: parts.GhostContextMenuTrigger,
      content: parts.GhostContextMenuContent,
      item: parts.GhostContextMenuItem,
      checkboxItem: parts.GhostContextMenuCheckboxItem,
      radioGroup: parts.GhostContextMenuRadioGroup,
      radioItem: parts.GhostContextMenuRadioItem,
    }
  }
  if (kind === 'menubar') {
    return {
      bar: parts.GhostMenubar,
      root: parts.GhostMenubarMenu,
      trigger: parts.GhostMenubarTrigger,
      content: parts.GhostMenubarContent,
      item: parts.GhostMenubarItem,
      checkboxItem: parts.GhostMenubarCheckboxItem,
      radioGroup: parts.GhostMenubarRadioGroup,
      radioItem: parts.GhostMenubarRadioItem,
    }
  }
  return {
    bar: 'div',
    root: parts.GhostDropdownMenu,
    trigger: parts.GhostDropdownMenuTrigger,
    content: parts.GhostDropdownMenuContent,
    item: parts.GhostDropdownMenuItem,
    checkboxItem: parts.GhostDropdownMenuCheckboxItem,
    radioGroup: parts.GhostDropdownMenuRadioGroup,
    radioItem: parts.GhostDropdownMenuRadioItem,
  }
}

export type MenuMarksKind = ReturnType<typeof menuMarksKind>

/** Both packages have the same parts; only the themed items know `tone`. */
export function menuMarksParts(kind: string | null, isHeadless: boolean) {
  const parts = (isHeadless ? headless : themed) as typeof themed
  return {
    kind: menuMarksKind(kind, parts),
    submenuTrigger: parts.GhostSubmenuTrigger,
    submenuContent: parts.GhostSubmenuContent,
  }
}
