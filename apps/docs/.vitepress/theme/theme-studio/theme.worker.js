/*
 * Generates themes away from the page. One takes tens of milliseconds, more on
 * a phone, and would hold up the slider that is being dragged.
 */
import { defineTheme } from '@ghostvue/themes/define/browser';
import { generateTheme } from './generate-theme';
self.addEventListener('message', ({ data }) => {
    self.postMessage(generateTheme(defineTheme, data));
});
