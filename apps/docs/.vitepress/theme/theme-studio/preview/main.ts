// First, because it puts the cascade layers in order.
import './preview.css'
import '@ghostvue/themes/default.css'

import { createApp } from 'vue'

import { reloadOnStaleChunk } from '../../reload-on-stale-chunk'
import { receivePreviewPart } from '../preview-part'
import { receivePreviewTheme } from '../preview-theme'
import PreviewApp from './PreviewApp.vue'

reloadOnStaleChunk()

// Before the theme, which tells the page around the app that it listens.
receivePreviewPart()
// The page is hidden until then, so that the default theme never flashes.
receivePreviewTheme(() => {
  document.body.hidden = false
  createApp(PreviewApp).mount('#app')
})
