// First, because it puts the cascade layers in order.
import './preview.css'
import '@ghostvue/themes/default.css'

import { createApp } from 'vue'

import { receivePreviewTheme } from '../preview-theme'
import PreviewApp from './PreviewApp.vue'

// Before the app starts, so that its first paint has the right theme.
receivePreviewTheme()

createApp(PreviewApp).mount('#app')
