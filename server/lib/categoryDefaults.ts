import type { CategoryCode } from './catalog.js';

export interface StarterProductSeed {
  code: string;
  name: string;
  category: string;
  brand: string;
  unit: string;
  price: number;
  wholesalePrice: number;
  gstRate: number;
  hsnCode?: string;
  stock: number;
  barcode?: string;
  batchNo?: string;
  rackLocation?: string;
  drugSchedule?: string;
  size?: string;
  color?: string;
  designNo?: string;
  modelNo?: string;
  warrantyMonths?: number;
  itemType?: string;
}

export interface CategoryStarterData {
  categories: string[];
  brands: string[];
  products: StarterProductSeed[];
}

export const CATEGORY_STARTER_DATA: Record<CategoryCode, CategoryStarterData> = {
  retail: {
    categories: ['Daily Essentials', 'Stationery', 'Personal Care', 'Beverages'],
    brands: ['Standard', 'General'],
    products: [
      { code: 'RET-101', name: 'Notebook A4 200 Pages', category: 'Stationery', brand: 'Standard', unit: 'pcs', price: 65, wholesalePrice: 52, gstRate: 12, hsnCode: '4820', stock: 120, barcode: '890100000101' },
      { code: 'RET-102', name: 'Ballpoint Pen Pack (10s)', category: 'Stationery', brand: 'Standard', unit: 'pack', price: 80, wholesalePrice: 64, gstRate: 18, hsnCode: '9608', stock: 85, barcode: '890100000102' },
      { code: 'RET-103', name: 'Herbal Bath Soap 125g', category: 'Personal Care', brand: 'General', unit: 'pcs', price: 42, wholesalePrice: 35, gstRate: 18, hsnCode: '3401', stock: 150, barcode: '890100000103' },
    ],
  },
  grocery: {
    categories: ['Rice & Grains', 'Oils & Ghee', 'Snacks & Biscuits', 'Dairy & Beverages'],
    brands: ['FreshFarm', 'General'],
    products: [
      { code: 'GRO-101', name: 'Sona Masoori Rice 25kg', category: 'Rice & Grains', brand: 'FreshFarm', unit: 'bag', price: 1450, wholesalePrice: 1320, gstRate: 5, hsnCode: '1006', stock: 45, barcode: '890200000101' },
      { code: 'GRO-102', name: 'Sunflower Cooking Oil 1L', category: 'Oils & Ghee', brand: 'FreshFarm', unit: 'ltr', price: 148, wholesalePrice: 134, gstRate: 5, hsnCode: '1512', stock: 90, barcode: '890200000102' },
      { code: 'GRO-103', name: 'Toor Dal Premium 1kg', category: 'Rice & Grains', brand: 'General', unit: 'kg', price: 165, wholesalePrice: 148, gstRate: 5, hsnCode: '0713', stock: 70, barcode: '890200000103' },
    ],
  },
  electrical: {
    categories: ['LED Lighting', 'Switches & Sockets', 'Wires & Cables', 'Fans & Appliances'],
    brands: ['Havells', 'Philips', 'Standard'],
    products: [
      { code: 'ELC-101', name: '18W LED Batten Tube Light', category: 'LED Lighting', brand: 'Philips', unit: 'pcs', price: 240, wholesalePrice: 195, gstRate: 18, hsnCode: '9405', stock: 80, modelNo: 'LED-18W-4FT', warrantyMonths: 24 },
      { code: 'ELC-102', name: '6A Modular Switch White', category: 'Switches & Sockets', brand: 'Havells', unit: 'pcs', price: 55, wholesalePrice: 42, gstRate: 18, hsnCode: '8536', stock: 300, modelNo: 'MOD-6A-W', warrantyMonths: 12 },
      { code: 'ELC-103', name: '1.5 Sqmm Copper Wire 90m', category: 'Wires & Cables', brand: 'Standard', unit: 'coil', price: 1850, wholesalePrice: 1620, gstRate: 18, hsnCode: '8544', stock: 35, modelNo: 'CU-15-90M', warrantyMonths: 12 },
    ],
  },
  pharmacy: {
    categories: ['Tablets & Capsules', 'Syrups & Liquids', 'First Aid & Surgical', 'OTC Wellness'],
    brands: ['Cipla', 'SunPharma', 'General'],
    products: [
      { code: 'PHM-101', name: 'Paracetamol 500mg Strip (15 Tabs)', category: 'Tablets & Capsules', brand: 'Cipla', unit: 'strip', price: 28, wholesalePrice: 21, gstRate: 12, hsnCode: '3004', stock: 220, batchNo: 'PCM-26A', rackLocation: 'Rack A-1', drugSchedule: 'OTC' },
      { code: 'PHM-102', name: 'Cough Relief Syrup 100ml', category: 'Syrups & Liquids', brand: 'SunPharma', unit: 'bottle', price: 95, wholesalePrice: 74, gstRate: 12, hsnCode: '3004', stock: 65, batchNo: 'CRS-26B', rackLocation: 'Rack B-4', drugSchedule: 'H' },
      { code: 'PHM-103', name: 'Antiseptic Solution 100ml', category: 'First Aid & Surgical', brand: 'General', unit: 'bottle', price: 72, wholesalePrice: 58, gstRate: 12, hsnCode: '3004', stock: 90, batchNo: 'ANT-26C', rackLocation: 'Rack C-2', drugSchedule: 'OTC' },
    ],
  },
  textile: {
    categories: ['Men Wear', 'Women Wear', 'Kids Wear', 'Sarees & Ethnic'],
    brands: ['Vastra', 'Standard'],
    products: [
      { code: 'TEX-101', name: 'Cotton Formal Shirt', category: 'Men Wear', brand: 'Vastra', unit: 'pcs', price: 899, wholesalePrice: 680, gstRate: 5, hsnCode: '6205', stock: 48, size: 'L', color: 'Sky Blue', designNo: 'CFS-101' },
      { code: 'TEX-102', name: 'Silk Blend Festive Saree', category: 'Sarees & Ethnic', brand: 'Vastra', unit: 'pcs', price: 2450, wholesalePrice: 1950, gstRate: 5, hsnCode: '5407', stock: 24, size: 'Free', color: 'Maroon', designNo: 'SBS-204' },
      { code: 'TEX-103', name: 'Denim Slim Fit Jeans', category: 'Men Wear', brand: 'Standard', unit: 'pcs', price: 1299, wholesalePrice: 980, gstRate: 12, hsnCode: '6203', stock: 40, size: '32', color: 'Indigo', designNo: 'DSJ-308' },
    ],
  },
  wholesale: {
    categories: ['Bulk Cartons', 'Trade Packs', 'FMCG Cases', 'Industrial Supply'],
    brands: ['WholesalePro', 'Standard'],
    products: [
      { code: 'WHL-101', name: 'Master Carton Packing Tape (72 Rolls)', category: 'Bulk Cartons', brand: 'WholesalePro', unit: 'case', price: 2160, wholesalePrice: 1890, gstRate: 18, hsnCode: '3919', stock: 50 },
      { code: 'WHL-102', name: 'Corrugated Shipping Box 12x10x8 (50s)', category: 'Bulk Cartons', brand: 'Standard', unit: 'bundle', price: 1450, wholesalePrice: 1250, gstRate: 18, hsnCode: '4819', stock: 80 },
      { code: 'WHL-103', name: 'Stretch Wrap Film Roll 500mm', category: 'Industrial Supply', brand: 'WholesalePro', unit: 'roll', price: 620, wholesalePrice: 540, gstRate: 18, hsnCode: '3920', stock: 60 },
    ],
  },
  manufacturing: {
    categories: ['Raw Materials', 'Work In Progress', 'Finished Goods', 'Packaging'],
    brands: ['InHouse', 'Standard'],
    products: [
      { code: 'MFG-101', name: 'Mild Steel Sheet 2mm (Raw)', category: 'Raw Materials', brand: 'Standard', unit: 'kg', price: 78, wholesalePrice: 72, gstRate: 18, hsnCode: '7208', stock: 500, itemType: 'RAW_MATERIAL', batchNo: 'MS-26-01' },
      { code: 'MFG-102', name: 'Powder Coated Enclosure Box (Finished)', category: 'Finished Goods', brand: 'InHouse', unit: 'pcs', price: 680, wholesalePrice: 590, gstRate: 18, hsnCode: '8538', stock: 110, itemType: 'FINISHED_GOODS', batchNo: 'PCE-26-09' },
      { code: 'MFG-103', name: 'Industrial Fastener Bolt M8 (100s)', category: 'Raw Materials', brand: 'Standard', unit: 'box', price: 320, wholesalePrice: 280, gstRate: 18, hsnCode: '7318', stock: 95, itemType: 'RAW_MATERIAL', batchNo: 'FB-26-04' },
    ],
  },
  service: {
    categories: ['Consultation', 'AMC & Maintenance', 'Installation', 'Digital Services'],
    brands: ['ServicePro'],
    products: [
      { code: 'SRV-101', name: 'Annual Maintenance Contract (AMC)', category: 'AMC & Maintenance', brand: 'ServicePro', unit: 'year', price: 4999, wholesalePrice: 4999, gstRate: 18, hsnCode: '9987', stock: 999, itemType: 'SERVICE' },
      { code: 'SRV-102', name: 'On-Site Installation & Setup', category: 'Installation', brand: 'ServicePro', unit: 'visit', price: 1500, wholesalePrice: 1500, gstRate: 18, hsnCode: '9987', stock: 999, itemType: 'SERVICE' },
    ],
  },
  other: {
    categories: ['General', 'Services & Supplies'],
    brands: ['Standard', 'General'],
    products: [
      { code: 'GEN-101', name: 'Standard Item 1', category: 'General', brand: 'Standard', unit: 'pcs', price: 100, wholesalePrice: 85, gstRate: 18, hsnCode: '9999', stock: 50 },
    ],
  },
};
