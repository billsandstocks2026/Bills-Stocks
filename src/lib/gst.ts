export interface GstLineInput {
  amount: number;
  gstRate: number;
  taxInclusive?: boolean;
  sellerStateCode?: string;
  buyerStateCode?: string;
}

export interface GstLineResult {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  total: number;
  roundOff: number;
  grandTotal: number;
}

export function calculateGstLine(input: GstLineInput): GstLineResult {
  const rate = Math.max(0, input.gstRate);
  const amount = Math.max(0, input.amount);
  const taxable = input.taxInclusive
    ? Number((amount / (1 + rate / 100)).toFixed(2))
    : Number(amount.toFixed(2));
  const totalTax = Number(((taxable * rate) / 100).toFixed(2));
  const intraState =
    (input.sellerStateCode || '29') === (input.buyerStateCode || '29');

  const cgst = intraState ? Number((totalTax / 2).toFixed(2)) : 0;
  const sgst = intraState ? Number((totalTax - cgst).toFixed(2)) : 0;
  const igst = intraState ? 0 : totalTax;
  const total = Number((taxable + cgst + sgst + igst).toFixed(2));
  const grandTotal = Math.round(total);
  const roundOff = Number((grandTotal - total).toFixed(2));

  return { taxable, cgst, sgst, igst, totalTax, total, roundOff, grandTotal };
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`.trim();
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return `${h ? ONES[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? twoDigits(rem) : ''}`.trim();
}

export function amountInWordsINR(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  if (rounded === 0) return 'Rupees Zero Only';

  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const rest = rounded % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `Rupees ${parts.join(' ')} Only`;
}
