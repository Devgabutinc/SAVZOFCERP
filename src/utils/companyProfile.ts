import { CompanyProfile } from '../types';
import { SAVZ_LOGO_BASE64 } from './logoBase64';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const DEFAULT_QUOTATION_TERMS = `1. Quotation berlaku **14 hari** dari tanggal diterbitkan.
2. DP minimal **50%** setelah quotation disetujui untuk memulai proses produksi.
3. Mohon periksa _jumlah & spesifikasi_ pesanan Anda sesuai dengan invoice penawaran.
4. Setelah pembayaran, harap konfirmasi ke admin untuk memproses pesanan. Terima kasih!`;

export const DEFAULT_INVOICE_TERMS = `1. Pembayaran ditransfer sesuai nomor rekening resmi yang tertera.
2. Cantumkan nomor invoice dan nama project pada berita transfer.
3. Konfirmasikan bukti transfer kepada admin untuk verifikasi pembayaran.`;

export const DEFAULT_SPK_TERMS = `1. Pekerjaan wajib sesuai spesifikasi ukuran, pola & bahan yang tertera.
2. Selesaikan sebelum target deadline SPK.
3. Periksa standar QC jahitan/sablon/bordir sebelum menyerahkan hasil produksi.`;

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  companyName: 'savz.ofc',
  tagline: 'Your Solution For Every Custom Need',
  workshopAddress: 'Workshop Konveksi, Sablon & Fabrikasi Pakaian Custom',
  phone: '0821-1132-1173',
  email: 'savz.ofc@gmail.com',
  websiteLinktree: 'https://linktr.ee/savz.ofc',
  logoUrl: SAVZ_LOGO_BASE64,
  signatureUrl: '',
  signatureName: 'Fakhri Sabilla Arby',
  signatureTitle: 'Owner savz.ofc',
  bankDetails: '• BANK SMBC: 90130469806 a.n. FAKHRI SABILLA ARBY\n• DANA: 082111321173 a.n. FAKHRI SABILLA ARBY\n• BANK SEABANK: 901091765539 a.n. FAKHRI SABILLA ARBY',
  pdfFooterText: '@savz.ofc | @savz.custom | https://linktr.ee/savz.ofc | Your Solution For Every Custom Need',
  quotationTerms: DEFAULT_QUOTATION_TERMS,
  invoiceTerms: DEFAULT_INVOICE_TERMS,
  spkTerms: DEFAULT_SPK_TERMS,
};

const STORAGE_KEY = 'savz_company_profile_config';

function cleanProfileForFirestore(profile: CompanyProfile): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(profile)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

export const getCompanyProfile = (): CompanyProfile => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_COMPANY_PROFILE,
        ...parsed,
        quotationTerms: parsed.quotationTerms || DEFAULT_QUOTATION_TERMS,
        invoiceTerms: parsed.invoiceTerms || DEFAULT_INVOICE_TERMS,
        spkTerms: parsed.spkTerms || DEFAULT_SPK_TERMS,
        // Ensure logoUrl is non-empty data URL or fallback
        logoUrl: (parsed.logoUrl && parsed.logoUrl.trim().length > 0) ? parsed.logoUrl : SAVZ_LOGO_BASE64
      };
    }
  } catch (e) {
    console.error('Error reading company profile from localStorage:', e);
  }
  return DEFAULT_COMPANY_PROFILE;
};

/**
 * Fetch company profile from Firestore database directly
 */
export const fetchCompanyProfileFromDb = async (): Promise<CompanyProfile> => {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'companyProfile'));
    if (snap.exists()) {
      const data = snap.data() as CompanyProfile;
      const merged: CompanyProfile = {
        ...DEFAULT_COMPANY_PROFILE,
        ...data,
        quotationTerms: data.quotationTerms || DEFAULT_QUOTATION_TERMS,
        invoiceTerms: data.invoiceTerms || DEFAULT_INVOICE_TERMS,
        spkTerms: data.spkTerms || DEFAULT_SPK_TERMS,
        logoUrl: (data.logoUrl && data.logoUrl.trim().length > 0) ? data.logoUrl : SAVZ_LOGO_BASE64
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('savz_company_profile_updated', { detail: merged }));
      return merged;
    }
  } catch (e) {
    console.warn('Error fetching company profile from Firestore:', e);
  }
  return getCompanyProfile();
};

/**
 * Save company profile synchronously to localStorage and asynchronously to Firestore
 */
export const saveCompanyProfile = (profile: CompanyProfile): void => {
  const merged: CompanyProfile = {
    ...DEFAULT_COMPANY_PROFILE,
    ...profile,
    quotationTerms: profile.quotationTerms || DEFAULT_QUOTATION_TERMS,
    invoiceTerms: profile.invoiceTerms || DEFAULT_INVOICE_TERMS,
    spkTerms: profile.spkTerms || DEFAULT_SPK_TERMS,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent('savz_company_profile_updated', { detail: merged }));
    
    // Multi-device persistence to Firestore
    const cleanData = cleanProfileForFirestore(merged);
    setDoc(doc(db, 'appSettings', 'companyProfile'), cleanData).catch(err => {
      console.error('Error syncing company profile to Firestore:', err);
    });
  } catch (e) {
    console.error('Error saving company profile:', e);
  }
};

/**
 * Save company profile with awaited Firestore promise for guaranteed cloud persistence
 */
export const saveCompanyProfileAsync = async (profile: CompanyProfile): Promise<boolean> => {
  const merged: CompanyProfile = {
    ...DEFAULT_COMPANY_PROFILE,
    ...profile,
    quotationTerms: profile.quotationTerms || DEFAULT_QUOTATION_TERMS,
    invoiceTerms: profile.invoiceTerms || DEFAULT_INVOICE_TERMS,
    spkTerms: profile.spkTerms || DEFAULT_SPK_TERMS,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent('savz_company_profile_updated', { detail: merged }));

    const cleanData = cleanProfileForFirestore(merged);
    await setDoc(doc(db, 'appSettings', 'companyProfile'), cleanData);
    return true;
  } catch (e) {
    console.error('Error saving company profile to Firestore:', e);
    return false;
  }
};
