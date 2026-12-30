import { onMounted, ref, watch } from 'vue';
import { GhostCard, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const folders = [
    { value: 'source', label: 'Source' },
    { value: 'guides', label: 'Guides' },
    { value: 'archive', label: 'Archive' },
];
/*
 * Stands in for your server. Source answers slowly, so a folder opened after it
 * can answer first, and Archive fails the first time.
 */
const server = {
    source: { files: ['index.ts', 'routes.ts', 'server.ts'], wait: 1200 },
    guides: { files: ['Install.md', 'Deploy.md'], wait: 300 },
    archive: { files: ['2024.zip', '2025.zip'], wait: 600 },
};
let archiveRequests = 0;
async function fetchFiles(folder) {
    const { files = [], wait = 0 } = server[folder] ?? {};
    await new Promise((resolve) => setTimeout(resolve, wait));
    if (folder === 'archive' && archiveRequests++ === 0) {
        throw new Error('The server did not answer');
    }
    return files.map((label) => ({ value: `${folder}/${label}`, label }));
}
const selected = ref();
// Source starts open. No `toggle` fires for it, so loading follows `expanded`.
const expanded = ref(['source']);
const files = ref({});
const loading = ref([]);
const failed = ref([]);
const status = ref('');
function loadOpenFolders() {
    // Closing a folder forgets its failure, so opening it again tries again.
    failed.value = failed.value.filter((value) => expanded.value.includes(value));
    for (const folder of folders) {
        const { value } = folder;
        if (expanded.value.includes(value) &&
            !files.value[value] &&
            !loading.value.includes(value) &&
            !failed.value.includes(value)) {
            void load(folder);
        }
    }
}
async function load({ value, label }) {
    loading.value.push(value);
    try {
        const entries = await fetchFiles(value);
        // Stored under its own folder, whatever is open or focused by now.
        files.value[value] = entries;
        status.value = `${label} loaded, ${String(entries.length)} files`;
    }
    catch {
        if (expanded.value.includes(value)) {
            failed.value.push(value);
            status.value = `${label} could not load. Close it and open it again to retry.`;
        }
    }
    finally {
        loading.value = loading.value.filter((other) => other !== value);
    }
}
onMounted(loadOpenFolders);
watch(expanded, loadOpenFolders);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(loading, {});
    __VLS_withDotValue(failed, {});
    __VLS_withDotValue(files, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['remote-files__mark']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "remote-files" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "remote-files" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['remote-files']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "remote-files__title" },
        });
        /** @type {__VLS_StyleScopedClasses['remote-files__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})), expanded: (__VLS_unwrap(expanded, {})), 'aria-label': "Remote files",
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(selected, {})),
        expanded: (__VLS_unwrap(expanded, {})),
        'aria-label': "Remote files",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(folders, {})));
    for (const [folder] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            key: (folder.value), value: (folder.value), 'aria-busy': (loading.value.includes(folder.value) ? 'true' : undefined),
        }));
        const __VLS_16 = __VLS_15({
            key: (folder.value),
            value: (folder.value),
            'aria-busy': (loading.value.includes(folder.value) ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        {
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            const [{ expanded: isOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_19));
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            }));
            const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "remote-files__mark" },
                'aria-hidden': "true",
                'data-open': (isOpen),
            });
            /** @type {__VLS_StyleScopedClasses['remote-files__mark']} */ ;
            (folder.label);
            if (loading.value.includes(folder.value)) {
            }
            else if (failed.value.includes(folder.value)) {
            }
            // @ts-ignore
            [selected, expanded, folders, loading, loading, failed,];
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            }));
            const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            const __VLS_32 = __VLS_tryAsConstant((files.value[folder.value]));
            for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                let __VLS_33;
                /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                GhostTreeItem;
                // @ts-ignore
                const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                    // @ts-ignore
                    key: (file.value), value: (file.value),
                }));
                const __VLS_35 = __VLS_34({
                    key: (file.value),
                    value: (file.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_34));
                var __VLS_36;
                const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                let __VLS_39;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                // @ts-ignore
                }));
                const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
                var __VLS_42;
                const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "remote-files__mark" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['remote-files__mark']} */ ;
                (file.label);
                // @ts-ignore
                [files,];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_45 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "remote-files__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['remote-files__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
