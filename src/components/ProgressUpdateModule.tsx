import React, { useState } from 'react';
import { 
  MessageSquare, 
  Send, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Settings, 
  Key, 
  RefreshCw, 
  User, 
  Phone, 
  Calendar, 
  FileText, 
  ClipboardList, 
  Check, 
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Project, SPK } from '../types';
import { 
  getFonnteSettings, 
  saveFonnteSettings, 
  sendClientProgressWA, 
  sendVendorSPKWA, 
  sendFonnteWA,
  FonnteSettings,
  openWhatsAppFallback 
} from '../utils/fonnte';

export const ProgressUpdateModule: React.FC = () => {
  const { projects, kanbanStages, spks, vendors } = useERP();

  const [activeTab, setActiveTab] = useState<'client_progress' | 'vendor_spk'>('client_progress');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStageId, setSelectedStageId] = useState<string>('all');

  // Per-project custom notes state map
  const [projectNotes, setProjectNotes] = useState<{ [projectId: string]: string }>({});
  const [projectPhoneOverrides, setProjectPhoneOverrides] = useState<{ [projectId: string]: string }>({});
  const [sendingStatus, setSendingStatus] = useState<{ [id: string]: { loading: boolean; success?: boolean; message?: string } }>({});

  // Fonnte Settings Drawer/Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState(() => getFonnteSettings().token || '');
  const [testPhone, setTestPhone] = useState('');
  const [testStatus, setTestStatus] = useState<{ loading: boolean; success?: boolean; message?: string } | null>(null);
  const [settingsSavedAlert, setSettingsSavedAlert] = useState(false);

  const fonnteSettings = getFonnteSettings();
  const isTokenConfigured = Boolean(fonnteSettings.token && fonnteSettings.token.trim().length > 0);

  // Filter Projects
  const filteredProjects = projects.filter(p => {
    const matchesSearch = 
      p.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.customerPhone && p.customerPhone.includes(searchQuery));

    const matchesStage = selectedStageId === 'all' || p.kanbanStageId === selectedStageId;

    return matchesSearch && matchesStage;
  });

  // Filter SPKs
  const filteredSPKs = spks.filter(s => 
    s.spkNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.vendorName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNoteChange = (projectId: string, note: string) => {
    setProjectNotes(prev => ({ ...prev, [projectId]: note }));
  };

  const handlePhoneChange = (projectId: string, phone: string) => {
    setProjectPhoneOverrides(prev => ({ ...prev, [projectId]: phone }));
  };

  const handleSendClientWA = async (proj: Project) => {
    const currentStage = kanbanStages.find(s => s.id === proj.kanbanStageId);
    const stageName = currentStage?.name || 'In Production';
    const note = projectNotes[proj.id] || '';
    const phone = projectPhoneOverrides[proj.id] || proj.customerPhone || '';

    if (!phone.trim()) {
      alert('Nomor WhatsApp pelanggan belum diisi.');
      return;
    }

    setSendingStatus(prev => ({ ...prev, [proj.id]: { loading: true } }));

    const res = await sendClientProgressWA(
      {
        projectName: proj.projectName,
        customerName: proj.customerName,
        customerPhone: phone,
        deadline: proj.deadline
      },
      stageName,
      note
    );

    setSendingStatus(prev => ({
      ...prev,
      [proj.id]: {
        loading: false,
        success: res.success,
        message: res.message
      }
    }));
  };

  const handleSendVendorWA = async (spk: SPK) => {
    const targetVendor = vendors.find(v => v.id === spk.vendorId);
    const phone = projectPhoneOverrides[spk.id] || targetVendor?.phone || '';
    const customNote = projectNotes[spk.id] || spk.notes || '';

    if (!phone.trim()) {
      alert(`Nomor WA vendor ${spk.vendorName} belum diisi.`);
      return;
    }

    setSendingStatus(prev => ({ ...prev, [spk.id]: { loading: true } }));

    const res = await sendVendorSPKWA(
      {
        spkNo: spk.spkNo,
        projectName: spk.projectName,
        vendorName: spk.vendorName,
        vendorType: spk.vendorType,
        deadline: spk.deadline,
        notes: customNote,
        pdfUrl: spk.pdfUrl
      },
      phone
    );

    setSendingStatus(prev => ({
      ...prev,
      [spk.id]: {
        loading: false,
        success: res.success,
        message: res.message
      }
    }));
  };

  const handleSaveToken = () => {
    saveFonnteSettings({
      ...fonnteSettings,
      token: tokenInput.trim()
    });
    setSettingsSavedAlert(true);
    setTimeout(() => setSettingsSavedAlert(false), 3000);
  };

  const handleTestSendFonnte = async () => {
    if (!tokenInput.trim()) {
      setTestStatus({ loading: false, success: false, message: 'Masukkan Token API Fonnte.' });
      return;
    }
    if (!testPhone.trim()) {
      setTestStatus({ loading: false, success: false, message: 'Masukkan nomor HP penerima tes.' });
      return;
    }

    setTestStatus({ loading: true });
    const res = await sendFonnteWA({
      target: testPhone,
      message: '🧪 *TES KONEKSI WA FONNTE - SAVZ.OFC ERP*\n\nSelamat! Fonnte WhatsApp Gateway API telah terhubung dengan sempurna.'
    });

    setTestStatus({
      loading: false,
      success: res.success,
      message: res.message
    });
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              Update Progress & Broadcast WA Fonnte
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Kirim update status produksi jadwal kanban ke pelanggan & instruksi SPK ke vendor dengan catatan kustom.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Fonnte API Status Badge */}
          <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
            isTokenConfigured
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isTokenConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            <span>{isTokenConfigured ? 'Fonnte WA Ready' : 'Token Belum Set'}</span>
          </div>

          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-2 transition-colors ml-auto md:ml-0 shrink-0"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Pengaturan API Fonnte</span>
          </button>
        </div>
      </div>

      {/* Fonnte Configuration Drawer / Expandable Panel */}
      {isSettingsOpen && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-400" />
              <span>Konfigurasi API Token Fonnte (Gateway Official)</span>
            </h3>
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="text-slate-400 hover:text-white text-xs font-semibold px-2 py-1 rounded bg-slate-800"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                Token API Fonnte (Device Token)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Masukkan Token Fonnte..."
                  className="flex-1 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-mono focus:border-amber-500 focus:outline-none"
                />
                <button
                  onClick={handleSaveToken}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1 shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Dapatkan token perangkat WA gratis / premium di <a href="https://fonnte.com" target="_blank" rel="noreferrer" className="text-emerald-400 underline">fonnte.com</a>.
              </p>
              {settingsSavedAlert && (
                <p className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Token Fonnte Berhasil Disimpan!
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                Uji Coba Pengiriman Pesan Tes
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="Nomor HP Tes (0812...)"
                  className="flex-1 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none"
                />
                <button
                  onClick={handleTestSendFonnte}
                  disabled={testStatus?.loading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  {testStatus?.loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Kirim Tes</span>
                </button>
              </div>
              {testStatus && !testStatus.loading && (
                <p className={`text-xs mt-1 ${testStatus.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {testStatus.message}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs (Client Progress Order vs Vendor SPK) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 p-2 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('client_progress')}
            className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'client_progress'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Progress Order Pelanggan ({projects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('vendor_spk')}
            className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'vendor_spk'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Surat SPK Vendor ({spks.length})</span>
          </button>
        </div>

        {/* Search & Stage Filter Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama project, client, HP..."
              className="w-full bg-slate-950 border border-slate-800 text-white pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          {activeTab === 'client_progress' && (
            <div className="relative">
              <select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500"
              >
                <option value="all">Semua Stage Workflow</option>
                {kanbanStages.map(stage => (
                  <option key={stage.id} value={stage.id}>
                    Stage: {stage.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: CLIENT PROGRESS ORDERS (FROM KANBAN JADWAL PRODUKSI) */}
      {activeTab === 'client_progress' && (
        <div className="space-y-4">
          {filteredProjects.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <MessageSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-300">Tidak ada project produksi ditemukan.</p>
              <p className="text-xs text-slate-500 mt-1">
                Coba sesuaikan kata kunci pencarian atau filter stage.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredProjects.map((proj) => {
                const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
                const currentNote = projectNotes[proj.id] || '';
                const currentPhone = projectPhoneOverrides[proj.id] ?? (proj.customerPhone || '');
                const statusInfo = sendingStatus[proj.id];

                // Formatted preview text
                const previewMsg = `*UPDATE PROGRESS PESANAN - SAVZ.OFC*\n\nHalo Kak *${proj.customerName || 'Pelanggan'}* 👋\n\n📌 *Project:* ${proj.projectName}\n📊 *Status Saat Ini:* *${stageObj?.name || 'Proses Produksi'}*\n📅 *Target Deadline:* ${proj.deadline || 'Sesuai Jadwal'}\n${currentNote ? `📝 *Catatan:* ${currentNote}\n` : ''}\nTim produksi kami sedang mengerjakan order Anda. Terima kasih! 🙏`;

                return (
                  <div 
                    key={proj.id} 
                    className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-4 transition-all"
                  >
                    {/* Header Card */}
                    <div className="space-y-2 border-b border-slate-800/80 pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            {proj.projectNo || 'ORDER'}
                          </span>
                          <h3 className="text-base font-bold text-white mt-1">
                            {proj.projectName}
                          </h3>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30 inline-block">
                            {stageObj?.name || 'Workflow Stage'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 pt-1">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate font-semibold">{proj.customerName}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Deadline: <strong className="text-amber-300">{proj.deadline || '-'}</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Phone & Custom Notes Section */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-emerald-400" />
                            Nomor WhatsApp Pelanggan
                          </span>
                        </label>
                        <input
                          type="text"
                          value={currentPhone}
                          onChange={(e) => handlePhoneChange(proj.id, e.target.value)}
                          placeholder="Masukkan No HP WA (cth: 08123456789)"
                          className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-amber-400" />
                          Catatan Tambahan Progress (Kustom)
                        </label>
                        <textarea
                          rows={2}
                          value={currentNote}
                          onChange={(e) => handleNoteChange(proj.id, e.target.value)}
                          placeholder="Contoh: Bahan kain sudah dipotong, hari ini masuk proses jahit utama..."
                          className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none resize-none"
                        />
                      </div>

                      {/* Live Preview Accordion/Box */}
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 space-y-1">
                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Preview Pesan WhatsApp</span>
                          <Sparkles className="w-3 h-3 text-amber-400" />
                        </div>
                        <p className="whitespace-pre-line text-slate-400 leading-relaxed text-[10.5px]">
                          {previewMsg}
                        </p>
                      </div>
                    </div>

                    {/* Send Actions */}
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSendClientWA(proj)}
                          disabled={statusInfo?.loading}
                          className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
                        >
                          {statusInfo?.loading ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4 text-amber-300" />
                          )}
                          <span>Kirim Progress WA via Fonnte</span>
                        </button>

                        <button
                          onClick={() => openWhatsAppFallback(currentPhone, previewMsg)}
                          className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shrink-0"
                          title="Buka Langsung di WhatsApp Web / App"
                        >
                          <ExternalLink className="w-4 h-4 text-emerald-400" />
                          <span className="hidden sm:inline">WA Direct</span>
                        </button>
                      </div>

                      {statusInfo && !statusInfo.loading && (
                        <div className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                          statusInfo.success
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}>
                          {statusInfo.success ? (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <span>{statusInfo.message}</span>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SPK VENDOR UPDATE */}
      {activeTab === 'vendor_spk' && (
        <div className="space-y-4">
          {filteredSPKs.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <ClipboardList className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-300">Tidak ada SPK vendor ditemukan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredSPKs.map((spk) => {
                const targetVendor = vendors.find(v => v.id === spk.vendorId);
                const currentPhone = projectPhoneOverrides[spk.id] ?? (targetVendor?.phone || '');
                const currentNote = projectNotes[spk.id] ?? (spk.notes || '');
                const statusInfo = sendingStatus[spk.id];

                return (
                  <div 
                    key={spk.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2 border-b border-slate-800 pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {spk.spkNo}
                          </span>
                          <h3 className="text-base font-bold text-white mt-1">
                            {spk.projectName}
                          </h3>
                        </div>

                        <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/30">
                          {spk.vendorName}
                        </span>
                      </div>

                      <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Status SPK: <strong className="text-slate-200">{spk.status}</strong></span>
                        <span>Deadline: <strong className="text-amber-300">{spk.deadline}</strong></span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                          Nomor WhatsApp Vendor
                        </label>
                        <input
                          type="text"
                          value={currentPhone}
                          onChange={(e) => handlePhoneChange(spk.id, e.target.value)}
                          placeholder="Masukkan No HP WA Vendor..."
                          className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                          Catatan / Instruksi SPK Kustom
                        </label>
                        <textarea
                          rows={2}
                          value={currentNote}
                          onChange={(e) => handleNoteChange(spk.id, e.target.value)}
                          placeholder="Isi instruksi pengerjaan vendor..."
                          className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none resize-none"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <button
                        onClick={() => handleSendVendorWA(spk)}
                        disabled={statusInfo?.loading}
                        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      >
                        {statusInfo?.loading ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4 text-amber-300" />
                        )}
                        <span>Kirim Dokumen SPK WA via Fonnte</span>
                      </button>

                      {statusInfo && !statusInfo.loading && (
                        <div className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                          statusInfo.success
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}>
                          {statusInfo.success ? (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <span>{statusInfo.message}</span>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
