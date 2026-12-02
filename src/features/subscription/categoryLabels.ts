export interface CategoryUiLabels {
  categoryName: string;
  itemLabel: string;
  itemLabelPlural: string;
  catalogTitle: string;
  searchPlaceholder: string;
  defaultUnit: string;
  unitPlural: string;
  unitsSoldTitle: string;
  warehouseLabel: string;
  defaultCategory: string;
  categoryExamples: string;
  brandExamples: string;
  defaultHsn: string;
  brandSubtitle: string;
  quotationTerms: string;
}

const DEFAULT_TERMS = [
  '1. Price Validity: Rates quoted are valid for 15 days from the quotation date.',
  '2. GST & Taxation: Applicable GST (CGST/SGST or IGST) will be charged extra as per HSN/SAC.',
  '3. Payment Terms: 50% advance upon order confirmation; balance payable on delivery.',
  '4. Delivery & Freight: Packaging and transportation charges are extra at actuals unless specified.',
  '5. Quality & Warranty: Goods supplied conform to standard specifications and brand terms.',
].join('\n');

const CATEGORY_LABELS: Record<string, CategoryUiLabels> = {
  retail: {
    categoryName: 'Retail / General Store',
    itemLabel: 'Product',
    itemLabelPlural: 'Products',
    catalogTitle: 'Retail Catalog & Quick-Add',
    searchPlaceholder: 'Search product by name, code, barcode...',
    defaultUnit: 'pcs',
    unitPlural: 'units',
    unitsSoldTitle: 'Units Sold',
    warehouseLabel: 'Store Inventory',
    defaultCategory: 'General',
    categoryExamples: 'Top-selling retail categories & product lines',
    brandExamples: 'Compare performance across retail brands',
    defaultHsn: '9999',
    brandSubtitle: 'Configure discount percentage (%) for each retail brand.',
    quotationTerms: DEFAULT_TERMS,
  },
  grocery: {
    categoryName: 'Grocery / Supermarket',
    itemLabel: 'Grocery Item',
    itemLabelPlural: 'Grocery Items',
    catalogTitle: 'Grocery Catalog & Quick-Add',
    searchPlaceholder: 'Search item by name, code, barcode (e.g. Rice, Oil)...',
    defaultUnit: 'kg',
    unitPlural: 'units',
    unitsSoldTitle: 'Items Sold',
    warehouseLabel: 'Store & Shelf Stock',
    defaultCategory: 'Rice & Grains',
    categoryExamples: 'Rice & Grains, Cooking Oils, Dairy, Beverages & Snacks',
    brandExamples: 'Compare FMCG, staples & private label brands',
    defaultHsn: '1006',
    brandSubtitle: 'Configure discount percentage (%) for each grocery brand.',
    quotationTerms: DEFAULT_TERMS,
  },
  electrical: {
    categoryName: 'Electrical / Lighting / Hardware',
    itemLabel: 'Electrical / Hardware Item',
    itemLabelPlural: 'Items',
    catalogTitle: 'Electrical & Hardware Catalog',
    searchPlaceholder: 'Search by item name, model no., code, brand...',
    defaultUnit: 'pcs',
    unitPlural: 'pcs',
    unitsSoldTitle: 'Units Sold',
    warehouseLabel: 'Warehouse & Store Stock',
    defaultCategory: 'LED & Lighting',
    categoryExamples: 'LED Lighting, Switches, Wires & Cables, Fans & Hardware',
    brandExamples: 'Compare electrical, lighting & hardware brands',
    defaultHsn: '9405',
    brandSubtitle: 'Configure discount percentage (%) for each electrical/hardware brand.',
    quotationTerms: [
      '1. Price Validity: Rates quoted are valid for 15 days from the quotation date.',
      '2. Warranty: Manufacturer warranty applies as per model specification and invoice date.',
      '3. GST & Taxation: 18% GST applicable as per HSN Code.',
      '4. Payment & Delivery: 50% advance; balance prior to dispatch.',
    ].join('\n'),
  },
  pharmacy: {
    categoryName: 'Pharmacy / Medical',
    itemLabel: 'Medicine / Item',
    itemLabelPlural: 'Medicines',
    catalogTitle: 'Pharmacy Catalog & Quick-Add',
    searchPlaceholder: 'Search medicine by name, batch, code, brand...',
    defaultUnit: 'strip',
    unitPlural: 'packs',
    unitsSoldTitle: 'Packs Sold',
    warehouseLabel: 'Pharmacy Stock',
    defaultCategory: 'Tablets & Capsules',
    categoryExamples: 'Tablets, Syrups, Injections, Surgical & OTC Care',
    brandExamples: 'Compare pharma manufacturers & generic brands',
    defaultHsn: '3004',
    brandSubtitle: 'Configure discount percentage (%) for each pharma company/brand.',
    quotationTerms: [
      '1. Price Validity: Rates quoted are valid for 7 days.',
      '2. Batch & Expiry: All medicines supplied with valid batch number and minimum 6-month expiry.',
      '3. GST & Taxation: Applicable GST under HSN 3004.',
      '4. Storage: Store in a cool, dry place as per label instructions.',
    ].join('\n'),
  },
  textile: {
    categoryName: 'Textile / Garments',
    itemLabel: 'Garment / Item',
    itemLabelPlural: 'Garments',
    catalogTitle: 'Textile & Apparel Catalog',
    searchPlaceholder: 'Search by garment name, design no., size, color...',
    defaultUnit: 'pcs',
    unitPlural: 'pcs',
    unitsSoldTitle: 'Garments Sold',
    warehouseLabel: 'Showroom & Stockroom',
    defaultCategory: 'Apparel',
    categoryExamples: 'Men’s Wear, Women’s Wear, Kids, Sarees & Accessories',
    brandExamples: 'Compare apparel, mill & fashion brands',
    defaultHsn: '6205',
    brandSubtitle: 'Configure discount percentage (%) for each textile/apparel brand.',
    quotationTerms: DEFAULT_TERMS,
  },
  wholesale: {
    categoryName: 'Wholesale / Distribution',
    itemLabel: 'Wholesale Item',
    itemLabelPlural: 'Items',
    catalogTitle: 'Wholesale Catalog & Quick-Add',
    searchPlaceholder: 'Search item by name, code, brand...',
    defaultUnit: 'case',
    unitPlural: 'cases',
    unitsSoldTitle: 'Cases / Units Sold',
    warehouseLabel: 'Warehouse Stock',
    defaultCategory: 'Wholesale Goods',
    categoryExamples: 'Bulk Packs, Cartons, Distributor Lines & Trade SKUs',
    brandExamples: 'Compare wholesale brands & distributor lines',
    defaultHsn: '3919',
    brandSubtitle: 'Configure trade discount percentage (%) for each brand.',
    quotationTerms: DEFAULT_TERMS,
  },
  manufacturing: {
    categoryName: 'Manufacturing / Industry',
    itemLabel: 'Material / Product',
    itemLabelPlural: 'Materials & Goods',
    catalogTitle: 'Industrial Catalog & Quick-Add',
    searchPlaceholder: 'Search raw material or finished good by name, code...',
    defaultUnit: 'pcs',
    unitPlural: 'units',
    unitsSoldTitle: 'Units Dispatched',
    warehouseLabel: 'Factory & Store Stock',
    defaultCategory: 'Finished Goods',
    categoryExamples: 'Raw Materials, Components, Assemblies & Finished Goods',
    brandExamples: 'Compare product lines & manufacturing batches',
    defaultHsn: '8538',
    brandSubtitle: 'Configure discount percentage (%) for each brand/line.',
    quotationTerms: DEFAULT_TERMS,
  },
  service: {
    categoryName: 'Service Business',
    itemLabel: 'Service',
    itemLabelPlural: 'Services',
    catalogTitle: 'Service Catalog & Quick-Add',
    searchPlaceholder: 'Search service by name, SAC code...',
    defaultUnit: 'visit',
    unitPlural: 'jobs',
    unitsSoldTitle: 'Services Billed',
    warehouseLabel: 'Spare Parts Stock',
    defaultCategory: 'Services',
    categoryExamples: 'Consultations, Maintenance, AMC & Field Visits',
    brandExamples: 'Compare service packages & spare brands',
    defaultHsn: '9987',
    brandSubtitle: 'Configure discount percentage (%) for service packages.',
    quotationTerms: DEFAULT_TERMS,
  },
  other: {
    categoryName: 'Custom Business',
    itemLabel: 'Item',
    itemLabelPlural: 'Items',
    catalogTitle: 'Product & Service Catalog',
    searchPlaceholder: 'Search item by name, code, brand...',
    defaultUnit: 'pcs',
    unitPlural: 'units',
    unitsSoldTitle: 'Units Sold',
    warehouseLabel: 'Inventory Stock',
    defaultCategory: 'General',
    categoryExamples: 'Product categories & revenue breakdown',
    brandExamples: 'Compare sales across brands & lines',
    defaultHsn: '9999',
    brandSubtitle: 'Configure discount percentage (%) for each brand.',
    quotationTerms: DEFAULT_TERMS,
  },
};

export function getCategoryLabels(categoryCode?: string | null): CategoryUiLabels {
  const key = (categoryCode || 'retail').toLowerCase();
  return CATEGORY_LABELS[key] || CATEGORY_LABELS.retail;
}
