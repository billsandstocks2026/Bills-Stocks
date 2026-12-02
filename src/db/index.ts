import Dexie, { Table } from 'dexie';
import {
  Product,
  Brand,
  Category,
  Client,
  StockMovement,
  PurchaseOrder,
  PurchaseOrderItem,
  SaleOrder,
  SaleOrderItem,
  Invoice,
  InvoiceItem,
  Quotation,
  QuotationItem,
  TransportEntry,
  Bill,
  BillItem,
  OutboxItem,
  SyncMeta,
  ShopSettings,
  Profile,
  ActivityLog,
  DeviceSequence,
  Company,
} from '@/types';
import {
  getISTYYMMDD,
  formatBillNo,
  formatPoNo,
  formatSoNo,
  formatInvoiceNo,
  formatQuotationNo,
  consolidateBillItems,
  calculateBillTotals,
} from '@/lib/format';
import { generateUUID } from '@/lib/uuid';
import { supabase, isConfigured } from '@/lib/supabase';

export const DEFAULT_COMPANY_ID = 'c1111111-1111-1111-1111-111111110001';

export const DEFAULT_COMPANY: Company = {
  id: DEFAULT_COMPANY_ID,
  name: 'BILLS & STOCKS',
  trade_name: 'Bills & Stocks Wholesale & Retail',
  gstin: '33AABCB1234F1Z5',
  phone: '+91 98765 43210',
  email: 'contact@billsandstocks.com',
  address: '100 Commercial Boulevard',
  city: 'Bengaluru',
  state: 'Karnataka',
  state_code: '29',
  pincode: '560001',
  bank_name: 'State Bank of India',
  bank_account_no: '38421098451',
  bank_ifsc: 'SBIN0001234',
  bank_branch: 'Main Commercial Branch',
  upi_id: 'billsandstocks@sbi',
  receipt_footer: 'Thank you for choosing Bills & Stocks! Wishing you prosperous business.',
  is_default: true,
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const DEFAULT_SETTINGS: ShopSettings = {
  shop_name: 'BILLS & STOCKS',
  shop_address: '100 Commercial Boulevard, Bengaluru - 560001',
  shop_phone: '+91 98765 43210',
  gst_no: '33AABCB1234F1Z5',
  receipt_footer: 'Thank you for choosing Bills & Stocks! Wishing you prosperous business.',
  device_code: 'A',
  paper_size: '80mm',
  auto_print: true,
  print_margin_offset: 0,
};

export const DEFAULT_BRANDS: Brand[] = [
  {
    id: '11111111-2222-3333-4444-555555550001',
    name: 'Standard',
    has_discount: false,
    discount_percent: 0,
    max_discount: 0,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: '11111111-2222-3333-4444-555555550002',
    name: 'General',
    has_discount: false,
    discount_percent: 0,
    max_discount: 0,
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

export const DEFAULT_CATEGORIES: string[] = [
  'General',
  'Standard',
];

export const INITIAL_PRODUCTS: Product[] = [];

export class CrackersBillingDB extends Dexie {
  brands!: Table<Brand, string>;
  categories!: Table<Category, string>;
  products!: Table<Product, string>;
  bills!: Table<Bill, string>;
  bill_items!: Table<BillItem, string>;
  outbox!: Table<OutboxItem, string>;
  settings!: Table<{ key: string; value: any }, string>;
  sync_meta!: Table<SyncMeta, string>;
  device_sequence!: Table<DeviceSequence, string>;
  profiles!: Table<Profile, string>;
  activity_logs!: Table<ActivityLog, number>;
  clients!: Table<Client, string>;
  stock_movements!: Table<StockMovement, string>;
  purchase_orders!: Table<PurchaseOrder, string>;
  purchase_order_items!: Table<PurchaseOrderItem, string>;
  sale_orders!: Table<SaleOrder, string>;
  sale_order_items!: Table<SaleOrderItem, string>;
  invoices!: Table<Invoice, string>;
  invoice_items!: Table<InvoiceItem, string>;
  quotations!: Table<Quotation, string>;
  quotation_items!: Table<QuotationItem, string>;
  transport_entries!: Table<TransportEntry, string>;
  companies!: Table<Company, string>;

  constructor() {
    super('CrackersBillingDB');

    this.version(1).stores({
      products: 'id, code, name, category, is_active, updated_at',
      bills: 'id, bill_no, customer_name, customer_phone, created_by, created_at, updated_at, sync_status',
      bill_items: 'id, bill_id, product_id',
      outbox: 'id, entity, op, status, attempts, created_at',
      settings: 'key',
      sync_meta: 'table_name',
      device_sequence: 'date_device',
      profiles: 'id, role, is_active, email',
      activity_logs: '++id, created_at, action, entity, entity_id',
    });

    this.version(2).stores({
      profiles: 'id, role, is_active, email',
    });

    this.version(3).stores({
      brands: 'id, name, is_active, created_at',
      products: 'id, code, name, category, brand, is_active, updated_at',
    });

    this.version(4).stores({
      categories: 'id, name, is_active, created_at',
    });

    this.version(5).stores({
      clients: 'id, name, type, phone, gstin, is_active, updated_at',
      stock_movements: 'id, product_id, product_code, type, created_at',
      purchase_orders: 'id, po_no, supplier_id, status, order_date, created_at',
      purchase_order_items: 'id, po_id, product_id',
      sale_orders: 'id, so_no, client_id, status, order_date, delivery_due_date, created_at',
      sale_order_items: 'id, so_id, product_id',
      invoices: 'id, invoice_no, client_id, so_id, payment_status, invoice_date, created_at',
      invoice_items: 'id, invoice_id, product_id',
    });

    this.version(6).stores({
      quotations: 'id, quotation_no, client_id, status, quotation_date, valid_until, created_at',
      quotation_items: 'id, quotation_id, product_id',
    });

    this.version(7).stores({
      transport_entries: 'id, lr_no, transport_name, status, dispatch_date, destination, so_id, client_id, created_at',
    });

    this.version(8).stores({
      companies: 'id, name, gstin, is_default, is_active, created_at',
      products: 'id, code, name, category, brand, company_id, is_active, updated_at',
      bills: 'id, bill_no, customer_name, customer_phone, company_id, created_by, created_at, updated_at, sync_status',
      clients: 'id, name, type, phone, gstin, company_id, is_active, updated_at',
      purchase_orders: 'id, po_no, supplier_id, status, company_id, order_date, created_at',
      sale_orders: 'id, so_no, client_id, status, company_id, order_date, delivery_due_date, created_at',
      invoices: 'id, invoice_no, client_id, so_id, company_id, payment_status, invoice_date, created_at',
      quotations: 'id, quotation_no, client_id, status, company_id, quotation_date, valid_until, created_at',
      transport_entries: 'id, lr_no, transport_name, status, company_id, dispatch_date, destination, so_id, client_id, created_at',
      stock_movements: 'id, product_id, product_code, company_id, type, created_at',
    });
  }
}

export const db = new CrackersBillingDB();

/**
 * Initializes local database with default settings and default brands
 */
export async function initLocalDatabase(): Promise<void> {
  // Check settings
  const currentSettings = await db.settings.get('shop_settings');
  if (
    !currentSettings ||
    currentSettings.value?.shop_name === 'Sri Murugan Crackers' ||
    currentSettings.value?.shop_name === 'VNA Crackers' ||
    currentSettings.value?.shop_name === 'VNA CRACKERS' ||
    currentSettings.value?.shop_address?.includes('Sivakasi') ||
    currentSettings.value?.gst_no === '33VNACK0000A1Z5'
  ) {
    await db.settings.put({ key: 'shop_settings', value: DEFAULT_SETTINGS });
  }

  // Ensure default company exists
  try {
    const compCount = await db.companies.count();
    if (compCount === 0) {
      await db.companies.put(DEFAULT_COMPANY);
    }
  } catch (compErr) {
    console.warn('Companies initialization notice:', compErr);
  }

  // Ensure default brands exist
  const existingBrands = await db.brands.toArray();
  if (existingBrands.length === 0) {
    await db.brands.bulkPut(DEFAULT_BRANDS);
  }

  // Remove any legacy hardcoded demo profiles from local Dexie
  try {
    await db.profiles.bulkDelete([
      '00000000-0000-0000-0000-000000000001',
      '00000000-0000-0000-0000-000000000002',
      'd1111111-1111-1111-1111-111111111001',
    ]);
  } catch (profErr) {
    console.warn('Profiles cleanup notice:', profErr);
  }

  // Self-healing: ensure all existing products have a valid brand (defaulting to 'Standard')
  try {
    const allProds = await db.products.toArray();
    const prodsToFix: Product[] = [];
    const catSet = new Set(DEFAULT_CATEGORIES.map((c) => c.toLowerCase()));

    for (const p of allProds) {
      const b = (p.brand || '').trim();
      // If brand is empty or erroneously set to a category name, default to Standard
      if (!b || catSet.has(b.toLowerCase())) {
        prodsToFix.push({
          ...p,
          brand: 'Standard',
          updated_at: new Date().toISOString(),
        });
      }
    }

    if (prodsToFix.length > 0) {
      await db.products.bulkPut(prodsToFix);
    }
  } catch (err) {
    console.warn('Product brand migration notice:', err);
  }

  // PURGE ALL DUMMY / DEMO / CRACKER DATA FROM PREVIOUS SESSIONS
  try {
    // 1. Delete dummy cracker products
    const dummyProds = await db.products
      .filter(
        (p) =>
          p.id.startsWith('b1111111-') ||
          p.id.startsWith('11111111-') ||
          p.id.startsWith('demo-') ||
          ['SPK-10', 'CHK-28', 'FP-SPL', '1000-W', '50-SHT', 'BS-1001', 'BS-1002', 'BS-1003', 'BS-1004', 'BS-1005', 'BS-1006'].includes(p.code)
      )
      .toArray();
    if (dummyProds.length > 0) {
      await db.products.bulkDelete(dummyProds.map((p) => p.id));
    }

    // 2. Delete dummy cracker clients
    await db.clients.bulkDelete([
      'a1111111-1111-1111-1111-111111111001',
      'a1111111-1111-1111-1111-111111111002',
      'a1111111-1111-1111-1111-111111111003',
    ]);

    // 3. Delete dummy cracker sale orders & items
    const dummySoIds = [
      'f1111111-1111-1111-1111-111111111001',
      'f1111111-1111-1111-1111-111111111002',
    ];
    await db.sale_orders.bulkDelete(dummySoIds);
    await db.sale_order_items.where('so_id').anyOf(dummySoIds).delete();

    // 4. Delete dummy cracker transport entries
    const dummyTransports = await db.transport_entries
      .filter((t) => ['VRL-89421', 'ARC-49210', 'SRS-33912', 'ABT-77142'].includes(t.lr_no))
      .toArray();
    if (dummyTransports.length > 0) {
      await db.transport_entries.bulkDelete(dummyTransports.map((t) => t.id));
    }

    // 5. Delete dummy secondary company
    await db.companies.delete('c2222222-2222-2222-2222-222222220002');

    // 6. Delete queued outbox items for dummy records so they NEVER push to cloud
    await db.outbox
      .filter((item) => {
        const id = item.payload?.id || '';
        return (
          id.startsWith('b1111111-') ||
          id.startsWith('a1111111-') ||
          id.startsWith('f1111111-') ||
          id.startsWith('11111111-') ||
          id === 'c2222222-2222-2222-2222-222222220002'
        );
      })
      .delete();
  } catch (cleanErr) {
    console.warn('Dummy cleanup notice:', cleanErr);
  }

  // Self-healing: consolidate any duplicated bill items in Dexie
  await cleanupDuplicateBillItemsInDb();
}

/**
 * Self-healing routine: detects and fixes any existing bills in Dexie that accumulated duplicate items
 * from previous edits or sync anomalies.
 */
export async function cleanupDuplicateBillItemsInDb(): Promise<void> {
  try {
    const allBillItems = await db.bill_items.toArray();
    if (!allBillItems || allBillItems.length === 0) return;

    // Group items by bill_id
    const billMap = new Map<string, BillItem[]>();
    for (const item of allBillItems) {
      if (!item.bill_id) continue;
      const list = billMap.get(item.bill_id) || [];
      list.push(item);
      billMap.set(item.bill_id, list);
    }

    for (const [billId, rawItems] of billMap.entries()) {
      const consolidated = consolidateBillItems(rawItems);
      if (consolidated.length < rawItems.length) {
        await db.transaction('rw', [db.bill_items, db.bills], async () => {
          await db.bill_items.where('bill_id').equals(billId).delete();
          await db.bill_items.bulkPut(consolidated);

          const bill = await db.bills.get(billId);
          if (bill) {
            const calculatedTotals = calculateBillTotals(consolidated, 0, bill.brand_discounts);
            if (bill.subtotal > calculatedTotals.subtotal) {
              const discount = bill.discount > 0
                ? Math.min(bill.discount, calculatedTotals.subtotal)
                : Math.max(0, calculatedTotals.subtotal - calculatedTotals.total);
              await db.bills.update(billId, {
                subtotal: calculatedTotals.subtotal,
                discount: Math.round(discount * 100) / 100,
                total: Math.max(0, Math.round((calculatedTotals.subtotal - discount) * 100) / 100),
              });
            }
          }
        });
      }
    }
  } catch (err) {
    console.warn('Notice in cleanupDuplicateBillItemsInDb:', err);
  }
}

/**
 * Add a new cracker category locally and queue for cloud sync
 */
export async function addCategory(name: string): Promise<Category> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Category name cannot be empty');

  const existing = await db.categories.where('name').equalsIgnoreCase(trimmed).first();
  if (existing) {
    if (!existing.is_active) {
      await db.categories.update(existing.id, { is_active: true });
      existing.is_active = true;
    }
    return existing;
  }

  const newCat: Category = {
    id: `cat-${Date.now()}-${generateUUID().slice(0, 8)}`,
    name: trimmed,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  const outboxItem: OutboxItem = {
    id: generateUUID(),
    entity: 'categories',
    op: 'insert',
    payload: newCat,
    status: 'pending',
    attempts: 0,
    created_at: newCat.created_at!,
  };

  await db.transaction('rw', [db.categories, db.outbox], async () => {
    await db.categories.put(newCat);
    await db.outbox.put(outboxItem);
  });

  return newCat;
}

/**
 * Delete a category locally and queue outbox for cloud sync.
 * Optionally reassign affected products to another category.
 */
export async function deleteCategory(
  categoryId: string,
  categoryName: string,
  reassignToCategory?: string
): Promise<void> {
  const now = new Date().toISOString();

  await db.transaction('rw', [db.categories, db.products, db.outbox], async () => {
    // 1. If reassignToCategory is provided, update affected products
    if (reassignToCategory && reassignToCategory.trim()) {
      const targetCat = reassignToCategory.trim();
      const affectedProducts = await db.products
        .filter((p) => (p.category || '').toLowerCase() === categoryName.toLowerCase())
        .toArray();

      for (const prod of affectedProducts) {
        const updatedProd: Product = {
          ...prod,
          category: targetCat,
          updated_at: now,
        };
        await db.products.put(updatedProd);
        await db.outbox.put({
          id: generateUUID(),
          entity: 'products',
          op: 'update',
          payload: updatedProd,
          status: 'pending',
          attempts: 0,
          created_at: now,
        });
      }
    }

    // 2. Delete the category from Dexie
    await db.categories.delete(categoryId);

    // 3. Queue outbox item for Supabase cloud sync
    const outboxItem: OutboxItem = {
      id: generateUUID(),
      entity: 'categories',
      op: 'delete',
      payload: { id: categoryId, name: categoryName, is_active: false },
      status: 'pending',
      attempts: 0,
      created_at: now,
    };
    await db.outbox.put(outboxItem);
  });
}

/**
 * Get shop settings from Dexie
 */
export async function getShopSettings(): Promise<ShopSettings> {
  const item = await db.settings.get('shop_settings');
  return item ? { ...DEFAULT_SETTINGS, ...item.value } : DEFAULT_SETTINGS;
}

/**
 * Save shop settings to Dexie
 */
export async function saveShopSettings(settings: Partial<ShopSettings>): Promise<ShopSettings> {
  const current = await getShopSettings();
  const updated = { ...current, ...settings };
  await db.settings.put({ key: 'shop_settings', value: updated });

  if (isConfigured && navigator.onLine) {
    try {
      await supabase.from('shop_settings').upsert(
        {
          key: 'shop_settings',
          shop_name: updated.shop_name,
          shop_address: updated.shop_address,
          shop_phone: updated.shop_phone,
          gst_no: updated.gst_no,
          receipt_footer: updated.receipt_footer,
          paper_size: updated.paper_size,
          auto_print: updated.auto_print ?? true,
          device_code: updated.device_code,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch (err) {
      console.warn('Could not sync shop settings to Supabase:', err);
    }
  }

  return updated;
}

/**
 * Atomic offline-safe bill number generator
 * Format: YYMMDD-<DEVICE>-<SEQ>, for example 261011-A-0007
 */
export async function generateNextBillNo(explicitDeviceCode?: string): Promise<string> {
  const settings = await getShopSettings();
  const device = explicitDeviceCode || settings.device_code || 'A';
  const dateStr = getISTYYMMDD();
  const key = `${dateStr}-${device.toUpperCase()}`;

  return await db.transaction('rw', db.device_sequence, async () => {
    const existing = await db.device_sequence.get(key);
    const nextSeq = (existing ? existing.current_seq : 0) + 1;
    await db.device_sequence.put({
      date_device: key,
      current_seq: nextSeq,
    });
    return formatBillNo(dateStr, device, nextSeq);
  });
}

/**
 * Automatically inspects the outbox and activity logs to recover any bills
 * that might have been lost or removed from db.bills by previous sync cycles.
 */
export async function restoreMissingBills(): Promise<number> {
  let restored = 0;
  try {
    const existingBills = await db.bills.toArray();
    const existingIds = new Set(existingBills.map((b) => b.id));
    const billsToRestore: Bill[] = [];
    const itemsToRestore: BillItem[] = [];

    // 1. Recover from outbox
    const billOutbox = await db.outbox.where('entity').equals('bills').toArray();
    for (const item of billOutbox) {
      const p = item.payload;
      if (p && p.id && !existingIds.has(p.id)) {
        const { items, ...billData } = p;
        billsToRestore.push(billData as Bill);
        existingIds.add(p.id);
        restored++;

        if (Array.isArray(items) && items.length > 0) {
          itemsToRestore.push(...items);
        }
      }
    }

    // 2. Recover from activity_logs
    const billLogs = await db.activity_logs.where('entity').equals('bills').toArray();
    for (const log of billLogs) {
      const b = (log as any).newData;
      if (b && b.id && !existingIds.has(b.id)) {
        billsToRestore.push(b as Bill);
        existingIds.add(b.id);
        restored++;
      }
    }

    if (billsToRestore.length > 0) {
      await db.bills.bulkPut(billsToRestore);
    }
    if (itemsToRestore.length > 0) {
      await db.bill_items.bulkPut(itemsToRestore);
    }
  } catch (err) {
    console.warn('Bill recovery note:', err);
  }
  return restored;
}

/**
 * Wipes all local bills, bill items, outbox queue, logs, and resets products & brands to pristine default state
 */
export async function resetAllLocalData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.bills,
      db.bill_items,
      db.outbox,
      db.activity_logs,
      db.sync_meta,
      db.device_sequence,
      db.brands,
      db.categories,
      db.products,
    ],
    async () => {
      // Clear operational transaction data
      await db.bills.clear();
      await db.bill_items.clear();
      await db.outbox.clear();
      await db.activity_logs.clear();
      await db.sync_meta.clear();
      await db.device_sequence.clear();

      // Reset brands to clean defaults
      await db.brands.clear();
      await db.brands.bulkPut(DEFAULT_BRANDS);

      // Reset categories to clean table
      await db.categories.clear();

      // Reset products to clean empty table
      await db.products.clear();
    }
  );
}

// Make accessible on window object for convenience
if (typeof window !== 'undefined') {
  (window as any).resetAllLocalData = resetAllLocalData;
}

/**
 * Record a stock movement in inventory ledger
 */
export async function recordStockMovement(
  movement: Omit<StockMovement, 'id' | 'created_at'>
): Promise<StockMovement> {
  const item: StockMovement = {
    id: generateUUID(),
    created_at: new Date().toISOString(),
    ...movement,
  };
  await db.stock_movements.add(item);
  return item;
}

/**
 * Adjust product stock to a specified quantity with audit trail
 */
export async function adjustProductStock(
  productId: string,
  newStock: number,
  reason: string = 'Inventory audit / manual adjustment',
  user: string = 'Admin'
): Promise<Product | null> {
  const prod = await db.products.get(productId);
  if (!prod) return null;

  const validStock = Math.max(0, Math.round(newStock));
  const prevStock = prod.stock || 0;
  const delta = validStock - prevStock;
  const now = new Date().toISOString();

  await db.transaction('rw', [db.products, db.stock_movements, db.outbox], async () => {
    await db.products.update(productId, {
      stock: validStock,
      updated_at: now,
    });

    await db.stock_movements.add({
      id: generateUUID(),
      product_id: prod.id,
      product_code: prod.code,
      product_name: prod.name,
      brand: prod.brand,
      company_id: prod.company_id || DEFAULT_COMPANY_ID,
      type: delta >= 0 ? 'adjustment' : 'damage',
      qty: delta,
      prev_stock: prevStock,
      new_stock: validStock,
      reference_no: 'AUDIT',
      reason: reason,
      created_by: user,
      created_at: now,
    });

    await db.outbox.add({
      id: generateUUID(),
      entity: 'products',
      op: 'update',
      payload: { ...prod, stock: validStock, updated_at: now },
      status: 'pending',
      attempts: 0,
      created_at: now,
    });
  });

  return { ...prod, stock: validStock, updated_at: now };
}

/**
 * Apply stock increase or decrease (e.g. from Sales, PO receiving, Returns)
 */
export async function applyStockChange(
  productId: string,
  deltaQty: number, // positive for addition, negative for deduction
  type: StockMovement['type'],
  referenceNo: string = '',
  reason: string = '',
  user: string = 'System'
): Promise<number> {
  const prod = await db.products.get(productId);
  if (!prod) return 0;

  const prevStock = prod.stock || 0;
  const newStock = Math.max(0, prevStock + deltaQty);
  const now = new Date().toISOString();

  await db.transaction('rw', [db.products, db.stock_movements, db.outbox], async () => {
    await db.products.update(productId, {
      stock: newStock,
      updated_at: now,
    });

    const mvRecord: StockMovement = {
      id: generateUUID(),
      product_id: prod.id,
      product_code: prod.code,
      product_name: prod.name,
      brand: prod.brand,
      type: type,
      qty: deltaQty,
      prev_stock: prevStock,
      new_stock: newStock,
      reference_no: referenceNo,
      reason: reason || `${type} operation`,
      created_by: user,
      created_at: now,
    };

    await db.stock_movements.add(mvRecord);

    await db.outbox.add({
      id: generateUUID(),
      entity: 'stock_movements',
      op: 'insert',
      payload: mvRecord,
      status: 'pending',
      attempts: 0,
      created_at: now,
    });

    await db.outbox.add({
      id: generateUUID(),
      entity: 'products',
      op: 'update',
      payload: { ...prod, stock: newStock, updated_at: now },
      status: 'pending',
      attempts: 0,
      created_at: now,
    });
  });

  return newStock;
}

/**
 * Generates next sequential Purchase Order Number (e.g. PO-261116-0001)
 */
export async function generateNextPoNo(): Promise<string> {
  const dateStr = getISTYYMMDD();
  const count = await db.purchase_orders.count();
  return formatPoNo(dateStr, count + 1);
}

/**
 * Generates next sequential Sale Order Number (e.g. SO-261116-0001)
 */
export async function generateNextSoNo(): Promise<string> {
  const dateStr = getISTYYMMDD();
  const count = await db.sale_orders.count();
  return formatSoNo(dateStr, count + 1);
}

/**
 * Generates next sequential Tax Invoice Number (e.g. INV-2611-0001)
 */
export async function generateNextInvoiceNo(): Promise<string> {
  const dateStr = getISTYYMMDD().slice(0, 4); // YYMM
  const count = await db.invoices.count();
  return formatInvoiceNo(dateStr, count + 1);
}

/**
 * Generates next sequential Quotation Number (e.g. QT-261117-0001)
 */
export async function generateNextQuotationNo(): Promise<string> {
  const dateStr = getISTYYMMDD();
  const count = await db.quotations.count();
  return formatQuotationNo(dateStr, count + 1);
}

/**
 * Generates next sequential Lorry Receipt / Bilty Number (e.g. LR-2611-0001)
 */
export async function generateNextLrNo(carrierPrefix: string = 'LR'): Promise<string> {
  const dateStr = getISTYYMMDD().slice(0, 4); // YYMM
  const count = await db.transport_entries.count();
  const seq = (count + 1).toString().padStart(4, '0');
  return `${carrierPrefix}-${dateStr}-${seq}`;
}
