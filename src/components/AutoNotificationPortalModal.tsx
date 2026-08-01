import React, { useState } from 'react';
import { X, Bot, Bell, ShieldCheck, CheckCircle2, AlertTriangle, Send, RefreshCw, Smartphone, Search, Filter, MessageSquare, Zap, PlayCircle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { 
  getFonnteSettings, 
  saveFonnteSettings, 
  sendVendorScheduleReminderWA,
  formatVendorH1ReminderWAMessage
} from '../utils/fonnte';
import { Vendor } from '../types';

interface AutoNotificationPortalModalProps {
  onClose: () => void;
  onOpenFonnteSettings?: () => void;
}

export const AutoNotificationPortalModal: React.FC<AutoNotificationPortalModalProps> = ({
  onClose,
  onOpenFonnteSettings
}) => {
  const { vendors, updateVendor, spks, projects } = useERP();
  const [fonnteConfig, setFonnteConfig] = useState(getFonnteSettings());
  const [searchQuery, setSearchQuery] = useState('');
  const [vendorTypeFilter, setVendorTypeFilter] = useState('all');
  const [isProcessingBroadcast, setIsProcessingBroadcast] = useState(false);
  const [broadcastLogs, setBroadcastLogs] = useState<Array<{ vendorName: string; status: 'SUCCESS' | 'SKIPPED' | 'FAILED'; message: string; spkCount: number }>>([]);
  const [previewVendor, setPreviewVendor] = useState<Vendor | null>(null);

  // Toggle global settings
  const handleToggleGlobalClientAuto = (val: boolean) => {
    const updated = { ...fonnteConfig, autoSendClientProgress: val };
    setFonnteConfig(updated);
    saveFonnteSettings(updated);
  };

  const handleToggleGlobalVendorAuto = (val: boolean) => {
    const updated = { ...fonnteConfig, autoVendorDailyReminder: val };
    setFonnteConfig(updated);
    saveFonnteSettings(updated);
  };

  // Toggle vendor individual auto notification status
  const handleToggleVendorAutoNotify = (vendor: Vendor, enabled: boolean) => {
    updateVendor(vendor.id, {
      autoNotificationEnabled: enabled
    });

    // Also sync local fonnte settings map for redundancy
    const currentMap = fonnteConfig.vendorAutoNotifyMap || {};
    const updatedMap = { ...currentMap, [vendor.id]: enabled };
    const updatedSettings = { ...fonnteConfig, vendorAutoNotifyMap: updatedMap };
    setFonnteConfig(updatedSettings);
    saveFonnteSettings(updatedSettings);
  };

  // Bulk enable/disable all vendors
  const handleSetAllVendors = (enabled: boolean) => {
    vendors.forEach(v => {
      updateVendor(v.id, { autoNotificationEnabled: enabled });
    });
  };

  // Filter vendors list
  const filteredVendors = vendors.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          v.phone.includes(searchQuery) || 
                          v.address.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = vendorTypeFilter === 'all' || v.type === vendorTypeFilter;
    return matchesSearch && matchesType;
  });

  // Calculate active SPKs per vendor
  const getVendorActiveSpks = (vendorName: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return spks.filter(s => s.vendorName.trim().toLowerCase() === vendorName.trim().toLowerCase() && s.status !== 'Completed')
      .map(s => {
        let daysRemaining = 99;
        if (s.deadline) {
          const dDate = new Date(s.deadline);
          dDate.setHours(0, 0, 0, 0);
          const diffTime = dDate.getTime() - today.getTime();
          daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }
        return {
          spkNo: s.spkNo,
          projectName: s.projectName,
          deadline: s.deadline || 'Tanpa Deadline',
          status: s.status,
          daysRemaining,
          notes: s.notes
        };
      });
  };

  // Execute Dispatch H-1 / Daily Reminders for ALL active ON vendors
  const handleRunDailyBroadcast = async (onlyH1: boolean = false) => {
    const token = fonnteConfig.token?.trim();
    if (!token) {
      alert('Token API Fonnte belum dimasukkan! Silakan klik "Pengaturan WA / Token" untuk mengisi token API Fonnte.');
      if (onOpenFonnteSettings) onOpenFonnteSettings();
      return;
    }

    const actionTitle = onlyH1 ? 'Auto Reminder H-1 Deadline' : 'Daily Schedule Matriks';
    if (!window.confirm(`Jalankan ${actionTitle} ke semua Vendor yang berstatus Auto-WA = ON?`)) return;

    setIsProcessingBroadcast(true);
    setBroadcastLogs([]);
    const logs: typeof broadcastLogs = [];

    for (const vendor of vendors) {
      const isVendorOn = vendor.autoNotificationEnabled !== false; // Default true if undefined
      const vendorSpks = getVendorActiveSpks(vendor.name);

      if (!isVendorOn) {
        logs.push({
          vendorName: vendor.name,
          status: 'SKIPPED',
          message: 'Dilewati: Status Auto-WA vendor di-set OFF',
          spkCount: vendorSpks.length
        });
        continue;
      }

      // If only H-1 requested, filter spks with daysRemaining <= 1
      let spksToRemind = vendorSpks;
      if (onlyH1) {
        spksToRemind = vendorSpks.filter(s => s.daysRemaining <= 1);
      }

      if (spksToRemind.length === 0) {
        logs.push({
          vendorName: vendor.name,
          status: 'SKIPPED',
          message: onlyH1 ? 'Dilewati: Tidak ada SPK deadline H-1 / Overdue' : 'Dilewati: Tidak ada SPK aktif saat ini',
          spkCount: 0
        });
        continue;
      }

      // Send WA
      try {
        const res = await sendVendorScheduleReminderWA(
          vendor.name,
          vendor.type,
          vendor.phone,
          spksToRemind
        );

        if (res.success) {
          logs.push({
            vendorName: vendor.name,
            status: 'SUCCESS',
            message: `Terikirim WA Fonnte (${spksToRemind.length} SPK)`,
            spkCount: spksToRemind.length
          });
        } else {
          logs.push({
            vendorName: vendor.name,
            status: 'FAILED',
            message: `Gagal: ${res.message}`,
            spkCount: spksToRemind.length
          });
        }
      } catch (err: any) {
        logs.push({
          vendorName: vendor.name,
          status: 'FAILED',
          message: `Error: ${err?.message || 'Gagal koneksi WA'}`,
          spkCount: spksToRemind.length
        });
      }
    }

    setBroadcastLogs(logs);
    setIsProcessingBroadcast(false);
  };

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Bot className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Portal Konfigurasi Auto Chat & Daily Reminder WA</span>
                <span className="text-[10px] font-mono uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                  Pro Engine
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Atur switch otomatis untuk Vendor & Client. Vendor yang OFF tidak akan terganggu pesan WA otomatis.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">

          {/* Fonnte API Key Banner & Status */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-inner">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${fonnteConfig.token ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-rose-500 shadow-[0_0_10px_#f43f5e]'}`} />
              <div>
                <span className="text-xs font-bold text-slate-300 block">
                  Status API Fonnte Gateway: {fonnteConfig.token ? 'TERHUBUNG (SIAP DISPATCH)' : 'TOKEN BELUM DIISI'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {fonnteConfig.token ? `Token API tersimpan (${fonnteConfig.token.substring(0, 6)}...` : 'Silakan atur token Fonnte untuk mengaktifkan pengiriman WA otomatis.'}
                </span>
              </div>
            </div>

            {onOpenFonnteSettings && (
              <button
                type="button"
                onClick={onOpenFonnteSettings}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold transition-colors shrink-0"
              >
                ⚙️ Pengaturan Token WA Fonnte
              </button>
            )}
          </div>

          {/* Global Master Switches Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Master Switch 1: Auto Chat Client on Kanban Move */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-200">Auto Chat Progress Client (Kanban)</h3>
                    <p className="text-[10px] text-slate-400">Kirim WA otomatis ke Client saat pesanan dipindah stage</p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fonnteConfig.autoSendClientProgress}
                    onChange={(e) => handleToggleGlobalClientAuto(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="font-semibold text-emerald-400">Status: {fonnteConfig.autoSendClientProgress ? 'AKTIF (ON)' : 'NON-AKTIF (OFF)'}</span>
                <p className="text-[10 text-slate-500 mt-0.5">
                  Setiap kali pesanan digeser di Kanban, WhatsApp update progress & link tracking publik langsung terkirim ke customer.
                </p>
              </div>
            </div>

            {/* Master Switch 2: Auto Daily Vendor Schedule & H-1 Reminders */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-200">Auto Daily Vendor Schedule & H-1</h3>
                    <p className="text-[10px] text-slate-400">Pemicu otomatis reminder matriks kerja vendor</p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fonnteConfig.autoVendorDailyReminder}
                    onChange={(e) => handleToggleGlobalVendorAuto(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="font-semibold text-amber-400">Status: {fonnteConfig.autoVendorDailyReminder ? 'AKTIF (ON)' : 'NON-AKTIF (OFF)'}</span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Mengaktifkan engine pengiriman reminder jadwal harian & deadline H-1 untuk vendor yang statusnya ON.
                </p>
              </div>
            </div>

          </div>

          {/* Quick Action Dispatcher Buttons */}
          <div className="p-4 bg-slate-950 border border-amber-500/20 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <PlayCircle className="w-4 h-4 text-amber-400" />
                  <span>Satu-Klik Dispatcher / Kirim Broadcast Sekarang</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Secara otomatis memfilter vendor yang berstatus <strong className="text-emerald-400">ON</strong> & mengabaikan vendor yang <strong className="text-rose-400">OFF</strong>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={isProcessingBroadcast}
                onClick={() => handleRunDailyBroadcast(true)}
                className="py-3 px-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-amber-400" />
                <span>🚨 Broadcast H-1 Deadline Vendor (Status ON)</span>
              </button>

              <button
                type="button"
                disabled={isProcessingBroadcast}
                onClick={() => handleRunDailyBroadcast(false)}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-slate-400 ${isProcessingBroadcast ? 'animate-spin' : ''}`} />
                <span>📅 Broadcast Daily Schedule Full Matriks</span>
              </button>
            </div>

            {/* Broadcast Logs output if any */}
            {broadcastLogs.length > 0 && (
              <div className="mt-4 p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <h4 className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <span>Log Hasil Broadcast Terakhir ({broadcastLogs.length} Vendor):</span>
                </h4>
                <div className="max-h-36 overflow-y-auto space-y-1.5 text-[11px] font-mono">
                  {broadcastLogs.map((log, lIdx) => (
                    <div key={lIdx} className="flex items-center justify-between p-1.5 rounded bg-slate-950 border border-slate-800">
                      <span className="font-semibold text-slate-200">{log.vendorName}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        log.status === 'SKIPPED' ? 'bg-slate-800 text-slate-400 border border-slate-700' :
                        'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        {log.status}: {log.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Vendor Notification Matrix Table */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Matriks Switch Auto Notification Per-Vendor</span>
                  <span className="text-xs text-slate-400 font-normal">({vendors.length} Total Vendor)</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ubah toggle ke <strong className="text-rose-400">OFF</strong> jika vendor tidak ingin dikirimi pesan WA harian/reminder.
                </p>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleSetAllVendors(true)}
                  className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[11px] font-bold hover:bg-emerald-500/20 transition-colors"
                >
                  Set Semua ON
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllVendors(false)}
                  className="px-2.5 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-[11px] font-bold hover:bg-rose-500/20 transition-colors"
                >
                  Set Semua OFF
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Cari vendor / no HP..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <select
                value={vendorTypeFilter}
                onChange={(e) => setVendorTypeFilter(e.target.value)}
                className="w-full sm:w-44 py-2 px-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none"
              >
                <option value="all">Semua Divisi</option>
                <option value="Jahit">Jahit</option>
                <option value="Bordir">Bordir</option>
                <option value="Sablon">Sablon</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            {/* Vendor List Table */}
            <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold">
                  <tr>
                    <th className="py-3 px-4">Nama Vendor</th>
                    <th className="py-3 px-4">Divisi</th>
                    <th className="py-3 px-4">No. WhatsApp</th>
                    <th className="py-3 px-4 text-center">SPK Aktif</th>
                    <th className="py-3 px-4 text-center">Auto WA Reminder</th>
                    <th className="py-3 px-4 text-right">Pratinjau Pesan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Tidak ada vendor yang cocok dengan kriteria pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((vendor) => {
                      const isAutoOn = vendor.autoNotificationEnabled !== false; // Default ON
                      const activeSpks = getVendorActiveSpks(vendor.name);

                      return (
                        <tr key={vendor.id} className="hover:bg-slate-900/50 transition-colors">
                          <td className="py-3 px-4 font-bold text-white">
                            {vendor.name}
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              vendor.type === 'Jahit' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                              vendor.type === 'Bordir' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                              vendor.type === 'Sablon' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                              'bg-slate-800 text-slate-300 border-slate-700'
                            }`}>
                              {vendor.type}
                            </span>
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-300 flex items-center gap-1.5">
                            <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                            <span>{vendor.phone || '-'}</span>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              activeSpks.length > 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-500'
                            }`}>
                              {activeSpks.length} SPK
                            </span>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleVendorAutoNotify(vendor, !isAutoOn)}
                              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 mx-auto border ${
                                isAutoOn 
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30' 
                                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full ${isAutoOn ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                              <span>{isAutoOn ? 'ON (Auto WA)' : 'OFF (Mute)'}</span>
                            </button>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setPreviewVendor(vendor)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ml-auto"
                            >
                              <MessageSquare className="w-3 h-3 text-amber-400" />
                              <span>Intip Pesan</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Pesan otomatis menggunakan gateway Fonnte API & wa.me fallback.
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-colors"
          >
            Tutup Portal
          </button>
        </div>

      </div>

      {/* Preview Message Modal */}
      {previewVendor && (
        <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Pratinjau Pesan WA - {previewVendor.name}</h3>
              </div>
              <button
                onClick={() => setPreviewVendor(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-[11px] text-emerald-400 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
              {formatVendorH1ReminderWAMessage(
                previewVendor.name,
                previewVendor.type,
                getVendorActiveSpks(previewVendor.name)
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewVendor(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
