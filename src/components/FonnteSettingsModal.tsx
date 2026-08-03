import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Check, ShieldCheck, Key, Send, AlertCircle, RefreshCw } from 'lucide-react';
import { getFonnteSettings, saveFonnteSettings, FonnteSettings, sendFonnteWA } from '../utils/fonnte';

interface FonnteSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FonnteSettingsModal: React.FC<FonnteSettingsModalProps> = ({ isOpen, onClose }) => {
  const [token, setToken] = useState('');
  const [autoSendClientProgress, setAutoSendClientProgress] = useState(true);
  const [autoSendVendorSPK, setAutoSendVendorSPK] = useState(true);
  
  const [testPhone, setTestPhone] = useState('');
  const [testStatus, setTestStatus] = useState<{ loading: boolean; success?: boolean; message?: string } | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const syncSettings = () => {
      const settings = getFonnteSettings();
      setToken(settings.token || '');
      setAutoSendClientProgress(settings.autoSendClientProgress ?? true);
      setAutoSendVendorSPK(settings.autoSendVendorSPK ?? true);
    };

    if (isOpen) {
      syncSettings();
      setSavedSuccess(false);
      setTestStatus(null);
    }

    const handleUpdated = (e: any) => {
      if (isOpen) {
        syncSettings();
      }
    };

    window.addEventListener('savz_fonnte_settings_updated', handleUpdated);
    return () => {
      window.removeEventListener('savz_fonnte_settings_updated', handleUpdated);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    const newSettings: FonnteSettings = {
      token: token.trim(),
      autoSendClientProgress,
      autoSendVendorSPK,
      autoVendorDailyReminder: false
    };
    saveFonnteSettings(newSettings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleTestSend = async () => {
    if (!token.trim()) {
      setTestStatus({ loading: false, success: false, message: 'Masukkan Token API Fonnte terlebih dahulu.' });
      return;
    }
    if (!testPhone.trim()) {
      setTestStatus({ loading: false, success: false, message: 'Masukkan nomor HP penerima pesan tes.' });
      return;
    }

    setTestStatus({ loading: true });
    const res = await sendFonnteWA({
      target: testPhone,
      message: '🧪 *TES KONEKSI WA FONNTE - SAVZ.OFC ERP*\n\nSelamat! Sistem ERP SAVZ.OFC telah terhubung dengan Fonnte WhatsApp Gateway API.'
    });

    setTestStatus({
      loading: false,
      success: res.success,
      message: res.message
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Pengaturan WhatsApp API (Fonnte)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Konfigurasi Token Fonnte untuk Otomatisasi WhatsApp ke Client & Vendor
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          
          {/* Fonnte Info Banner */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 text-xs text-emerald-300 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Gateway Official Fonnte (fonnte.com)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Sistem akan secara otomatis mengirim pesan WhatsApp pergerakan progress pengerjaan ke Client & pengiriman SPK ke Vendor secara otomatis via API Fonnte.
            </p>
          </div>

          {/* Token Input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Key className="w-4 h-4 text-amber-400" />
                Token API Fonnte (Device Token)
              </span>
              <a
                href="https://fonnte.com"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 hover:underline text-[11px]"
              >
                Dapatkan Token Fonnte →
              </a>
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Masukkan Token Fonnte (cth: aB12cD34eF56...)"
              className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 text-white rounded-xl px-3.5 py-2.5 text-xs font-mono tracking-wider focus:outline-none"
            />
            <p className="text-[11px] text-slate-500">
              Token ini aman disimpan secara lokal di browser Anda.
            </p>
          </div>

          {/* Checkboxes Automation */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wide">
              Otomatisasi Pesan WhatsApp
            </h3>

            <label className="flex items-start gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={autoSendClientProgress}
                onChange={(e) => setAutoSendClientProgress(e.target.checked)}
                className="mt-0.5 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 bg-slate-900 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-white block">Auto-Kirim Progress ke Client</span>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  Kirim WA ke nomor HP client ketika status project dipindahkan di Kanban Pengerjaan.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={autoSendVendorSPK}
                onChange={(e) => setAutoSendVendorSPK(e.target.checked)}
                className="mt-0.5 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 bg-slate-900 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-bold text-white block">Auto-Kirim SPK Baru ke Vendor</span>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  Kirim WA beserta link dokumen SPK ke nomor vendor saat SPK baru dibuat / dikirim.
                </span>
              </div>
            </label>
          </div>

          {/* Test Send Section */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-amber-400" />
              <span>Uji Coba Pengiriman Pesan (Test Connection)</span>
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="Nomor HP Tes (cth: 08123456789)"
                className="flex-1 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
              <button
                onClick={handleTestSend}
                disabled={testStatus?.loading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
              >
                {testStatus?.loading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Kirim Tes</span>
              </button>
            </div>

            {testStatus && !testStatus.loading && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                  testStatus.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {testStatus.success ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <span>{testStatus.message}</span>
              </div>
            )}
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <div>
            {savedSuccess && (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <Check className="w-4 h-4" /> Pengaturan Tersimpan!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-xs transition-colors"
            >
              Batal / Tutup
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-md transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Pengaturan</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
