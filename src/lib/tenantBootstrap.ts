import { db } from '@/db';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

/**
 * Hydrates local Dexie (IndexedDB) workspace with the logged-in SaaS tenant's
 * real Company, Categories, Brands, Products, Clients, and Bills from PostgreSQL.
 */
export async function bootstrapTenantWorkspace(accessToken: string): Promise<void> {
  if (!accessToken) return;
  try {
    const res = await fetch(`${API_BASE}/tenant/bootstrap`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return;
    const data = await res.json();

    await db.transaction(
      'rw',
      [db.companies, db.categories, db.brands, db.products, db.clients, db.bills],
      async () => {
        await db.companies.clear();
        await db.categories.clear();
        await db.brands.clear();
        await db.products.clear();
        await db.clients.clear();
        await db.bills.clear();

        if (Array.isArray(data.companies) && data.companies.length > 0) {
          await db.companies.bulkPut(
            data.companies.map((c: any) => ({
              id: c.id,
              name: c.name,
              trade_name: c.tradeName || c.name,
              gstin: c.gstin || '',
              phone: c.phone || '',
              email: c.email || '',
              address: c.address || '',
              city: c.city || '',
              state: c.state || '',
              state_code: c.stateCode || '29',
              pincode: c.pincode || '',
              is_default: Boolean(c.isDefault),
              is_active: c.isActive !== false,
              created_at: c.createdAt,
              updated_at: c.updatedAt,
            }))
          );
          localStorage.setItem('vna_active_company_id', data.companies[0].id);
        }

        if (Array.isArray(data.categories) && data.categories.length > 0) {
          await db.categories.bulkPut(
            data.categories.map((cat: any) => ({
              id: cat.id,
              name: cat.name,
              is_active: cat.isActive !== false,
              created_at: cat.createdAt,
            }))
          );
        }

        if (Array.isArray(data.brands) && data.brands.length > 0) {
          await db.brands.bulkPut(
            data.brands.map((b: any) => ({
              id: b.id,
              name: b.name,
              has_discount: Boolean(b.hasDiscount),
              discount_percent: Number(b.discountPercent || 0),
              max_discount: Number(b.maxDiscount || 0),
              is_active: b.isActive !== false,
              created_at: b.createdAt,
            }))
          );
        }

        if (Array.isArray(data.products) && data.products.length > 0) {
          await db.products.bulkPut(
            data.products.map((p: any) => ({
              id: p.id,
              code: p.code,
              name: p.name,
              category: p.category,
              brand: p.brand,
              unit: p.unit,
              price: Number(p.price),
              wholesale_price: Number(p.wholesalePrice || 0),
              stock: Number(p.stock || 0),
              min_stock: Number(p.minStock || 5),
              company_id: p.companyId || data.companies?.[0]?.id,
              is_active: p.isActive !== false,
              created_at: p.createdAt,
              updated_at: p.updatedAt,
            }))
          );
        }

        if (Array.isArray(data.clients) && data.clients.length > 0) {
          await db.clients.bulkPut(
            data.clients.map((cl: any) => ({
              id: cl.id,
              name: cl.name,
              company_name: cl.companyName || '',
              type: cl.type || 'customer',
              customer_tier: cl.customerTier || 'retail',
              phone: cl.phone,
              email: cl.email || '',
              gstin: cl.gstin || '',
              address: cl.address || '',
              city: cl.city || '',
              state: cl.state || '',
              pincode: cl.pincode || '',
              credit_limit: Number(cl.creditLimit || 0),
              outstanding_balance: Number(cl.outstandingBalance || 0),
              company_id: cl.companyId || data.companies?.[0]?.id,
              is_active: cl.isActive !== false,
            }))
          );
        }
      }
    );

    window.dispatchEvent(new CustomEvent('vna-data-synced'));
    window.dispatchEvent(new CustomEvent('bs-auth-changed'));
  } catch (err) {
    console.warn('Tenant workspace bootstrap notice:', err);
  }
}
