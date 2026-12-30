<script setup lang="ts">
import CheckboxGroupBasic from '../../../../examples/checkbox-group/basic.vue'
import CheckboxThemed from '../../../../examples/checkbox/themed.vue'
import ColorPickerInline from '../../../../examples/color-picker/inline.vue'
import ColorSwatchStandalone from '../../../../examples/color-swatch/standalone.vue'
import ListboxGroups from '../../../../examples/listbox/groups.vue'
import RadioCardPlanAndAddOns from '../../../../examples/radio-card/plan-and-add-ons.vue'
import RatingClearable from '../../../../examples/rating/clearable.vue'
import SwitchStates from '../../../../examples/switch/states.vue'
import SwitchThemed from '../../../../examples/switch/themed.vue'
import TransferPermissions from '../../../../examples/transfer/permissions.vue'

import GallerySpecimen from './GallerySpecimen.vue'
import ColorPickerStates from './states/ColorPickerStates.vue'
import PickerStates from './states/PickerStates.vue'
import RadioGroupStates from './states/RadioGroupStates.vue'
import SliderStates from './states/SliderStates.vue'
</script>

<template>
  <GallerySpecimen title="Checkbox">
    <CheckboxThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Checkbox group">
    <CheckboxGroupBasic />
  </GallerySpecimen>
  <GallerySpecimen title="Radio group">
    <RadioGroupStates />
  </GallerySpecimen>
  <GallerySpecimen title="Switch">
    <SwitchThemed />
    <SwitchStates />
  </GallerySpecimen>
  <GallerySpecimen title="Radio card and checkbox card">
    <RadioCardPlanAndAddOns />
  </GallerySpecimen>
  <GallerySpecimen title="Select, combobox and tree select">
    <PickerStates />
  </GallerySpecimen>
  <GallerySpecimen title="Listbox">
    <ListboxGroups />
  </GallerySpecimen>
  <GallerySpecimen title="Slider">
    <SliderStates />
  </GallerySpecimen>
  <GallerySpecimen title="Rating">
    <RatingClearable />
  </GallerySpecimen>
  <GallerySpecimen title="Color picker">
    <ColorPickerInline />
    <ColorPickerStates />
  </GallerySpecimen>
  <GallerySpecimen title="Color swatch">
    <ColorSwatchStandalone />
  </GallerySpecimen>
  <GallerySpecimen title="Transfer" wide>
    <TransferPermissions />
  </GallerySpecimen>
</template>
