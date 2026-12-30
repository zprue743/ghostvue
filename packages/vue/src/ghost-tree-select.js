export const defaultGhostTreeSelectMessages = {
    search: 'Search',
    tree: 'Options',
    loading: 'Loading',
    empty: 'No options',
    noMatches: 'No matches',
    matches: (count) => (count === 1 ? '1 match' : `${String(count)} matches`),
    required: 'Select a value.',
};
export const ghostTreeSelectContextKey = Symbol('ghost-tree-select');
