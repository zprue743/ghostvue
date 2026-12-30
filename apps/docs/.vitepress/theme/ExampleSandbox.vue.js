import { computed, useId } from 'vue';
import { exampleSandbox, sandboxExamplePath, } from '../../../../examples/sandbox';
const { defineProps, } = {};
const props = defineProps();
const hintId = `ghost-example-sandbox-${useId()}`;
const action = computed(() => `https://stackblitz.com/run?file=${encodeURIComponent(sandboxExamplePath(props.id))}`);
/** Fills the form while the browser collects it, so the page holds no copy. */
function addProject(event) {
    const files = exampleSandbox({
        id: props.id,
        layer: props.layer,
        title: props.title,
        source: props.readSource(),
        settings: props.settings,
    });
    const data = event.formData;
    data.set('project[title]', `GhostVue: ${props.title}`);
    data.set('project[description]', `${props.id} from the GhostVue docs`);
    data.set('project[template]', 'node');
    for (const [path, content] of Object.entries(files)) {
        data.set(`project[files][${path}]`, content);
    }
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onFormdata: (addProject) },
        ...{ class: "ghost-example__sandbox" },
        'data-testid': "ghost-example-sandbox",
        method: "post",
        target: "_blank",
        rel: "noopener",
        action: (__VLS_unwrap(action, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__sandbox']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ class: "ghost-example__sandbox-open" },
        type: "submit",
        'aria-label': (`Open in StackBlitz: ${__VLS_ctx.title}`),
        'aria-describedby': (__VLS_unwrap(hintId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__sandbox-open']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(hintId, {})),
    });
    // @ts-ignore
    [action, title, hintId, hintId,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
