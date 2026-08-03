import { CompanyProfile } from '../types';
import { SAVZ_LOGO_BASE64 } from './logoBase64';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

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
  bankDetails: '• SMBC: 90130469806 a.n. FAKHRI SABILLA ARBY\n• DANA: 082111321173 a.n. FAKHRI SABILLA ARBY',
  pdfFooterText: '@savz.ofc | @savz.custom | https://linktr.ee/savz.ofc | Your Solution For Every Custom Need'
};

const STORAGE_KEY = 'savz_company_profile_config';

export const getCompanyProfile = (): CompanyProfile => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_COMPANY_PROFILE,
        ...parsed,
        // Ensure logoUrl is non-empty data URL or fallback
        logoUrl: (parsed.logoUrl && parsed.logoUrl.trim().length > 0) ? parsed.logoUrl : SAVZ_LOGO_BASE64
      };
    }
  } catch (e) {
    console.error('Error reading company profile from localStorage:', e);
  }
  return DEFAULT_COMPANY_PROFILE;
};

export const saveCompanyProfile = (profile: CompanyProfile): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent('savz_company_profile_updated', { detail: profile }));
    // Sync to Firestore for multi-device sync
    setDoc(doc(db, 'appSettings', 'companyProfile'), profile).catch(err => {
      console.error('Error syncing company profile to Firestore:', err);
    });
  } catch (e) {
    console.error('Error saving company profile:', e);
  }
};
