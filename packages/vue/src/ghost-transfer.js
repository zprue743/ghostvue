export const defaultGhostTransferMessages = {
    add: (count) => `Add ${String(count)} selected`,
    remove: (count) => `Remove ${String(count)} selected`,
    added: (count, targetLabel) => `${String(count)} added to ${targetLabel}.`,
    removed: (count, targetLabel) => `${String(count)} removed from ${targetLabel}.`,
    filterLabel: (listLabel) => `Filter ${listLabel}`,
    filterResults: (count) => (count === 1 ? '1 item' : `${String(count)} items`),
    count: (marked, total) => `${String(marked)} of ${String(total)} selected`,
    empty: 'No items',
    noMatches: 'No matches',
};
