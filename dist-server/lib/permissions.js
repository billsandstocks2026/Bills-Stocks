const ALL_TRUE = {
    view: true,
    create: true,
    edit: true,
    delete: true,
    export: true,
};
const VIEW_ONLY = {
    view: true,
    create: false,
    edit: false,
    delete: false,
    export: false,
};
const NONE = {
    view: false,
    create: false,
    edit: false,
    delete: false,
    export: false,
};
export const ALL_MODULES = [
    'dashboard',
    'billing',
    'bills',
    'quotations',
    'sale_orders',
    'purchase_orders',
    'dispatch',
    'transport',
    'invoices',
    'stock',
    'products',
    'brands',
    'clients',
    'reports',
    'users',
    'companies',
    'logs',
    'settings',
    'billing_plan',
];
export function buildDefaultPermissions(role) {
    const normalized = role.toUpperCase();
    const matrix = {};
    for (const mod of ALL_MODULES) {
        if (normalized === 'OWNER' || normalized === 'ADMIN' || normalized === 'SUPER_ADMIN') {
            matrix[mod] = { ...ALL_TRUE };
            continue;
        }
        if (normalized === 'MANAGER') {
            matrix[mod] =
                mod === 'users' || mod === 'billing_plan'
                    ? { ...VIEW_ONLY }
                    : { ...ALL_TRUE };
            continue;
        }
        if (normalized === 'CASHIER' || normalized === 'STAFF') {
            if (['billing', 'bills', 'clients'].includes(mod)) {
                matrix[mod] = { view: true, create: true, edit: true, delete: false, export: false };
            }
            else if (['products', 'brands', 'stock', 'quotations', 'invoices'].includes(mod)) {
                matrix[mod] = { ...VIEW_ONLY };
            }
            else {
                matrix[mod] = { ...NONE };
            }
            continue;
        }
        if (normalized === 'STOCK_KEEPER' || normalized === 'DISPATCHER') {
            if (['products', 'brands', 'stock', 'purchase_orders', 'dispatch', 'transport'].includes(mod)) {
                matrix[mod] = { view: true, create: true, edit: true, delete: false, export: true };
            }
            else {
                matrix[mod] = { ...NONE };
            }
            continue;
        }
        if (normalized === 'ACCOUNTANT') {
            if (['dashboard', 'bills', 'invoices', 'quotations', 'clients', 'reports', 'logs'].includes(mod)) {
                matrix[mod] = { view: true, create: true, edit: true, delete: false, export: true };
            }
            else {
                matrix[mod] = { ...NONE };
            }
            continue;
        }
        matrix[mod] = { ...NONE };
    }
    return matrix;
}
export function hasModulePermission(matrix, role, moduleKey, action) {
    const normalized = role.toUpperCase();
    if (normalized === 'SUPER_ADMIN' || normalized === 'OWNER') {
        return true;
    }
    const effective = matrix?.[moduleKey] ?? buildDefaultPermissions(normalized)[moduleKey];
    return Boolean(effective?.[action]);
}
