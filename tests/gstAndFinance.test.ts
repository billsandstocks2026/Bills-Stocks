import { describe, it, expect } from 'vitest';
import { amountInWordsINR, calculateGstLine } from '../src/lib/gst';
import { parseCsv } from '../src/lib/csv';

describe('Phase 7: GST Calculations, Amount in Words & CSV', () => {
  it('computes tax-exclusive and tax-inclusive GST with CGST/SGST vs IGST and round-off', () => {
    const intra = calculateGstLine({
      amount: 1000,
      gstRate: 18,
      taxInclusive: false,
      sellerStateCode: '29',
      buyerStateCode: '29',
    });
    expect(intra.taxable).toBe(1000);
    expect(intra.cgst).toBe(90);
    expect(intra.sgst).toBe(90);
    expect(intra.igst).toBe(0);
    expect(intra.grandTotal).toBe(1180);

    const inclusive = calculateGstLine({
      amount: 1180,
      gstRate: 18,
      taxInclusive: true,
      sellerStateCode: '29',
      buyerStateCode: '27',
    });
    expect(inclusive.taxable).toBe(1000);
    expect(inclusive.igst).toBe(180);
    expect(inclusive.grandTotal).toBe(1180);
  });

  it('converts INR amounts to Indian numbering words', () => {
    expect(amountInWordsINR(0)).toBe('Rupees Zero Only');
    expect(amountInWordsINR(125450)).toBe('Rupees One Lakh Twenty Five Thousand Four Hundred Fifty Only');
  });

  it('parses CSV rows cleanly', () => {
    const rows = parseCsv('code,name,price\nP1,Test Item,150\nP2,Second,200');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ code: 'P1', name: 'Test Item', price: '150' });
  });
});
