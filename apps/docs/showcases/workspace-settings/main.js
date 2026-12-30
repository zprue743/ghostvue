// npm install @ghostvue/vue @ghostvue/themes
import '@ghostvue/themes/default.css';
import { createApp } from 'vue';
import SettingsApp from './SettingsApp.vue';
// On <html>, so that dialogs, menus and toasts, which open in <body>, get it too.
document.documentElement.classList.add('ghost-theme');
document.documentElement.setAttribute('data-ghost-theme', 'default');
createApp(SettingsApp).mount('#app');
