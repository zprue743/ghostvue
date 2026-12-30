<script setup lang="ts">
import EditablePageTitle from '../../../../examples/editable/page-title.vue'
import FieldThemed from '../../../../examples/field/themed.vue'
import FieldsetStates from '../../../../examples/fieldset/states.vue'
import FileUploadThemed from '../../../../examples/file-upload/themed.vue'
import FormErrorSummaryProfile from '../../../../examples/form-error-summary/profile.vue'
import InputGroupStates from '../../../../examples/input-group/states.vue'
import InputStates from '../../../../examples/input/states.vue'
import MentionCommentBox from '../../../../examples/mention/comment-box.vue'
import NumberInputThemed from '../../../../examples/number-input/themed.vue'
import PasswordInputStates from '../../../../examples/password-input/states.vue'
import PinInputStates from '../../../../examples/pin-input/states.vue'
import TagsInputProjectLabels from '../../../../examples/tags-input/project-labels.vue'
import TagsInputReadOnly from '../../../../examples/tags-input/read-only.vue'
import TextareaStates from '../../../../examples/textarea/states.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Field">
    <FieldThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Input">
    <InputStates />
  </GallerySpecimen>
  <GallerySpecimen title="Textarea">
    <TextareaStates />
  </GallerySpecimen>
  <GallerySpecimen title="Input group">
    <InputGroupStates />
  </GallerySpecimen>
  <GallerySpecimen title="Password input">
    <PasswordInputStates />
  </GallerySpecimen>
  <GallerySpecimen title="PIN input">
    <PinInputStates />
  </GallerySpecimen>
  <GallerySpecimen title="Number input">
    <NumberInputThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Tags input">
    <TagsInputProjectLabels />
    <TagsInputReadOnly />
  </GallerySpecimen>
  <GallerySpecimen title="Mention">
    <MentionCommentBox />
  </GallerySpecimen>
  <GallerySpecimen title="Editable">
    <EditablePageTitle />
  </GallerySpecimen>
  <GallerySpecimen title="Fieldset">
    <FieldsetStates />
  </GallerySpecimen>
  <GallerySpecimen title="Form error summary">
    <FormErrorSummaryProfile />
  </GallerySpecimen>
  <GallerySpecimen title="File upload">
    <FileUploadThemed />
  </GallerySpecimen>
</template>
