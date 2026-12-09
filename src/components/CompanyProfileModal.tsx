import React, { useState, useEffect, useRef } from 'react';
import { CompanyProfile } from '../types';
import { 
  getCompanyProfile, 
  saveCompanyProfile, 
  saveCompanyProfileAsync,
  DEFAULT_COMPANY_PROFILE, 
  DEFAULT_QUOTATION_TERMS,
  DEFAULT_INVOICE_TERMS,
  DEFAULT_SPK_TERMS
} from '../utils/companyProfile';
import { RichTextRenderer } from '../utils/richTextFormatter';
import { useERP } from '../context/ERPContext';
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
  Sparkles,
  Cloud,
  Check,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  ListOrdered,
  List,
  Wand2,
  Info
} from 'lucide-react';

const PRESET_QUOTATION_TEMPLATES = [
  {
    name: 'Standar DP 50%',
    text: `1. Quotation berlaku **14 hari** dari tanggal diterbitkan.
2. DP minimal **50%** setelah quotation disetujui untuk memulai proses produksi.
3. Mohon periksa _jumlah & spesifikasi_ pesanan Anda sesuai dengan invoice penawaran.
4. Setelah pembayaran, harap konfirmasi ke admin untuk memproses pesanan. Terima kasih!`
  },
  {
    name: 'Garansi & Standar QC',
    text: `1. Penawaran harga berlaku selama **14 hari kerja**.
2. Pembayaran uang muka (**DP 50%**) wajib diselesaikan sebelum masuk antrean pola & potong.
3. <u>Garansi Perbaikan/Retur</u> berlaku **3x24 jam** sejak pesanan diterima jika terdapat cacat jahitan/sablon.
4. Estimasi pengerjaan dihitung sejak file desain & ukuran final disetujui.`
  },
  {
    name: 'Format Bullet Point (Poin)',
    text: `• Quotation resmi dari **savz.ofc** berlaku selama **14 hari**.
• Produksi diproses setelah **DP minimal 50%** dan approval mockup desain.
• Toleransi ukuran pola konveksi **±1-2 cm** sesuai standar industri apparel.
• Pelunasan diselesaikan saat pesanan selesai sebelum pengiriman / pengambilan di workshop.`
  },
  {
    name: 'Produksi Kilat / Urgent',
    text: `1. Quotation berlaku **3 hari** untuk mengunci slot jadwal produksi kilat.
2. Pembayaran DP **70%** atau **Lunas 100%** sebelum proses potong kain.
3. Mock-up desain bersifat **FINAL** dan tidak dapat direvisi saat produksi berjalan.
4. Pengiriman dilakukan via kurir instan / ekspedisi kilat sesuai kesepakatan.`
  }
];

interface CompanyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (profile: CompanyProfile) => void;
}

export const CompanyProfileModal: React.FC<CompanyProfileModalProps> = ({ isOpen, onClose, onSaved }) => {
  const { companyProfile: contextProfile, updateCompanyProfile } = useERP();
  
  const [profile, setProfile] = useState<CompanyProfile>(() => contextProfile || getCompanyProfile());
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>(profile.logoUrl);
  const [signaturePreview, setSignaturePreview] = useState<string>(profile.signatureUrl || '');
  const [activeTab, setActiveTab] = useState<'profil' | 'syarat' | 'rekening'>('profil');

  const quotationTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const applyFormatting = (tagType: 'bold' | 'italic' | 'underline' | 'strike') => {
    const textarea = quotationTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = profile.quotationTerms || '';
    const selectedText = currentText.substring(start, end);

    let prefix = '';
    let suffix = '';
    let fallback = '';

    switch (tagType) {
      case 'bold':
        prefix = '**';
        suffix = '**';
        fallback = 'teks tebal';
        break;
      case 'italic':
        prefix = '*';
        suffix = '*';
        fallback = 'teks miring';
        break;
      case 'underline':
        prefix = '<u>';
        suffix = '</u>';
        fallback = 'garis bawah';
        break;
      case 'strike':
        prefix = '~~';
        suffix = '~~';
        fallback = 'teks dicoret';
        break;
    }

    let newText = '';
    let newCursorStart = start;
    let newCursorEnd = end;

    if (selectedText.length > 0) {
      newText = currentText.substring(0, start) + prefix + selectedText + suffix + currentText.substring(end);
      newCursorStart = start + prefix.length;
      newCursorEnd = end + prefix.length;
    } else {
      newText = currentText.substring(0, start) + prefix + fallback + suffix + currentText.substring(end);
      newCursorStart = start + prefix.length;
      newCursorEnd = newCursorStart + fallback.length;
    }

    setProfile(prev => ({ ...prev, quotationTerms: newText }));

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorStart, newCursorEnd);
    }, 50);
  };

  const applyList = (type: 'number' | 'bullet') => {
    const textarea = quotationTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = profile.quotationTerms || '';
    const selectedText = currentText.substring(start, end);

    let newText = '';
    if (selectedText.length > 0) {
      const lines = selectedText.split('\n');
      const formattedLines = lines.map((line, idx) => {
        const clean = line.replace(/^(\d+[\.\)]|[•\-\*])\s*/, '');
        return type === 'number' ? `${idx + 1}. ${clean}` : `• ${clean}`;
      });
      newText = currentText.substring(0, start) + formattedLines.join('\n') + currentText.substring(end);
    } else {
      const prefix = type === 'number' ? '1. ' : '• ';
      newText = currentText.substring(0, start) + prefix + currentText.substring(end);
    }

    setProfile(prev => ({ ...prev, quotationTerms: newText }));

    setTimeout(() => {
      textarea.focus();
    }, 50);
  };

  useEffect(() => {
    if (isOpen) {
      const current = contextProfile || getCompanyProfile();
      setProfile({
        ...DEFAULT_COMPANY_PROFILE,
        ...current,
        quotationTerms: current.quotationTerms || DEFAULT_QUOTATION_TERMS,
        invoiceTerms: current.invoiceTerms || DEFAULT_INVOICE_TERMS,
        spkTerms: current.spkTerms || DEFAULT_SPK_TERMS,
      });
      setLogoPreview(current.logoUrl || DEFAULT_COMPANY_PROFILE.logoUrl);
      setSignaturePreview(current.signatureUrl || '');
      setSavedSuccess(false);
    }
  }, [isOpen, contextProfile]);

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

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // 1. Save locally and to ERP Context
      updateCompanyProfile(profile);

      // 2. Direct guaranteed Firestore save
      await saveCompanyProfileAsync(profile);

      setSavedSuccess(true);
      if (onSaved) onSaved(profile);
      setTimeout(() => {
        setSavedSuccess(false);
        setIsSaving(false);
        onClose();
      }, 1000);
    } catch (e) {
      console.error('Error saving company profile:', e);
      setIsSaving(false);
      alert('Terjadi kesalahan saat menyimpan ke database Firestore. Pengaturan disimpan secara lokal.');
    }
  };

  const handleReset = () => {
    if (window.confirm('Apakah Anda yakin ingin mengembalikan seluruh konfigurasi toko ke standar bawaan savz.ofc?')) {
      setProfile(DEFAULT_COMPANY_PROFILE);
      setLogoPreview(DEFAULT_COMPANY_PROFILE.logoUrl);
      setSignaturePreview(DEFAULT_COMPANY_PROFILE.signatureUrl || '');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  Konfigurasi Toko & Template PDF
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1">
                  <Cloud className="w-3 h-3" /> Sinkron DB Firestore
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Data disimpan langsung di Cloud Database. Otomatis sinkron di semua HP, tablet & komputer.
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

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-4 sm:px-6 pt-3 pb-2 border-b border-slate-800 bg-slate-950/40 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profil')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'profil'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>1. Profil Toko & Logo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('syarat')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'syarat'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-amber-400/90 hover:text-white hover:bg-amber-500/10 border border-amber-500/30'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>2. Syarat & Ketentuan Berlaku (Quotation)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rekening')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'rekening'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>3. Rekening & Footer PDF</span>
          </button>
        </div>

        {/* Content Form Scrollable */}
        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
          
          {savedSuccess && (
            <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-semibold flex items-center gap-2.5 animate-bounce">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Konfigurasi toko berhasil disimpan ke Cloud Database Firestore! Semua cetakan PDF di HP dan PC otomatis diperbarui secara real-time.</span>
            </div>
          )}

          {/* TAB 1: PROFIL & LOGO */}
          {activeTab === 'profil' && (
            <div className="space-y-6 animate-fade-in">
              {/* Section 1: Logo Toko & TTD */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload Logo */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4" />
                      Logo Toko (KOP PDF & Header)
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
                        Format: PNG/JPG (Maks 2MB). Disarankan rasio 1:1.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Upload Signature / TTD Digital */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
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

              {/* Identitas Toko */}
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
                        placeholder="Contoh: Workshop Konveksi, Sablon & Fabrikasi Pakaian Custom"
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
            </div>
          )}

          {/* TAB 2: SYARAT & KETENTUAN BERLAKU */}
          {activeTab === 'syarat' && (
            <div className="space-y-6 animate-fade-in">
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <span>Syarat & Ketentuan Berlaku Dokumen Penawaran (Quotation PDF)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                      Mendukung Format Tebal, Miring, Garis Bawah, Poin & Angka
                    </span>
                  </h4>
                  <p className="text-xs text-amber-200/80 leading-relaxed">
                    Setiap teks dan format (tebal, miring, garis bawah, angka, atau poin) akan dicetak rapi secara otomatis dalam kotak kuning <strong>"SYARAT & KETENTUAN BERLAKU"</strong> di lembar PDF Quotation. Perubahan disimpan langsung ke Cloud Database Firestore.
                  </p>
                </div>
              </div>

              {/* Template Presets Quick Buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4 text-amber-400" />
                    Pilihan Cepat Template Siap Pakai:
                  </span>
                  <span className="text-[11px] text-slate-500">Klik untuk menerapkan template</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_QUOTATION_TEMPLATES.map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setProfile(p => ({ ...p, quotationTerms: tmpl.text }))}
                      className="p-2.5 rounded-xl text-left bg-slate-950 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition group"
                    >
                      <div className="text-xs font-bold text-slate-200 group-hover:text-amber-400">
                        {tmpl.name}
                      </div>
                      <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                        {tmpl.text.split('\n')[0]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quotation T&C Editor with Formatting Toolbar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-amber-400" />
                    Editor Syarat & Ketentuan Quotation
                  </label>
                  <button
                    type="button"
                    onClick={() => setProfile(p => ({ ...p, quotationTerms: DEFAULT_QUOTATION_TERMS }))}
                    className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Template Standar
                  </button>
                </div>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950 border border-slate-800 rounded-t-xl">
                  {/* Bold */}
                  <button
                    type="button"
                    onClick={() => applyFormatting('bold')}
                    title="Tebal / Bold (**teks**)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs font-bold flex items-center gap-1 transition"
                  >
                    <Bold className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Tebal</span>
                  </button>

                  {/* Italic */}
                  <button
                    type="button"
                    onClick={() => applyFormatting('italic')}
                    title="Miring / Italic (*teks*)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs italic flex items-center gap-1 transition"
                  >
                    <Italic className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Miring</span>
                  </button>

                  {/* Underline */}
                  <button
                    type="button"
                    onClick={() => applyFormatting('underline')}
                    title="Garis Bawah / Underline (<u>teks</u>)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs underline flex items-center gap-1 transition"
                  >
                    <Underline className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Garis Bawah</span>
                  </button>

                  {/* Strikethrough */}
                  <button
                    type="button"
                    onClick={() => applyFormatting('strike')}
                    title="Coret / Strikethrough (~~teks~~)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs line-through flex items-center gap-1 transition"
                  >
                    <Strikethrough className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Coret</span>
                  </button>

                  <div className="w-px h-5 bg-slate-800 mx-1" />

                  {/* Numbering */}
                  <button
                    type="button"
                    onClick={() => applyList('number')}
                    title="Daftar Angka (1. 2. 3.)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <ListOrdered className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Nomor (1. 2.)</span>
                  </button>

                  {/* Bullet */}
                  <button
                    type="button"
                    onClick={() => applyList('bullet')}
                    title="Poin Bulat (•)"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <List className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Poin (•)</span>
                  </button>

                  <div className="ml-auto hidden sm:flex items-center gap-1 text-[11px] text-slate-500">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    <span>Sorot teks & klik tombol untuk format</span>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    ref={quotationTextareaRef}
                    rows={7}
                    value={profile.quotationTerms || ''}
                    onChange={e => setProfile({ ...profile, quotationTerms: e.target.value })}
                    placeholder="Tuliskan nomor atau poin syarat & ketentuan. Gunakan tombol di atas untuk membuat teks Tebal, Miring, atau Garis Bawah..."
                    className="w-full bg-slate-950 border border-t-0 border-slate-800 rounded-b-xl p-3.5 text-sm text-white focus:outline-none focus:border-amber-500/50 font-mono leading-relaxed shadow-inner"
                  />
                </div>

                {/* Cheat Sheet Helper */}
                <div className="flex flex-wrap gap-3 py-1 text-[11px] text-slate-400">
                  <span><strong>Format Tag:</strong></span>
                  <span className="font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">**tebal**</span>
                  <span className="font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">*miring*</span>
                  <span className="font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">&lt;u&gt;garis bawah&lt;/u&gt;</span>
                  <span className="font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">1. Angka</span>
                  <span className="font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">• Poin</span>
                </div>

                {/* Live Preview Box */}
                <div className="space-y-2 pt-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Pratinjau Hasil Tampilan di Cetakan PDF Quotation:
                  </span>
                  <div className="p-4 rounded-xl bg-amber-100 border-2 border-amber-300 text-slate-900 space-y-2.5 shadow-md">
                    <div className="text-xs font-black text-amber-900 uppercase tracking-wide">
                      SYARAT & KETENTUAN BERLAKU:
                    </div>
                    <RichTextRenderer
                      text={profile.quotationTerms || DEFAULT_QUOTATION_TERMS}
                      className="text-xs text-slate-800 font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* Extra: Invoice & SPK Terms (Optional) */}
              <div className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Catatan Pembayaran Invoice (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={profile.invoiceTerms || ''}
                    onChange={e => setProfile({ ...profile, invoiceTerms: e.target.value })}
                    placeholder="Contoh: 1. Pembayaran via rekening resmi..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Catatan Kerja & Standar QC SPK (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={profile.spkTerms || ''}
                    onChange={e => setProfile({ ...profile, spkTerms: e.target.value })}
                    placeholder="Contoh: 1. Wajib sesuai pola & ukuran..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: REKENING & FOOTER */}
          {activeTab === 'rekening' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-amber-400" />
                      Detail Rekening Pembayaran Resmi
                    </label>
                    <button
                      type="button"
                      onClick={() => setProfile(p => ({ ...p, bankDetails: DEFAULT_COMPANY_PROFILE.bankDetails }))}
                      className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Rekening
                    </button>
                  </div>
                  <div className="relative">
                    <textarea
                      rows={5}
                      value={profile.bankDetails || ''}
                      onChange={e => setProfile({ ...profile, bankDetails: e.target.value })}
                      placeholder="Contoh: • BANK SMBC: 90130469806 a.n. FAKHRI SABILLA ARBY"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Tuliskan nomor rekening atau e-wallet per baris. Akan dicetak pada kotak "INFO DETAIL REKENING PEMBAYARAN" di Quotation & Invoice PDF.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-amber-400" />
                      Teks Footer Cetakan PDF
                    </label>
                    <button
                      type="button"
                      onClick={() => setProfile(p => ({ ...p, pdfFooterText: DEFAULT_COMPANY_PROFILE.pdfFooterText }))}
                      className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Footer
                    </button>
                  </div>
                  <div className="relative">
                    <textarea
                      rows={5}
                      value={profile.pdfFooterText || ''}
                      onChange={e => setProfile({ ...profile, pdfFooterText: e.target.value })}
                      placeholder="Contoh: @savz.ofc | @savz.custom | Your Solution For Every Custom Need"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500/50 text-xs"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Teks ini akan dicetak di bagian paling bawah pada setiap halaman cetakan PDF.
                  </p>
                </div>
              </div>

              {/* Live Header Preview Badge */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Pratinjau Header KOP Dokumen PDF Resmi
                  </span>
                  <span className="text-[10px] text-slate-500">Pratinjau KOP</span>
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
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between shrink-0">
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
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 transition shadow-lg shadow-amber-500/20 flex items-center gap-2 disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Menyimpan ke Cloud DB...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan ke Cloud Database</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
