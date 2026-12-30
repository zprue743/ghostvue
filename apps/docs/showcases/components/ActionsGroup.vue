<script setup lang="ts">
import CommandPaletteThemed from '../../../../examples/command-palette/themed.vue'
import ContextMenuThemed from '../../../../examples/context-menu/themed.vue'
import CopyButtonInviteLink from '../../../../examples/copy-button/invite-link.vue'
import DropdownMenuRecordActions from '../../../../examples/dropdown-menu/record-actions.vue'
import DropdownMenuThemed from '../../../../examples/dropdown-menu/themed.vue'
import FloatingActionBarFileGrid from '../../../../examples/floating-action-bar/file-grid.vue'
import KbdThemed from '../../../../examples/kbd/themed.vue'
import LinkDisabled from '../../../../examples/link/disabled.vue'
import LinkThemed from '../../../../examples/link/themed.vue'
import MenubarThemed from '../../../../examples/menubar/themed.vue'
import SegmentedControlSize from '../../../../examples/segmented-control/size.vue'
import SegmentedControlThemed from '../../../../examples/segmented-control/themed.vue'
import ToggleGroupSize from '../../../../examples/toggle-group/size.vue'
import ToggleGroupThemed from '../../../../examples/toggle-group/themed.vue'
import ToolbarDeploymentActions from '../../../../examples/toolbar/deployment-actions.vue'

import GallerySpecimen from './GallerySpecimen.vue'
import ButtonStates from './states/ButtonStates.vue'
</script>

<template>
  <GallerySpecimen title="Button">
    <ButtonStates />
  </GallerySpecimen>
  <GallerySpecimen title="Copy button">
    <CopyButtonInviteLink />
  </GallerySpecimen>
  <GallerySpecimen title="Link">
    <LinkThemed />
    <LinkDisabled />
  </GallerySpecimen>
  <GallerySpecimen title="Toggle group">
    <ToggleGroupThemed />
    <ToggleGroupSize />
  </GallerySpecimen>
  <GallerySpecimen title="Segmented control">
    <SegmentedControlThemed />
    <SegmentedControlSize />
  </GallerySpecimen>
  <GallerySpecimen title="Toolbar">
    <ToolbarDeploymentActions />
  </GallerySpecimen>
  <GallerySpecimen title="Dropdown menu">
    <DropdownMenuThemed />
    <DropdownMenuRecordActions />
  </GallerySpecimen>
  <GallerySpecimen title="Context menu">
    <ContextMenuThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Menubar">
    <MenubarThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Command palette">
    <CommandPaletteThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Keyboard key">
    <KbdThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Floating action bar">
    <FloatingActionBarFileGrid />
  </GallerySpecimen>
</template>
