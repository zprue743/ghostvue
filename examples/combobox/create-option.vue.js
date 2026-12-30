import { computed, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCombobox, GhostComboboxContent, GhostComboboxInput, GhostComboboxOption, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, } from '@ghostvue/themes';
/** Marks the option that creates a project. No project id starts with it. */
const CREATE = 'create:';
const projects = ref([
    { id: 'prj-1', name: 'checkout-api' },
    { id: 'prj-2', name: 'edge-gateway' },
    { id: 'prj-3', name: 'billing-worker' },
    { id: 'prj-4', name: 'search-indexer' },
]);
const byId = computed(() => new Map(projects.value.map((project) => [project.id, project])));
const projectId = ref();
const text = ref('');
const status = ref('');
const input = useTemplateRef('input');
const project = computed(() => projectId.value === undefined ? undefined : byId.value.get(projectId.value));
/*
 * After a choice the input shows the project's name. That text is not a
 * search, so every project is listed when the list opens again.
 */
const query = computed(() => text.value === project.value?.name ? '' : text.value.trim());
const matches = computed(() => projects.value.filter(({ name }) => name.toLowerCase().includes(query.value.toLowerCase())));
const canCreate = computed(() => query.value !== '' &&
    !projects.value.some(({ name }) => name.toLowerCase() === query.value.toLowerCase()));
function choose(value) {
    if (!value?.startsWith(CREATE)) {
        projectId.value = value;
        return;
    }
    // The name comes from the value: the text changes once an option is chosen.
    const name = value.slice(CREATE.length);
    const id = `prj-${String(projects.value.length + 1)}`;
    projects.value.push({ id, name });
    projectId.value = id;
    status.value = `Created ${name}.`;
}
function clear() {
    projectId.value = undefined;
    text.value = '';
    // This button is about to go away, so focus moves to the input.
    input.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(project, {});
    __VLS_withDotValue(canCreate, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "project-field" },
    });
    /** @type {__VLS_StyleScopedClasses['project-field']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
        GhostCombobox;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, search: (__VLS_unwrap(text, {})), modelValue: (__VLS_unwrap(projectId, {})),
        }));
        const __VLS_26 = __VLS_25({
            ...{ 'onUpdate:modelValue': {} },
            search: (__VLS_unwrap(text, {})),
            modelValue: (__VLS_unwrap(projectId, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        let __VLS_29;
        const __VLS_30 = {
            /** @type {typeof __VLS_29.'update:modelValue'} */
            'onUpdate:modelValue': (choose),
        };
        void __VLS_30;
        var __VLS_27;
        var __VLS_28;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "project-field__row" },
        });
        /** @type {__VLS_StyleScopedClasses['project-field__row']} */ ;
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...(field), ref: "input", placeholder: "Search projects", spellcheck: "false",
        }));
        const __VLS_34 = __VLS_33({
            ...(field),
            ref: "input",
            placeholder: "Search projects",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        if (project.value) {
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "outline", tone: "neutral", 'aria-label': "Clear project",
            }));
            const __VLS_39 = __VLS_38({
                ...{ 'onClick': {} },
                variant: "outline",
                tone: "neutral",
                'aria-label': "Clear project",
            }, ...__VLS_functionalComponentArgsRest(__VLS_38));
            let __VLS_42;
            const __VLS_43 = {
                /** @type {typeof __VLS_42.click} */
                onClick: (clear),
            };
            void __VLS_43;
            var __VLS_40;
            var __VLS_41;
            const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
            // @ts-ignore
            [text, projectId, project,];
        }
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_47 = __VLS_46({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        const __VLS_51 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [match] of __VLS_vFor(__VLS_nonNull(__VLS_51))) {
            let __VLS_52;
            /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
            GhostComboboxOption;
            // @ts-ignore
            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                // @ts-ignore
                key: (match.id), value: (match.id), textValue: (match.name),
            }));
            const __VLS_54 = __VLS_53({
                key: (match.id),
                value: (match.id),
                textValue: (match.name),
            }, ...__VLS_functionalComponentArgsRest(__VLS_53));
            var __VLS_55;
            const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
            (match.name);
            // @ts-ignore
            [matches,];
            // @ts-ignore
            [];
        }
        if (canCreate.value) {
            let __VLS_58;
            /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
            GhostComboboxOption;
            // @ts-ignore
            const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                // @ts-ignore
                value: (`${__VLS_unwrap(CREATE, {})}${__VLS_unwrap(query, {})}`), textValue: (__VLS_unwrap(query, {})),
            }));
            const __VLS_60 = __VLS_59({
                value: (`${__VLS_unwrap(CREATE, {})}${__VLS_unwrap(query, {})}`),
                textValue: (__VLS_unwrap(query, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_59));
            var __VLS_61;
            const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
            (__VLS_unwrap(query, {}));
            // @ts-ignore
            [canCreate, CREATE, query, query, query,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "project-field__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['project-field__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
