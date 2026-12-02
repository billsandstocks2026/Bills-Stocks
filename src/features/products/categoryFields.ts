export interface CategoryFieldMeta {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'date';
}

export const CATEGORY_CUSTOM_FIELD_DEFS: Record<string, CategoryFieldMeta> = {
  barcode: { key: 'barcode', label: 'Barcode / EAN', placeholder: '8901234567890', type: 'text' },
  hsnCode: { key: 'hsnCode', label: 'HSN / SAC Code', placeholder: 'e.g. 3004', type: 'text' },
  batchNo: { key: 'batchNo', label: 'Batch No.', placeholder: 'e.g. B-2026-01', type: 'text' },
  expiryDate: { key: 'expiryDate', label: 'Expiry Date', placeholder: '', type: 'date' },
  rackLocation: { key: 'rackLocation', label: 'Rack / Shelf', placeholder: 'e.g. Rack A-3', type: 'text' },
  drugSchedule: { key: 'drugSchedule', label: 'Drug Schedule', placeholder: 'H / H1 / OTC', type: 'text' },
  size: { key: 'size', label: 'Size', placeholder: 'S / M / L / XL', type: 'text' },
  color: { key: 'color', label: 'Color', placeholder: 'e.g. Navy Blue', type: 'text' },
  designNo: { key: 'designNo', label: 'Design No.', placeholder: 'e.g. D-402', type: 'text' },
  modelNo: { key: 'modelNo', label: 'Model No.', placeholder: 'e.g. LED-18W', type: 'text' },
  warrantyMonths: { key: 'warrantyMonths', label: 'Warranty (Months)', placeholder: '12', type: 'number' },
  itemType: { key: 'itemType', label: 'Item Type', placeholder: 'GOODS / RAW / FINISHED', type: 'text' },
};

export function getFieldsForCategory(customFields: string[]): CategoryFieldMeta[] {
  return customFields
    .map((key) => CATEGORY_CUSTOM_FIELD_DEFS[key])
    .filter((f): f is CategoryFieldMeta => Boolean(f));
}
