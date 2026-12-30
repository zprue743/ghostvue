<script setup lang="ts">
import ChatMessageSides from '../../../../examples/chat-message/sides.vue'
import ChatMessageTyping from '../../../../examples/chat-message/typing.vue'
import CitationSourceList from '../../../../examples/citation/source-list.vue'
import CodeBlockLineNumbers from '../../../../examples/code-block/line-numbers.vue'
import DiffFileChange from '../../../../examples/diff/file-change.vue'
import DiffSideBySide from '../../../../examples/diff/side-by-side.vue'
import PromptComposerModelPicker from '../../../../examples/prompt-composer/model-picker.vue'
import ReasoningExpandAll from '../../../../examples/reasoning/expand-all.vue'
import ToolCallStatuses from '../../../../examples/tool-call/statuses.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Chat message">
    <ChatMessageSides />
    <ChatMessageTyping />
  </GallerySpecimen>
  <GallerySpecimen title="Prompt composer">
    <PromptComposerModelPicker />
  </GallerySpecimen>
  <GallerySpecimen title="Reasoning">
    <ReasoningExpandAll />
  </GallerySpecimen>
  <GallerySpecimen title="Tool call">
    <ToolCallStatuses />
  </GallerySpecimen>
  <GallerySpecimen title="Citation">
    <CitationSourceList />
  </GallerySpecimen>
  <GallerySpecimen title="Code block">
    <CodeBlockLineNumbers />
  </GallerySpecimen>
  <GallerySpecimen title="Diff" wide>
    <DiffFileChange />
    <DiffSideBySide />
  </GallerySpecimen>
</template>
