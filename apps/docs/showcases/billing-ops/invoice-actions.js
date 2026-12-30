import { toValue } from 'vue';
export const invoiceActions = {
    remind: {
        label: 'Send reminder',
        permission: 'manage',
        targets: 'many',
        appliesTo: (invoice) => invoice.status === 'Past due',
    },
    markPaid: {
        label: 'Mark paid',
        permission: 'manage',
        targets: 'many',
        appliesTo: (invoice) => invoice.status === 'Draft' || invoice.status === 'Past due',
    },
    download: {
        label: 'Download PDF',
        permission: 'view',
        targets: 'many',
        appliesTo: () => true,
    },
    // The ellipsis says a confirmation follows.
    refund: {
        label: 'Refund…',
        permission: 'manage',
        targets: 'one',
        appliesTo: (invoice) => invoice.status === 'Paid',
    },
};
/** Menu and palette order. */
export const invoiceActionIds = [
    'remind',
    'markPaid',
    'download',
    'refund',
];
export function useInvoiceActions(options) {
    function resolve(id, invoiceIds) {
        const action = invoiceActions[id];
        const wanted = new Set(invoiceIds);
        const invoices = action.targets === 'one' && wanted.size !== 1
            ? []
            : toValue(options.invoices).filter((invoice) => wanted.has(invoice.id) && action.appliesTo(invoice));
        const permitted = action.permission === 'view' || toValue(options.role) === 'manager';
        return { invoices, permitted };
    }
    function state(id, invoiceIds) {
        const { invoices, permitted } = resolve(id, invoiceIds);
        const visible = invoices.length > 0;
        return {
            id,
            label: invoiceActions[id].label,
            visible,
            enabled: visible && permitted,
        };
    }
    /*
     * Reads the role and the records again instead of trusting what a surface
     * rendered. A menu or palette can stay open while either one changes, and a
     * press can land before Vue has updated the item to disabled.
     */
    function perform(id, invoiceIds, effect) {
        const { invoices, permitted } = resolve(id, invoiceIds);
        if (!permitted || !invoices.length) {
            options.onRefused?.(permitted ? 'status' : 'permission', id);
            return false;
        }
        effect(invoices);
        return true;
    }
    return {
        state,
        run: (id, invoiceIds) => perform(id, invoiceIds, options.handlers[id]),
        perform,
    };
}
