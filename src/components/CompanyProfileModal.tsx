import React, { useState, useEffect } from 'react';
import { CompanyProfile } from '../types';
import { getCompanyProfile, saveCompanyProfile, DEFAULT_COMPANY_PROFILE } from '../utils/companyProfile';
import { 
  Building2, 
  Store, 
  Upload, 
  Image as ImageIcon, 
  CheckCircle2, 
  X, 
  RotateCcw, 
  PenTool, 
  FileText, 
  Phone, 
  Mail, 
  MapPin, 
  Globe, 
  CreditCard,
  Sparkles
} from 'lucide-react';

interface CompanyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (profile: CompanyProfile) => void;
}

export const CompanyProfileModal: React.FC<CompanyProfileModalProps> = ({ isOpen, onClose, onSaved }) => {
  const [profile, setProfile] = useState<CompanyProfile>(getCompanyProfile());
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>(profile.logoUrl);
  const [signaturePreview, setSignaturePreview] = useState<string>(profile.signatureUrl || '');

  useEffect(() => {
    if (isOpen) {
      const current = getCompanyProfile();
      setProfile(current);
      setLogoPreview(current.logoUrl);
      setSignaturePreview(current.signatureUrl || '');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Ukuran file logo terlalu besar! Maksimal 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setLogoPreview(result);
        setProfile(prev => ({ ...prev, logoUrl: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Ukuran file tanda tangan terlalu besar! Maksimal 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSignaturePreview(result);
        setProfile(prev => ({ ...prev, signatureUrl: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    saveCompanyProfile(profile);
    setSavedSuccess(true);
    if (onSaved) onSaved(profile);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  const handleReset = () => {
    if (window.confirm('Apakah Anda yakin ingin mengembalikan konfigurasi toko ke standar bawaan savz.ofc?')) {
      setProfile(DEFAULT_COMPANY_PROFILE);
      setLogoPreview(DEFAULT_COMPANY_PROFILE.logoUrl);
      setSignaturePreview(DEFAULT_COMPANY_PROFILE.signatureUrl || '');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
        
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Konfigurasi Profil & Dokumen Toko
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase font-semibold">
                  Sistem PDF
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Atur logo, nama perusahaan, alamat, kontak & TTD yang akan muncul otomatis di semua cetakan PDF (Quotation, SPK, Invoice, SO, HPP).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form Scrollable */}
        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
          
          {savedSuccess && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2.5 animate-bounce">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Konfigurasi toko berhasil disimpan! Semua cetakan PDF sekarang akan menggunakan logo & profil ini.</span>
            </div>
          )}

          {/* Section 1: Logo Toko & TTD */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Upload Logo */}
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  Logo Toko (Header PDF & App)
                </label>
                {logoPreview !== DEFAULT_COMPANY_PROFILE.logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoPreview(DEFAULT_COMPANY_PROFILE.logoUrl);
                      setProfile(p => ({ ...p, logoUrl: DEFAULT_COMPANY_PROFILE.logoUrl }));
                    }}
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Logo
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl border-2 border-amber-500/40 bg-slate-900 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo Toko" className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-8 h-8 text-slate-600" />
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-semibold cursor-pointer transition w-full justify-center">
                    <Upload className="w-4 h-4" />
                    <span>Upload Logo Baru</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    Format: PNG/JPG (Maks 2MB). Disarankan rasio 1:1 (Square).
                  </p>
                </div>
              </div>
            </div>

            {/* Upload Signature / TTD Digital */}
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <PenTool className="w-4 h-4" />
                  Tanda Tangan Digital (TTD PDF)
                </label>
                {signaturePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setSignaturePreview('');
                      setProfile(p => ({ ...p, signatureUrl: '' }));
                    }}
                    className="text-[10px] text-rose-400 hover:underline flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Hapus TTD
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl border border-slate-700 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-inner p-1">
                  {signaturePreview ? (
                    <img src={signaturePreview} alt="TTD Digital" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-slate-400 text-center italic font-mono">Belum ada TTD</span>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition w-full justify-center">
                    <Upload className="w-4 h-4" />
                    <span>Upload Gambar TTD</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    Format: PNG Transparan (Maks 2MB).
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* Section 2: Identitas Perusahaan */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              Identitas & Informasi Toko
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Nama Toko / Perusahaan
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={profile.companyName}
                    onChange={e => setProfile({ ...profile, companyName: e.target.value })}
                    placeholder="Contoh: savz.ofc"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Tagline / Slogan
                </label>
                <div className="relative">
                  <Sparkles className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={profile.tagline}
                    onChange={e => setProfile({ ...profile, tagline: e.target.value })}
                    placeholder="Contoh: Your Solution For Every Custom Need"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Nomor Telepon / WhatsApp CS
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="Contoh: 0821-1132-1173"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Email Perusahaan
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="email"
                    value={profile.email}
                    onChange={e => setProfile({ ...profile, email: e.target.value })}
                    placeholder="Contoh: savz.ofc@gmail.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Alamat Lengkap Workshop / Kantor
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <textarea
                    rows={2}
                    value={profile.workshopAddress}
                    onChange={e => setProfile({ ...profile, workshopAddress: e.target.value })}
                    placeholder="Contoh: Workshop Konveksi, Sablon & Fabrikasi Pakaian Custom, Jl. Industri No. 88"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Website / Linktree
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={profile.websiteLinktree || ''}
                    onChange={e => setProfile({ ...profile, websiteLinktree: e.target.value })}
                    placeholder="Contoh: https://linktr.ee/savz.ofc"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Nama Penandatangan
                  </label>
                  <input
                    type="text"
                    value={profile.signatureName || ''}
                    onChange={e => setProfile({ ...profile, signatureName: e.target.value })}
                    placeholder="Fakhri Sabilla Arby"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Jabatan Penandatangan
                  </label>
                  <input
                    type="text"
                    value={profile.signatureTitle || ''}
                    onChange={e => setProfile({ ...profile, signatureTitle: e.target.value })}
                    placeholder="Owner savz.ofc"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Section 3: Pengaturan PDF & Rekening */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
              <FileText className="w-4 h-4 text-amber-400" />
              Info Pembayaran & Footer Dokumen PDF
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Detail Rekening Pembayaran Resmi (Di Invoice / Penawaran)
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <textarea
                    rows={3}
                    value={profile.bankDetails || ''}
                    onChange={e => setProfile({ ...profile, bankDetails: e.target.value })}
                    placeholder="Contoh: • Bank SMBC: 90130469806 a.n. FAKHRI SABILLA ARBY"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Teks Footer Cetakan PDF
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <textarea
                    rows={3}
                    value={profile.pdfFooterText || ''}
                    onChange={e => setProfile({ ...profile, pdfFooterText: e.target.value })}
                    placeholder="Contoh: @savz.ofc | @savz.custom | Your Solution For Every Custom Need"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500/50 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Live Header Preview Badge */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                Pratinjau KOP Dokumen PDF Resmi
              </span>
              <span className="text-[10px] text-slate-500">Pratinjau Tampilan Header</span>
            </div>

            <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={logoPreview || DEFAULT_COMPANY_PROFILE.logoUrl}
                  alt="Logo Toko"
                  className="w-12 h-12 rounded-xl object-cover border border-amber-500/40 shadow-sm shrink-0"
                />
                <div>
                  <h4 className="text-base font-black text-white tracking-tight">
                    {profile.companyName || 'savz.ofc'}
                  </h4>
                  <p className="text-xs text-amber-400 font-bold">
                    {profile.tagline || 'Your Solution For Every Custom Need'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {profile.workshopAddress} | {profile.phone}
                  </p>
                </div>
              </div>

              <div className="text-right hidden sm:block">
                <span className="text-[11px] font-mono font-bold bg-slate-950 text-slate-300 border border-slate-800 px-2.5 py-1 rounded">
                  DOKUMEN RESMI
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Standar Bawaan</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition shadow-lg shadow-amber-500/20 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simpan Konfigurasi Toko</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
