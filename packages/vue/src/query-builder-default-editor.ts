import type { Component } from 'vue'

import QueryBuilderValueEditor from './QueryBuilderValueEditor.vue'

/**
 * The built-in value editor that the `value` slot receives as
 * `DefaultEditor`. It takes no props; it reads its rule through injection.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- type-aware lint cannot resolve .vue modules; vue-tsc checks this assignment.
export const queryBuilderDefaultEditor: Component = QueryBuilderValueEditor
