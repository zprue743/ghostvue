export const defaultGhostRatingMessages = {
    valueLabel: (value, max) => `${String(Math.round(value * 10) / 10)} out of ${String(max)}`,
    empty: 'Not rated',
};
