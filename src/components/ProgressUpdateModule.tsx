import React, { useState, useEffect } from 'react';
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
  ExternalLink,
  Table,
  LayoutGrid,
  UserCheck,
  CheckCheck,
  Truck,
  ArrowRight,
  Eye,
  Building2,
  X,
  ChevronRight,
  Pencil,
  Save,
  Plus,
  MapPin,
  Share2,
  Copy,
  Camera,
  Image,
  Trash2,
  Bot
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Project, SPK, ProgressLog } from '../types';
import { AutoNotificationPortalModal } from './AutoNotificationPortalModal';
import { 
  getFonnteSettings, 
  saveFonnteSettings, 
  sendClientProgressWA, 
  sendVendorSPKWA, 
  sendFonnteWA,
  openWhatsAppFallback,
  formatClientProgressWAMessage
} from '../utils/fonnte';
import { compressBase64Image } from '../utils/imageCompressor';

interface FollowUpRecord {
  lastFollowUpAt?: string;
  lastFollowUpNote?: string;
  lastFollowUpBy?: string;
  phoneOverride?: string;
}

export const ProgressUpdateModule: React.FC = () => {
  const { projects, kanbanStages, spks, vendors, updateProject, updateVendor, userRole } = useERP();

  const [activeTab, setActiveTab] = useState<'client_progress' | 'vendor_spk'>('client_progress');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStageId, setSelectedStageId] = useState<string>('all');
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'unfollowed_today' | 'followed_today'>('all');

  // Follow-up history persistent state
  const [followUpRecords, setFollowUpRecords] = useState<{ [id: string]: FollowUpRecord }>(() => {
    try {
      const saved = localStorage.getItem('savz_erp_followup_history');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Tracking Timeline Logs persistent state (J&T Express Style)
  const [trackingLogsMap, setTrackingLogsMap] = useState<{ [id: string]: ProgressLog[] }>(() => {
    try {
      const saved = localStorage.getItem('savz_erp_tracking_timeline_logs');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Inline Direct Phone Edit state
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState<string>('');
  const [phoneSaveSuccessMsg, setPhoneSaveSuccessMsg] = useState<string | null>(null);

  // Modal 1: Quick WA Follow-Up Modal
  const [selectedProjectForModal, setSelectedProjectForModal] = useState<Project | null>(null);
  const [selectedSPKForModal, setSelectedSPKForModal] = useState<SPK | null>(null);
  const [modalNote, setModalNote] = useState('');
  const [modalPhone, setModalPhone] = useState('');
  const [modalAttachedPhotos, setModalAttachedPhotos] = useState<string[]>([]);

  // Modal 2: Cek Resi & Timeline History Progress Modal
  const [selectedTrackingProject, setSelectedTrackingProject] = useState<Project | null>(null);
  const [newLogTitle, setNewLogTitle] = useState('Terkirim');
  const [newLogLocation, setNewLogLocation] = useState('Workshop Bandung');
  const [newLogMessage, setNewLogMessage] = useState('');

  // Portal Auto Notif Modal state
  const [isAutoNotifPortalOpen, setIsAutoNotifPortalOpen] = useState(false);

  // Sending status indicator
  const [sendingStatus, setSendingStatus] = useState<{ [id: string]: { loading: boolean; success?: boolean; message?: string } }>({});

  // Fonnte Settings Drawer/Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState(() => getFonnteSettings().token || '');
  const [testPhone, setTestPhone] = useState('');
  const [testStatus, setTestStatus] = useState<{ loading: boolean; success?: boolean; message?: string } | null>(null);
  const [settingsSavedAlert, setSettingsSavedAlert] = useState(false);

  const fonnteSettings = getFonnteSettings();
  const isTokenConfigured = Boolean(fonnteSettings.token && fonnteSettings.token.trim().length > 0);

  // Sync follow-up history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('savz_erp_followup_history', JSON.stringify(followUpRecords));
    } catch (e) {
      console.error('Error saving follow-up history:', e);
    }
  }, [followUpRecords]);

  // Sync tracking timeline logs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('savz_erp_tracking_timeline_logs', JSON.stringify(trackingLogsMap));
    } catch (e) {
      console.error('Error saving tracking logs map:', e);
    }
  }, [trackingLogsMap]);

  // Helper date checker
  const isToday = (dateIsoString?: string): boolean => {
    if (!dateIsoString) return false;
    const todayStr = new Date().toISOString().split('T')[0];
    return dateIsoString.startsWith(todayStr);
  };

  const formatTimestamp = (dateIsoString?: string): string => {
    if (!dateIsoString) return 'Belum pernah';
    const d = new Date(dateIsoString);
    if (isNaN(d.getTime())) return dateIsoString;

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    const dayName = days[d.getDay()];
    const day = String(d.getDate()).padStart(2, '0');
    const monthName = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');

    return `${dayName}, ${day} ${monthName} ${year} | ${hours}:${mins}`;
  };

  // Helper: Get or Initialize J&T-style tracking timeline logs for a project
  const getProjectTimelineLogs = (proj: Project): ProgressLog[] => {
    if (trackingLogsMap[proj.id] && trackingLogsMap[proj.id].length > 0) {
      return trackingLogsMap[proj.id];
    }

    if (proj.progressLogs && proj.progressLogs.length > 0) {
      return proj.progressLogs;
    }

    // Default initial tracking timeline entries (Simulating J&T Express tracking history style)
    const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
    const dateStr = proj.date || new Date().toISOString();
    const projectNo = proj.projectNo || proj.quotationNo || `PRJ-${proj.id.slice(0, 6).toUpperCase()}`;

    const defaultLogs: ProgressLog[] = [
      {
        id: `log-init-1`,
        timestamp: dateStr,
        title: 'Order Diterima & SPK Terbit',
        status: 'DELIVERED',
        locationOrDept: 'ADMIN CS & SALES DEPT',
        message: `Order ${proj.projectName} telah dikonfirmasi CS (${proj.salesRep || 'Admin CS'}). DP Lunas & masuk antrian produksi.`,
        createdBy: proj.salesRep || 'Admin CS',
        trackingNo: projectNo
      },
      {
        id: `log-init-2`,
        timestamp: new Date(new Date(dateStr).getTime() + 86400000).toISOString(),
        title: 'Proses Kain & Pemotongan',
        status: 'IN_PRODUCTION',
        locationOrDept: 'WORKSHOP - DEPT CUTTING',
        message: 'Bahan kain utama telah siap dan masuk meja potong pola sesuai lembar spesifikasi.',
        createdBy: 'Tim Potong'
      },
      {
        id: `log-init-3`,
        timestamp: new Date().toISOString(),
        title: stageObj?.name ? `Tahap Produksi: ${stageObj.name}` : 'Proses Produksi Berlangsung',
        status: 'IN_PRODUCTION',
        locationOrDept: 'WORKSHOP - PRODUCTION DEPT',
        message: `Pesanan saat ini berada di stage ${stageObj?.name || 'In Production'}. Estimasi deadline: ${proj.deadline || 'Sesuai Jadwal'}.`,
        createdBy: 'Supervisor Produksi'
      }
    ];

    return defaultLogs;
  };

  // Inline Direct Phone Save Handler
  const handleSaveInlinePhone = (targetId: string, isProject: boolean) => {
    if (!editingPhoneValue.trim()) {
      alert('Masukkan nomor HP yang valid.');
      return;
    }

    const cleanPhone = editingPhoneValue.trim();

    if (isProject) {
      updateProject(targetId, { customerPhone: cleanPhone });
    } else {
      const spkObj = spks.find(s => s.id === targetId);
      if (spkObj && spkObj.vendorId) {
        updateVendor(spkObj.vendorId, { phone: cleanPhone });
      }
    }

    // Save override to local state as well
    setFollowUpRecords(prev => ({
      ...prev,
      [targetId]: {
        ...prev[targetId],
        phoneOverride: cleanPhone
      }
    }));

    setEditingPhoneId(null);
    setPhoneSaveSuccessMsg(`Nomor HP berhasil disimpan: ${cleanPhone}`);
    setTimeout(() => setPhoneSaveSuccessMsg(null), 3000);
  };

  // Add new J&T Style timeline log entry
  const handleAddTimelineLog = (projId: string, titleInput?: string, locationInput?: string, messageInput?: string) => {
    const proj = projects.find(p => p.id === projId);
    const currentLogs = proj ? getProjectTimelineLogs(proj) : (trackingLogsMap[projId] || []);

    const newEntry: ProgressLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      title: titleInput || newLogTitle || 'Update Progress',
      status: 'IN_PRODUCTION',
      locationOrDept: locationInput || newLogLocation || 'Workshop Konveksi',
      message: messageInput || newLogMessage || 'Perkembangan produksi berjalan lancar.',
      createdBy: 'Admin CS',
      trackingNo: proj?.projectNo || proj?.quotationNo
    };

    const updatedLogs = [newEntry, ...currentLogs];

    setTrackingLogsMap(prev => ({
      ...prev,
      [projId]: updatedLogs
    }));

    // Update in project context too
    if (proj) {
      updateProject(proj.id, { progressLogs: updatedLogs });
    }

    // Reset inputs
    setNewLogMessage('');
  };

  // Filter Projects
  const filteredProjects = projects.filter(p => {
    const record = followUpRecords[p.id];
    const phone = record?.phoneOverride || p.customerPhone || '';

    const matchesSearch = 
      p.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.salesRep && p.salesRep.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.projectNo && p.projectNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      phone.includes(searchQuery);

    const matchesStage = selectedStageId === 'all' || p.kanbanStageId === selectedStageId;
    const followedToday = isToday(record?.lastFollowUpAt);

    let matchesFollowUp = true;
    if (followUpFilter === 'unfollowed_today') {
      matchesFollowUp = !followedToday;
    } else if (followUpFilter === 'followed_today') {
      matchesFollowUp = followedToday;
    }

    return matchesSearch && matchesStage && matchesFollowUp;
  });

  // Filter SPKs
  const filteredSPKs = spks.filter(s => {
    const record = followUpRecords[s.id];
    const targetVendor = vendors.find(v => v.id === s.vendorId);
    const phone = record?.phoneOverride || targetVendor?.phone || '';

    const matchesSearch = 
      s.spkNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phone.includes(searchQuery);

    const followedToday = isToday(record?.lastFollowUpAt);

    let matchesFollowUp = true;
    if (followUpFilter === 'unfollowed_today') {
      matchesFollowUp = !followedToday;
    } else if (followUpFilter === 'followed_today') {
      matchesFollowUp = followedToday;
    }

    return matchesSearch && matchesFollowUp;
  });

  // Stats Counters
  const totalProjectsInProd = projects.length;
  const followedTodayCount = projects.filter(p => isToday(followUpRecords[p.id]?.lastFollowUpAt)).length;
  const unfollowedTodayCount = totalProjectsInProd - followedTodayCount;
  const spkSentCount = spks.filter(s => isToday(followUpRecords[s.id]?.lastFollowUpAt)).length;

  // Modal Handlers
  const openProjectModal = (proj: Project) => {
    setSelectedProjectForModal(proj);
    const existingRecord = followUpRecords[proj.id];
    setModalNote(existingRecord?.lastFollowUpNote || '');
    setModalPhone(existingRecord?.phoneOverride || proj.customerPhone || '');
    setModalAttachedPhotos([]);
  };

  const closeProjectModal = () => {
    setSelectedProjectForModal(null);
    setModalNote('');
    setModalPhone('');
    setModalAttachedPhotos([]);
  };

  const openSPKModal = (spk: SPK) => {
    const targetVendor = vendors.find(v => v.id === spk.vendorId);
    setSelectedSPKForModal(spk);
    const existingRecord = followUpRecords[spk.id];
    setModalNote(existingRecord?.lastFollowUpNote || spk.notes || '');
    setModalPhone(existingRecord?.phoneOverride || targetVendor?.phone || '');
    setModalAttachedPhotos([]);
  };

  const closeSPKModal = () => {
    setSelectedSPKForModal(null);
    setModalNote('');
    setModalPhone('');
    setModalAttachedPhotos([]);
  };

  const handleManualMarkFollowUp = (id: string, note?: string, customPhotos?: string[]) => {
    const nowIso = new Date().toISOString();
    const proj = projects.find(p => p.id === id);
    const stageObj = proj ? kanbanStages.find(s => s.id === proj.kanbanStageId) : null;
    const stageName = stageObj?.name || 'Proses Produksi';
    const photosToSave = customPhotos || modalAttachedPhotos;

    // Save CS internal follow-up record
    setFollowUpRecords(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        lastFollowUpAt: nowIso,
        lastFollowUpNote: note || prev[id]?.lastFollowUpNote || 'Follow-up dikirim',
        lastFollowUpBy: proj?.salesRep || 'Admin CS'
      }
    }));

    // If project exists, attach photoUrls & progressLogs
    if (proj) {
      const existingPhotos = proj.photoUrls || [];
      const updatedPhotos = Array.from(new Set([...photosToSave, ...existingPhotos]));

      const newLog: ProgressLog = {
        id: `log-${Date.now()}`,
        timestamp: nowIso,
        title: `Update QC & Progress: ${stageName}`,
        status: 'IN_PRODUCTION',
        locationOrDept: stageName,
        message: note?.trim() || `Dokumentasi foto QC & update progress stage ${stageName} telah diunggah.`,
        createdBy: userRole || proj.salesRep || 'Admin CS',
        trackingNo: proj.projectNo || proj.quotationNo,
        photoUrls: photosToSave.length > 0 ? photosToSave : undefined
      };

      const updatedLogs = [newLog, ...(proj.progressLogs || [])];

      updateProject(proj.id, { 
        photoUrls: updatedPhotos,
        progressLogs: updatedLogs
      });
    }
  };

  const handleSendClientWAFonnte = async (proj: Project, phoneInput?: string, noteInput?: string, customPhotos?: string[]) => {
    const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
    const stageName = stageObj?.name || 'In Production';
    const finalPhone = phoneInput || modalPhone || followUpRecords[proj.id]?.phoneOverride || proj.customerPhone || '';
    const finalNote = noteInput !== undefined ? noteInput : modalNote;
    const photosToSave = customPhotos || modalAttachedPhotos;

    if (!finalPhone.trim()) {
      alert('Nomor WhatsApp pelanggan belum diisi.');
      return;
    }

    setSendingStatus(prev => ({ ...prev, [proj.id]: { loading: true } }));

    const code = proj.projectNo || proj.quotationNo || proj.id;
    const trackingUrl = `${window.location.origin}${window.location.pathname}?track=${encodeURIComponent(code)}`;

    const res = await sendClientProgressWA(
      {
        projectName: proj.projectName,
        customerName: proj.customerName,
        customerPhone: finalPhone,
        deadline: proj.deadline,
        projectNo: proj.projectNo || proj.quotationNo,
        trackingUrl
      },
      stageName,
      finalNote
    );

    setSendingStatus(prev => ({
      ...prev,
      [proj.id]: {
        loading: false,
        success: res.success,
        message: res.message
      }
    }));

    // Always save progress log & QC photos to project portal
    handleManualMarkFollowUp(proj.id, finalNote, photosToSave);

    if (res.success) {
      if (selectedProjectForModal?.id === proj.id) {
        setTimeout(() => closeProjectModal(), 1200);
      }
    } else {
      alert(`Catatan & ${photosToSave.length} Foto QC tersimpan ke Portal Tracking. (${res.message})`);
      if (selectedProjectForModal?.id === proj.id) {
        closeProjectModal();
      }
    }
  };

  const handleSendVendorWAFonnte = async (spk: SPK, phoneInput?: string, noteInput?: string) => {
    const targetVendor = vendors.find(v => v.id === spk.vendorId);
    const finalPhone = phoneInput || modalPhone || followUpRecords[spk.id]?.phoneOverride || targetVendor?.phone || '';
    const finalNote = noteInput !== undefined ? noteInput : modalNote || spk.notes || '';

    if (!finalPhone.trim()) {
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
        notes: finalNote,
        pdfUrl: spk.pdfUrl
      },
      finalPhone
    );

    setSendingStatus(prev => ({
      ...prev,
      [spk.id]: {
        loading: false,
        success: res.success,
        message: res.message
      }
    }));

    if (res.success) {
      handleManualMarkFollowUp(spk.id, finalNote);
      if (selectedSPKForModal?.id === spk.id) {
        setTimeout(() => closeSPKModal(), 1200);
      }
    }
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
      
      {/* Toast Notification Alert */}
      {phoneSaveSuccessMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-2xl flex items-center justify-between animate-in fade-in slide-in-from-top duration-200 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{phoneSaveSuccessMsg}</span>
          </div>
          <button onClick={() => setPhoneSaveSuccessMsg(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner & Live Status */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-2xl shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              Update Progress & Riwayat Follow-Up CS
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Edit No. HP CS/Pelanggan & pantau riwayat detail follow-up pelanggan dengan tampilan timeline.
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
            <span>{isTokenConfigured ? 'WA Fonnte Ready' : 'Token Belum Set'}</span>
          </div>

          <button
            onClick={() => setIsAutoNotifPortalOpen(true)}
            className="px-3.5 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold rounded-xl text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm"
            title="Konfigurasi Auto-WA Vendor & Client"
          >
            <Bot className="w-4 h-4 text-amber-400 animate-pulse" />
            <span>🤖 Portal Auto-Chat & Reminders</span>
          </button>

          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-2 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Pengaturan API Fonnte</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Project Produksi</span>
            <span className="text-xl font-extrabold text-white mt-1 block">{totalProjectsInProd} <span className="text-xs text-slate-400 font-normal">Order Active</span></span>
          </div>
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Sudah Followup Hari Ini</span>
            <span className="text-xl font-extrabold text-emerald-400 mt-1 block">{followedTodayCount} <span className="text-xs text-slate-400 font-normal">/ {totalProjectsInProd} Client</span></span>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <CheckCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Belum Followup Hari Ini</span>
            <span className="text-xl font-extrabold text-amber-400 mt-1 block">{unfollowedTodayCount} <span className="text-xs text-slate-400 font-normal">Perlu Update</span></span>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Kirim SPK Vendor</span>
            <span className="text-xl font-extrabold text-cyan-400 mt-1 block">{spkSentCount} <span className="text-xs text-slate-400 font-normal">/ {spks.length} Terkirim</span></span>
          </div>
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Fonnte Configuration Drawer / Expandable Panel */}
      {isSettingsOpen && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-400" />
              <span>Konfigurasi API Token Fonnte (WhatsApp Gateway)</span>
            </h3>
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="text-slate-400 hover:text-white text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800"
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
                Dapatkan token perangkat WA di <a href="https://fonnte.com" target="_blank" rel="noreferrer" className="text-emerald-400 underline font-semibold">fonnte.com</a>.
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

      {/* Filter & Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Main Navigation Tabs */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('client_progress')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'client_progress'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Follow-Up Customer ({projects.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('vendor_spk')}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'vendor_spk'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>Tracking SPK Vendor ({spks.length})</span>
            </button>
          </div>

          {/* Search, Filter & View Mode */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Project, CS, Client, No WA..."
                className="w-full bg-slate-950 border border-slate-800 text-white pl-9 pr-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Follow-Up Status Filter */}
            <select
              value={followUpFilter}
              onChange={(e) => setFollowUpFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500"
            >
              <option value="all">Status: Semua</option>
              <option value="unfollowed_today">⚠️ Belum Follow-Up Hari Ini</option>
              <option value="followed_today">✅ Sudah Follow-Up Hari Ini</option>
            </select>

            {/* Kanban Stage Filter (Client Tab Only) */}
            {activeTab === 'client_progress' && (
              <select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500"
              >
                <option value="all">Stage: Semua Stage</option>
                {kanbanStages.map(stage => (
                  <option key={stage.id} value={stage.id}>
                    Stage: {stage.name}
                  </option>
                ))}
              </select>
            )}

            {/* Layout View Mode Switcher */}
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === 'table' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
                title="Tampilan Tabel Rapi"
              >
                <Table className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === 'cards' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
                title="Tampilan Kartu Grid"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      </div>

      {/* TAB 1: CLIENT PROGRESS FOLLOW-UP */}
      {activeTab === 'client_progress' && (
        <div>
          {filteredProjects.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <MessageSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-300">Tidak ada project ditemukan.</p>
              <p className="text-xs text-slate-500 mt-1">
                Coba atur filter pencarian, stage produksi, atau status follow-up.
              </p>
            </div>
          ) : viewMode === 'table' ? (
            /* TABLE VIEW */
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">No. Project & Order</th>
                      <th className="py-3 px-4">Customer & No. WA CS (Direct Edit)</th>
                      <th className="py-3 px-4">Stage Progress</th>
                      <th className="py-3 px-4">Status Follow-Up</th>
                      <th className="py-3 px-4">Pesan Update Terakhir</th>
                      <th className="py-3 px-4 text-center">Aksi (Follow-Up & Resi J&T)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {filteredProjects.map((proj) => {
                      const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
                      const stageIndex = kanbanStages.findIndex(s => s.id === proj.kanbanStageId);
                      const totalStages = kanbanStages.length || 1;
                      const progressPct = Math.min(100, Math.round(((stageIndex + 1) / totalStages) * 100));

                      const record = followUpRecords[proj.id];
                      const followedToday = isToday(record?.lastFollowUpAt);
                      const currentPhone = record?.phoneOverride || proj.customerPhone || '';
                      const csName = proj.salesRep || 'Admin CS';
                      const isEditingThisPhone = editingPhoneId === proj.id;

                      return (
                        <tr key={proj.id} className="hover:bg-slate-800/40 transition-colors">
                          
                          {/* Col 1: Project Identity */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                {proj.projectNo || 'PRJ'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">Deadline: {proj.deadline || '-'}</span>
                            </div>
                            <h4 className="font-bold text-white text-sm mt-1 leading-snug">
                              {proj.projectName}
                            </h4>
                          </td>

                          {/* Col 2: Customer & DIRECT EDITABLE PHONE */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="font-bold text-slate-200">{proj.customerName}</div>
                            {proj.companyName && (
                              <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3 text-slate-500" />
                                <span>{proj.companyName}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 mt-1.5">
                              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                                CS: {csName}
                              </span>

                              {/* DIRECT INLINE EDITABLE PHONE FIELD */}
                              {isEditingThisPhone ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={editingPhoneValue}
                                    onChange={(e) => setEditingPhoneValue(e.target.value)}
                                    placeholder="0812..."
                                    className="bg-slate-950 border border-amber-500 text-white rounded-lg px-2 py-0.5 text-xs font-mono w-28 focus:outline-none"
                                    autoFocus
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveInlinePhone(proj.id, true);
                                    }}
                                  />
                                  <button
                                    onClick={() => handleSaveInlinePhone(proj.id, true)}
                                    className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs"
                                    title="Simpan No WA"
                                  >
                                    <Save className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => setEditingPhoneId(null)}
                                    className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg text-xs"
                                    title="Batal"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  {currentPhone ? (
                                    <span className="text-[11px] font-mono text-slate-200 font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                                      {currentPhone}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 animate-pulse">
                                      ⚠️ No HP Kosong
                                    </span>
                                  )}
                                  <button
                                    onClick={() => {
                                      setEditingPhoneId(proj.id);
                                      setEditingPhoneValue(currentPhone);
                                    }}
                                    className="p-1 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                                    title="Edit No WA CS/Client"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                </div>
                              )}

                            </div>
                          </td>

                          {/* Col 3: Stage Stepper */}
                          <td className="py-3.5 px-4 align-top w-48">
                            <div className="flex items-center justify-between mb-1 text-[11px]">
                              <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                {stageObj?.name || 'In Production'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">Step {stageIndex + 1}/{totalStages}</span>
                            </div>
                            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                              <div 
                                className="bg-gradient-to-r from-emerald-500 to-amber-400 h-full transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-slate-500 mt-0.5 block">{progressPct}% Selesai</span>
                          </td>

                          {/* Col 4: Status Follow-Up */}
                          <td className="py-3.5 px-4 align-top">
                            {followedToday ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Sudah Followup
                                </span>
                                <span className="text-[10px] text-slate-400 block mt-1">
                                  {formatTimestamp(record?.lastFollowUpAt)}
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  <Clock className="w-3.5 h-3.5" />
                                  Belum Followup
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-1">
                                  {record?.lastFollowUpAt ? `Terakhir: ${formatTimestamp(record.lastFollowUpAt)}` : 'Hari ini belum di-WA'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Col 5: Last Message Note */}
                          <td className="py-3.5 px-4 align-top max-w-xs">
                            <p className="text-slate-300 text-[11px] line-clamp-2 bg-slate-950/80 p-2 rounded-xl border border-slate-800/80 italic">
                              {record?.lastFollowUpNote || 'Belum ada catatan update...'}
                            </p>
                          </td>

                          {/* Col 6: Actions (Follow-up + Resi Tracking J&T) */}
                          <td className="py-3.5 px-4 align-top text-center">
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              {/* Riwayat Detail Follow-Up Button */}
                              <button
                                onClick={() => setSelectedTrackingProject(proj)}
                                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md transition-all shrink-0"
                                title="Lihat Riwayat Follow-Up & Detail Update Progress"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>Riwayat Follow-Up</span>
                              </button>

                              {/* Send WA / Follow Up Modal Button */}
                              <button
                                onClick={() => openProjectModal(proj)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md transition-all shrink-0"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Follow Up</span>
                              </button>

                              {/* Direct WA External Fallback */}
                              <button
                                onClick={() => {
                                  const previewMsg = formatClientProgressWAMessage(
                                    {
                                      projectName: proj.projectName,
                                      customerName: proj.customerName,
                                      customerPhone: currentPhone,
                                      deadline: proj.deadline,
                                      projectNo: proj.projectNo || proj.quotationNo
                                    },
                                    stageObj?.name || 'Proses Produksi',
                                    record?.lastFollowUpNote
                                  );
                                  openWhatsAppFallback(currentPhone, previewMsg);
                                  handleManualMarkFollowUp(proj.id, 'Follow-up via Direct WhatsApp');
                                }}
                                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center justify-center transition-colors shrink-0"
                                title="Buka Direct WhatsApp Web / App"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                              </button>
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* GRID CARDS VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProjects.map((proj) => {
                const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
                const record = followUpRecords[proj.id];
                const followedToday = isToday(record?.lastFollowUpAt);
                const currentPhone = record?.phoneOverride || proj.customerPhone || '';
                const isEditingThisPhone = editingPhoneId === proj.id;

                return (
                  <div key={proj.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
                    <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {proj.projectNo || 'ORDER'}
                        </span>
                        <h3 className="font-bold text-white text-base mt-1">{proj.projectName}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{proj.customerName} {proj.companyName ? `(${proj.companyName})` : ''}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30 block">
                          {stageObj?.name || 'In Production'}
                        </span>
                        <span className="text-[10px] text-slate-400 mt-1 block">CS: {proj.salesRep || 'Admin'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Status Follow-Up:</span>
                        {followedToday ? (
                          <span className="font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Sudah ({formatTimestamp(record?.lastFollowUpAt)})
                          </span>
                        ) : (
                          <span className="font-bold text-amber-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5" /> Belum Hari Ini
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-slate-400 block text-[10px]">No. WhatsApp:</span>
                        {isEditingThisPhone ? (
                          <div className="flex items-center gap-1 mt-0.5 justify-end">
                            <input
                              type="text"
                              value={editingPhoneValue}
                              onChange={(e) => setEditingPhoneValue(e.target.value)}
                              className="bg-slate-950 border border-amber-500 text-white rounded px-2 py-0.5 text-xs font-mono w-28 focus:outline-none text-right"
                              autoFocus
                            />
                            <button onClick={() => handleSaveInlinePhone(proj.id, true)} className="p-1 bg-emerald-600 text-white rounded">
                              <Save className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 mt-0.5 justify-end">
                            <span className="font-mono text-slate-200 font-bold">{currentPhone || 'Belum ada'}</span>
                            <button
                              onClick={() => {
                                setEditingPhoneId(proj.id);
                                setEditingPhoneValue(currentPhone);
                              }}
                              className="text-slate-400 hover:text-amber-400 p-0.5"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                      <button
                        onClick={() => setSelectedTrackingProject(proj)}
                        className="py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
                        title="Lihat Riwayat Follow-Up & Detail Update Progress"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Riwayat Follow-Up</span>
                      </button>

                      <button
                        onClick={() => openProjectModal(proj)}
                        className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Follow Up</span>
                      </button>

                      <button
                        onClick={() => {
                          const previewMsg = formatClientProgressWAMessage(
                            {
                              projectName: proj.projectName,
                              customerName: proj.customerName,
                              customerPhone: currentPhone,
                              deadline: proj.deadline,
                              projectNo: proj.projectNo || proj.quotationNo
                            },
                            stageObj?.name || 'Proses Produksi',
                            record?.lastFollowUpNote
                          );
                          openWhatsAppFallback(currentPhone, previewMsg);
                          handleManualMarkFollowUp(proj.id, 'Follow-up via Direct WA');
                        }}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                        <span>WA Direct</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VENDOR SPK TRACKING */}
      {activeTab === 'vendor_spk' && (
        <div>
          {filteredSPKs.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <ClipboardList className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-300">Tidak ada SPK vendor ditemukan.</p>
            </div>
          ) : viewMode === 'table' ? (
            /* SPK TABLE VIEW */
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">No. SPK & Project</th>
                      <th className="py-3 px-4">Vendor Rekanan & No. WA</th>
                      <th className="py-3 px-4">Status Kirim SPK</th>
                      <th className="py-3 px-4">Instruksi / Catatan SPK</th>
                      <th className="py-3 px-4 text-center">Aksi Cepat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {filteredSPKs.map((spk) => {
                      const targetVendor = vendors.find(v => v.id === spk.vendorId);
                      const record = followUpRecords[spk.id];
                      const isSentToday = isToday(record?.lastFollowUpAt);
                      const currentPhone = record?.phoneOverride || targetVendor?.phone || '';
                      const isEditingThisPhone = editingPhoneId === spk.id;

                      return (
                        <tr key={spk.id} className="hover:bg-slate-800/40 transition-colors">
                          
                          {/* Col 1: SPK & Project */}
                          <td className="py-3.5 px-4 align-top">
                            <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              {spk.spkNo}
                            </span>
                            <h4 className="font-bold text-white text-sm mt-1">{spk.projectName}</h4>
                            <span className="text-[11px] text-amber-300 block mt-0.5">Deadline: {spk.deadline || '-'}</span>
                          </td>

                          {/* Col 2: Vendor Info & Editable Phone */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="font-bold text-slate-200">{spk.vendorName}</div>
                            <span className="text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 inline-block mt-1">
                              {spk.vendorType}
                            </span>

                            <div className="flex items-center gap-1.5 mt-1">
                              {isEditingThisPhone ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={editingPhoneValue}
                                    onChange={(e) => setEditingPhoneValue(e.target.value)}
                                    placeholder="0812..."
                                    className="bg-slate-950 border border-amber-500 text-white rounded-lg px-2 py-0.5 text-xs font-mono w-28 focus:outline-none"
                                    autoFocus
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveInlinePhone(spk.id, false);
                                    }}
                                  />
                                  <button onClick={() => handleSaveInlinePhone(spk.id, false)} className="p-1 bg-emerald-600 text-white rounded-lg">
                                    <Save className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <span className="text-[11px] text-slate-300 font-mono">{currentPhone || 'Belum ada'}</span>
                                  <button
                                    onClick={() => {
                                      setEditingPhoneId(spk.id);
                                      setEditingPhoneValue(currentPhone);
                                    }}
                                    className="p-0.5 text-slate-400 hover:text-amber-400"
                                    title="Edit No WA Vendor"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Col 3: Status Kirim */}
                          <td className="py-3.5 px-4 align-top">
                            {isSentToday ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Sudah Terkirim
                                </span>
                                <span className="text-[10px] text-slate-400 block mt-1">
                                  {formatTimestamp(record?.lastFollowUpAt)}
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  <Clock className="w-3.5 h-3.5" />
                                  Belum Dikirim
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-1">
                                  {record?.lastFollowUpAt ? `Terakhir: ${formatTimestamp(record.lastFollowUpAt)}` : 'Perlu dikirim ke vendor'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Col 4: Notes */}
                          <td className="py-3.5 px-4 align-top max-w-xs">
                            <p className="text-slate-300 text-[11px] line-clamp-2 bg-slate-950/80 p-2 rounded-xl border border-slate-800/80 italic">
                              {record?.lastFollowUpNote || spk.notes || 'Sesuai spesifikasi lembar SPK...'}
                            </p>
                          </td>

                          {/* Col 5: Actions */}
                          <td className="py-3.5 px-4 align-top text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openSPKModal(spk)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md transition-all shrink-0"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Kirim SPK</span>
                              </button>

                              <button
                                onClick={() => {
                                  const previewMsg = `*SURAT PERINTAH KERJA (SPK) - SAVZ.OFC*\n\nHalo *${spk.vendorName}* 👋\n\nBerikut instruksi pengerjaan SPK:\n📌 *No SPK:* ${spk.spkNo}\n👕 *Project:* ${spk.projectName}\n📅 *Deadline Vendor:* ${spk.deadline}\n📝 *Catatan:* ${spk.notes || '-'}\n\n${spk.pdfUrl ? `📄 *Download Dokumen SPK:* ${spk.pdfUrl}` : ''}`;
                                  openWhatsAppFallback(currentPhone, previewMsg);
                                  handleManualMarkFollowUp(spk.id, 'SPK terkirim via Direct WA');
                                }}
                                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center justify-center transition-colors shrink-0"
                                title="Buka Direct WA Vendor"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                              </button>
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* SPK CARDS VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSPKs.map((spk) => {
                const targetVendor = vendors.find(v => v.id === spk.vendorId);
                const record = followUpRecords[spk.id];
                const isSentToday = isToday(record?.lastFollowUpAt);
                const currentPhone = record?.phoneOverride || targetVendor?.phone || '';

                return (
                  <div key={spk.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
                    <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {spk.spkNo}
                        </span>
                        <h3 className="font-bold text-white text-base mt-1">{spk.projectName}</h3>
                      </div>
                      <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/30">
                        {spk.vendorName} ({spk.vendorType})
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Status SPK:</span>
                        {isSentToday ? (
                          <span className="font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Terkirim Hari Ini
                          </span>
                        ) : (
                          <span className="font-bold text-amber-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5" /> Belum Dikirim
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[10px]">Deadline Vendor:</span>
                        <span className="font-bold text-amber-300">{spk.deadline}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                      <button
                        onClick={() => openSPKModal(spk)}
                        className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim Dokumen SPK WA</span>
                      </button>

                      <button
                        onClick={() => {
                          const previewMsg = `*SURAT PERINTAH KERJA (SPK) - SAVZ.OFC*\n\nHalo *${spk.vendorName}* 👋\n\nBerikut instruksi pengerjaan SPK:\n📌 *No SPK:* ${spk.spkNo}\n👕 *Project:* ${spk.projectName}\n📅 *Deadline Vendor:* ${spk.deadline}\n📝 *Catatan:* ${spk.notes || '-'}`;
                          openWhatsAppFallback(currentPhone, previewMsg);
                          handleManualMarkFollowUp(spk.id, 'SPK terkirim via Direct WA');
                        }}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                        <span>WA Direct</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: QUICK WA FOLLOW-UP MODAL */}
      {selectedProjectForModal && (() => {
        const proj = selectedProjectForModal;
        const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
        const stageIndex = kanbanStages.findIndex(s => s.id === proj.kanbanStageId);
        const totalStages = kanbanStages.length || 1;
        const progressPct = Math.min(100, Math.round(((stageIndex + 1) / totalStages) * 100));
        const statusInfo = sendingStatus[proj.id];

        const previewMsg = formatClientProgressWAMessage(
          {
            projectName: proj.projectName,
            customerName: proj.customerName,
            customerPhone: modalPhone,
            deadline: proj.deadline,
            projectNo: proj.projectNo || proj.quotationNo
          },
          stageObj?.name || 'Proses Produksi',
          modalNote
        );

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
              
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      {proj.projectNo || 'PRJ'}
                    </span>
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      CS: {proj.salesRep || 'Admin'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">Follow-Up Progress: {proj.projectName}</h3>
                  <p className="text-xs text-slate-400">{proj.customerName} {proj.companyName ? `(${proj.companyName})` : ''}</p>
                </div>

                <button onClick={closeProjectModal} className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stage Progress Banner */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Stage Saat Ini: {stageObj?.name || 'In Production'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Step {stageIndex + 1}/{totalStages} ({progressPct}%)</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div className="bg-gradient-to-r from-emerald-500 to-amber-400 h-full" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              {/* Form Inputs & Direct Phone Editing */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-emerald-400" /> No. WhatsApp Tujuan (Bisa Langsung Edit)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveInlinePhone(proj.id, true)}
                      className="text-[11px] font-bold text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" /> Simpan ke Project
                    </button>
                  </div>
                  <input
                    type="text"
                    value={modalPhone}
                    onChange={(e) => setModalPhone(e.target.value)}
                    placeholder="0812..."
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Quick Note Templates */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Template Catatan Cepat
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Bahan kain sudah dipotong & siap jahit',
                      'Proses jahit utama sedang berlangsung',
                      'Proses sablon/bordir selesai, masuk QC',
                      'Pesanan lolos QC & siap dikirim / diambil',
                      'Menunggu konfirmasi sampel dari Kakak'
                    ].map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setModalNote(tpl)}
                        className="text-[10px] bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700 transition-colors"
                      >
                        + {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Catatan Kustom Update Pesanan
                  </label>
                  <textarea
                    rows={2}
                    value={modalNote}
                    onChange={(e) => setModalNote(e.target.value)}
                    placeholder="Isi catatan perkembangan produksi..."
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none resize-none"
                  />
                </div>

                {/* 📸 Lampiran Foto QC & Bukti Produksi */}
                <div className="space-y-2 bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-amber-400" />
                      <span>Lampiran Foto QC / Bukti Produksi ({modalAttachedPhotos.length})</span>
                    </label>
                    <label className="cursor-pointer px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[11px] font-bold rounded-lg border border-amber-500/30 flex items-center gap-1 transition-colors">
                      <Image className="w-3.5 h-3.5" />
                      <span>Upload Foto</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = async (uploadEvt) => {
                              if (uploadEvt.target?.result) {
                                const compressed = await compressBase64Image(uploadEvt.target.result as string, 1000, 1000, 0.7);
                                setModalAttachedPhotos(prev => [...prev, compressed]);
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Sample Quick Demo Photos */}
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1 text-[10px]">
                    <span className="text-slate-500 font-medium shrink-0">Atau pilih sampel:</span>
                    <button
                      type="button"
                      onClick={() => setModalAttachedPhotos(prev => [...prev, 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&auto=format&fit=crop&q=80'])}
                      className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold rounded border border-slate-700 shrink-0"
                    >
                      + Foto Potong Kain
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalAttachedPhotos(prev => [...prev, 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80'])}
                      className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold rounded border border-slate-700 shrink-0"
                    >
                      + Foto Bordir/Sablon
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalAttachedPhotos(prev => [...prev, 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&auto=format&fit=crop&q=80'])}
                      className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold rounded border border-slate-700 shrink-0"
                    >
                      + Foto QC & Packing
                    </button>
                  </div>

                  {/* Uploaded Thumbnails list */}
                  {modalAttachedPhotos.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pt-1">
                      {modalAttachedPhotos.map((imgUrl, imgIdx) => (
                        <div key={imgIdx} className="relative group shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-slate-700">
                          <img src={imgUrl} alt="QC Upload" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setModalAttachedPhotos(prev => prev.filter((_, i) => i !== imgIdx))}
                            className="absolute top-0.5 right-0.5 bg-slate-950/80 text-rose-400 hover:text-rose-300 p-1 rounded-md opacity-90 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Existing QC Photos in Project */}
                  {selectedProjectForModal && (() => {
                    const existingProjectPhotos = Array.from(new Set([
                      ...(selectedProjectForModal.photoUrls || []),
                      ...((selectedProjectForModal.progressLogs || []).flatMap(l => l.photoUrls || []))
                    ]));

                    if (existingProjectPhotos.length === 0) return null;

                    return (
                      <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                        <div className="text-[10.5px] font-bold text-slate-400 flex items-center justify-between">
                          <span>Foto QC Terpasang Di Order Ini ({existingProjectPhotos.length}):</span>
                          <span className="text-[9.5px] text-rose-400 font-normal">Klik 🗑️ untuk hapus foto dummy</span>
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {existingProjectPhotos.map((url, idx) => (
                            <div key={idx} className="relative group shrink-0 w-14 h-14 rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                              <img src={url} alt="QC Existing" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Hapus foto QC ini dari database order?')) {
                                    const newPhotoUrls = (selectedProjectForModal.photoUrls || []).filter(u => u !== url);
                                    const newLogs = (selectedProjectForModal.progressLogs || []).map(l => ({
                                      ...l,
                                      photoUrls: (l.photoUrls || []).filter(u => u !== url)
                                    }));
                                    updateProject(selectedProjectForModal.id, { photoUrls: newPhotoUrls, progressLogs: newLogs });
                                  }
                                }}
                                className="absolute inset-0 bg-rose-950/80 text-rose-300 opacity-90 sm:opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                                title="Hapus Foto Terpasang"
                              >
                                <Trash2 className="w-4 h-4 text-rose-400" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Live Message Preview */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 space-y-1">
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Preview Format WhatsApp</span>
                    <Sparkles className="w-3 h-3 text-amber-400" />
                  </div>
                  <p className="whitespace-pre-line text-slate-400 leading-relaxed text-[10.5px]">
                    {previewMsg}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => handleSendClientWAFonnte(proj)}
                  disabled={statusInfo?.loading}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-50"
                >
                  {statusInfo?.loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-amber-300" />}
                  <span>🚀 Kirim WA Auto (Fonnte API)</span>
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      openWhatsAppFallback(modalPhone, previewMsg);
                      handleManualMarkFollowUp(proj.id, modalNote || 'Follow-up WA Direct');
                      closeProjectModal();
                    }}
                    className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Buka Direct WA</span>
                  </button>

                  <button
                    onClick={() => {
                      handleManualMarkFollowUp(proj.id, modalNote || 'Update Foto QC & Progress');
                      closeProjectModal();
                    }}
                    className="flex-1 py-2 px-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold rounded-xl text-xs flex items-center justify-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Foto QC & Portal</span>
                  </button>
                </div>

                {statusInfo && !statusInfo.loading && (
                  <div className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                    statusInfo.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}>
                    {statusInfo.success ? <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                    <span>{statusInfo.message}</span>
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* MODAL 2: VENDOR SPK SENDING */}
      {selectedSPKForModal && (() => {
        const spk = selectedSPKForModal;
        const statusInfo = sendingStatus[spk.id];

        const previewMsg = `*SURAT PERINTAH KERJA (SPK) - SAVZ.OFC*\n\nHalo *${spk.vendorName}* 👋\n\nBerikut instruksi pengerjaan SPK:\n📌 *No SPK:* ${spk.spkNo}\n👕 *Project:* ${spk.projectName}\n📅 *Deadline Vendor:* ${spk.deadline}\n📝 *Catatan:* ${modalNote || spk.notes || '-'}\n\n${spk.pdfUrl ? `📄 *Download Dokumen SPK:* ${spk.pdfUrl}` : ''}`;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
              
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    {spk.spkNo}
                  </span>
                  <h3 className="text-base font-bold text-white mt-1">Kirim SPK ke Vendor: {spk.vendorName}</h3>
                  <p className="text-xs text-slate-400">Project: {spk.projectName}</p>
                </div>

                <button onClick={closeSPKModal} className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" /> No. WhatsApp Vendor
                  </label>
                  <input
                    type="text"
                    value={modalPhone}
                    onChange={(e) => setModalPhone(e.target.value)}
                    placeholder="0812..."
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Catatan / Instruksi Pengerjaan SPK
                  </label>
                  <textarea
                    rows={2}
                    value={modalNote}
                    onChange={(e) => setModalNote(e.target.value)}
                    placeholder="Instruksi pengerjaan vendor..."
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 space-y-1">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Preview Format SPK WhatsApp</span>
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                  </div>
                  <p className="whitespace-pre-line text-slate-400 leading-relaxed text-[10.5px]">
                    {previewMsg}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => handleSendVendorWAFonnte(spk)}
                  disabled={statusInfo?.loading}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-50"
                >
                  {statusInfo?.loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-amber-300" />}
                  <span>🚀 Kirim Dokumen SPK (Fonnte API)</span>
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      openWhatsAppFallback(modalPhone, previewMsg);
                      handleManualMarkFollowUp(spk.id, 'SPK terkirim via Direct WA');
                      closeSPKModal();
                    }}
                    className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Buka Direct WA</span>
                  </button>

                  <button
                    onClick={() => {
                      handleManualMarkFollowUp(spk.id, 'SPK dikirim manual');
                      closeSPKModal();
                    }}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold rounded-xl text-xs"
                  >
                    Tandai Dikirim
                  </button>
                </div>

                {statusInfo && !statusInfo.loading && (
                  <div className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                    statusInfo.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}>
                    {statusInfo.success ? <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                    <span>{statusInfo.message}</span>
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* MODAL 3: RIWAYAT DETAIL FOLLOW-UP CS & PROGRESS */}
      {selectedTrackingProject && (() => {
        const proj = selectedTrackingProject;
        const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
        const logs = getProjectTimelineLogs(proj);
        const projectNo = proj.projectNo || proj.quotationNo || `PRJ-${proj.id.slice(0, 6).toUpperCase()}`;
        const record = followUpRecords[proj.id];
        const currentPhone = record?.phoneOverride || proj.customerPhone || '';

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-150">
              
              {/* Header Banner */}
              <div className="bg-slate-950 border-b border-slate-800 p-5 space-y-2 relative shrink-0">
                <button 
                  onClick={() => setSelectedTrackingProject(null)}
                  className="absolute top-4 right-4 bg-slate-800 hover:bg-slate-700 text-slate-300 p-1.5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-bold uppercase tracking-widest bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-lg border border-amber-500/20">
                    RIWAYAT DETAIL FOLLOW-UP CS & PROGRESS
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">No. Order / Project:</span>
                    <h2 className="text-xl font-extrabold font-mono tracking-tight text-white flex items-center gap-2">
                      {projectNo}
                    </h2>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 font-medium block">Stage Saat Ini:</span>
                    <span className="inline-block bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-extrabold text-xs px-2.5 py-1 rounded-full">
                      {stageObj?.name?.toUpperCase() || 'IN PRODUCTION'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Summary Card */}
              <div className="p-4 bg-slate-950/60 border-b border-slate-800 space-y-3 shrink-0 text-slate-200">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium block text-[11px]">Nama Project</span>
                    <span className="font-bold text-white">{proj.projectName}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block text-[11px]">Tanggal Masuk Order</span>
                    <span className="font-bold text-white">{proj.date || '-'}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block text-[11px]">Pemesan / Client</span>
                    <span className="font-bold text-white">{proj.customerName} {proj.companyName ? `(${proj.companyName})` : ''}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block text-[11px]">CS Rep / PIC</span>
                    <span className="font-bold text-amber-400">{proj.salesRep || 'Admin CS'}</span>
                  </div>

                  <div className="col-span-2 pt-2 border-t border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 font-medium block text-[10px]">No. WhatsApp Tujuan:</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-mono font-bold text-white">{currentPhone || 'Belum diisi'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        const newP = prompt('Masukkan Nomor WA Baru:', currentPhone);
                        if (newP !== null && newP.trim() !== '') {
                          updateProject(proj.id, { customerPhone: newP.trim() });
                          setFollowUpRecords(prev => ({
                            ...prev,
                            [proj.id]: { ...prev[proj.id], phoneOverride: newP.trim() }
                          }));
                        }
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[11px] rounded-lg transition-colors flex items-center gap-1 border border-slate-700"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit No HP</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Vertical Timeline Log Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-900">
                
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>Riwayat Follow-Up CS ({logs.length} catatan)</span>
                  </h4>
                  {record?.lastFollowUpAt && (
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold px-2 py-0.5 rounded-full">
                      Terakhir: {formatTimestamp(record.lastFollowUpAt)}
                    </span>
                  )}
                </div>

                {logs.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-950 rounded-2xl border border-slate-800">
                    Belum ada catatan riwayat follow-up. Klik "Kirim Follow-Up WA" untuk mengirim update.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                    {logs.map((log, index) => {
                      const isLatest = index === 0;

                      return (
                        <div key={log.id} className="relative group">
                          
                          {/* Node Point Dot */}
                          <div className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                            isLatest 
                              ? 'bg-amber-500 border-slate-900 text-slate-950 shadow-md shadow-amber-500/30' 
                              : 'bg-slate-900 border-slate-700 text-slate-500'
                          }`}>
                            <div className={`w-2 h-2 rounded-full ${isLatest ? 'bg-slate-950' : 'bg-slate-500'}`} />
                          </div>

                          {/* Event Entry Details */}
                          <div className="space-y-1">
                            
                            {/* Date & Timestamp */}
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-amber-400 font-semibold font-mono">
                                📅 {formatTimestamp(log.timestamp)}
                              </span>
                              {isLatest && (
                                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  Follow-Up Terakhir
                                </span>
                              )}
                            </div>

                            {/* Stage & Title */}
                            <div className="flex items-center gap-2 mt-0.5">
                              <h5 className={`text-sm font-extrabold ${isLatest ? 'text-white' : 'text-slate-300'}`}>
                                {log.title}
                              </h5>
                              {log.locationOrDept && (
                                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                  {log.locationOrDept}
                                </span>
                              )}
                            </div>

                            {/* Message Content Body */}
                            <p className="text-xs text-slate-200 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed font-sans">
                              {log.message}
                            </p>

                            {/* Attached QC Photos */}
                            {log.photoUrls && log.photoUrls.length > 0 && (
                              <div className="flex items-center gap-2 overflow-x-auto pt-1">
                                {log.photoUrls.map((pUrl, pIdx) => (
                                  <div key={pIdx} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-700 shrink-0 shadow-sm">
                                    <img src={pUrl} alt="QC Foto" className="w-full h-full object-cover" />
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Operator Note */}
                            {log.createdBy && (
                              <span className="text-[10px] text-slate-400 italic block">
                                Diupdate oleh: <strong className="text-slate-300 font-semibold">{log.createdBy}</strong>
                              </span>
                            )}

                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
                <button
                  onClick={() => setSelectedTrackingProject(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-colors"
                >
                  Tutup
                </button>

                <button
                  onClick={() => {
                    const projToFollowUp = proj;
                    setSelectedTrackingProject(null);
                    openProjectModal(projToFollowUp);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg transition-all"
                >
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>Kirim Follow-Up WA</span>
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* Auto Notification Portal Modal */}
      {isAutoNotifPortalOpen && (
        <AutoNotificationPortalModal
          onClose={() => setIsAutoNotifPortalOpen(false)}
          onOpenFonnteSettings={() => {
            setIsAutoNotifPortalOpen(false);
            setIsSettingsOpen(true);
          }}
        />
      )}

    </div>
  );
};
