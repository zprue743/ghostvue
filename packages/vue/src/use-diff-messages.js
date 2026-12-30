import { computed } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
const defaultMessages = {
    label: (title) => (title ? `Changes in ${title}` : 'Changes'),
    summary: (added, removed) => `${String(added)} added, ${String(removed)} removed`,
    noChanges: 'No changed lines',
    skipped: (count) => count === 1 ? '1 unchanged line' : `${String(count)} unchanged lines`,
    lineEndings: (count) => count === 1
        ? '1 line differs only in its line ending.'
        : `${String(count)} lines differ only in their line ending.`,
    added: 'Added',
    removed: 'Removed',
    beforeLineHeader: 'Old line',
    afterLineHeader: 'New line',
    changeHeader: 'Change',
    contentHeader: 'Text',
};
export function useDiffMessages(own, sides) {
    const configMessages = useConfigMessages('diff', own);
    return computed(() => ({
        ...defaultMessages,
        ...sides,
        ...configMessages.value,
    }));
}
