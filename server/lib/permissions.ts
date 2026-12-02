export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'export';

export type ModuleKey =
  | 'dashboard'
  | 'billing'
  | 'bills'
  | 'quotations'
  | 'sale_orders'
  | 'purchase_orders'
  | 'dispatch'
  | 'transport'
  | 'invoices'
  | 'stock'
  | 'products'
  | 'brands'
  | 'clients'
  | 'reports'
  | 'users'
  | 'companies'
  | 'logs'
  | 'settings'
  | 'billing_plan';

export type PermissionMatrix = Record<ModuleKey, Record<PermissionAction, boolean>>;

const ALL_TRUE: Record<PermissionAction, boolean> = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  export: true,
};

const VIEW_ONLY: Record<PermissionAction, boolean> = {
  view: true,
  create: false,
  edit: false,
  delete: false,
  export: false,
};

const NONE: Record<PermissionAction, boolean> = {
  view: false,
  create: false,
  edit: false,
  delete: false,
  export: false,
};

export const ALL_MODULES: ModuleKey[] = [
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

export function buildDefaultPermissions(role: string): PermissionMatrix {
  const normalized = role.toUpperCase();
  const matrix = {} as PermissionMatrix;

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
      } else if (['products', 'brands', 'stock', 'quotations', 'invoices'].includes(mod)) {
        matrix[mod] = { ...VIEW_ONLY };
      } else {
        matrix[mod] = { ...NONE };
      }
      continue;
    }

    if (normalized === 'STOCK_KEEPER' || normalized === 'DISPATCHER') {
      if (['products', 'brands', 'stock', 'purchase_orders', 'dispatch', 'transport'].includes(mod)) {
        matrix[mod] = { view: true, create: true, edit: true, delete: false, export: true };
      } else {
        matrix[mod] = { ...NONE };
      }
      continue;
    }

    if (normalized === 'ACCOUNTANT') {
      if (['dashboard', 'bills', 'invoices', 'quotations', 'clients', 'reports', 'logs'].includes(mod)) {
        matrix[mod] = { view: true, create: true, edit: true, delete: false, export: true };
      } else {
        matrix[mod] = { ...NONE };
      }
      continue;
    }

    matrix[mod] = { ...NONE };
  }

  return matrix;
}

export function hasModulePermission(
  matrix: Partial<PermissionMatrix> | null | undefined,
  role: string,
  moduleKey: ModuleKey,
  action: PermissionAction
): boolean {
  const normalized = role.toUpperCase();
  if (normalized === 'SUPER_ADMIN' || normalized === 'OWNER') {
    return true;
  }
  const effective = matrix?.[moduleKey] ?? buildDefaultPermissions(normalized)[moduleKey];
  return Boolean(effective?.[action]);
}
