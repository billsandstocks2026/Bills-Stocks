export type AppLanguage = 'en' | 'ta' | 'hi';

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    newBill: 'New Bill',
    bills: 'Bills',
    products: 'Products',
    clients: 'Clients',
    expenses: 'Expenses & P&L',
    help: 'Help & Support',
    settings: 'Settings',
  },
  ta: {
    dashboard: 'முகப்பு',
    newBill: 'புதிய பில்',
    bills: 'பில்கள்',
    products: 'பொருட்கள்',
    clients: 'வாடிக்கையாளர்கள்',
    expenses: 'செலவுகள் & லாபம்',
    help: 'உதவி மையம்',
    settings: 'அமைப்புகள்',
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    newBill: 'नया बिल',
    bills: 'बिल',
    products: 'उत्पाद',
    clients: 'ग्राहक',
    expenses: 'खर्च और लाभ',
    help: 'सहायता केंद्र',
    settings: 'सेटिंग्स',
  },
};

export function getAppLanguage(): AppLanguage {
  const saved = localStorage.getItem('bs_lang');
  return saved === 'ta' || saved === 'hi' ? saved : 'en';
}

export function setAppLanguage(lang: AppLanguage): void {
  localStorage.setItem('bs_lang', lang);
}
