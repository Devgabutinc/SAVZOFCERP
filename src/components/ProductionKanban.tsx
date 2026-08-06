import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { KanbanStage, Project } from '../types';
import { 
  Kanban, 
  Plus, 
  Trash2, 
  MoveRight, 
  MoveLeft, 
  Clock, 
  User, 
  Image as ImageIcon,
  X,
  AlertTriangle,
  ChevronRight,
  ClipboardCheck,
  Shield,
  Lock,
  Calendar,
  Sparkles,
  CheckCircle2,
  Filter,
  ListOrdered,
  Settings2,
  Send,
  MessageSquare,
  ZoomIn,
  Camera,
  ExternalLink,
  Check,
  Printer
} from 'lucide-react';
import { ProjectClosingModal } from './ProjectClosingModal';
import { MasterWorkflowModal } from './MasterWorkflowModal';
import { ImageZoomModal, ImageZoomItem } from './ImageZoomModal';
import { ProjectPhotoManagerModal } from './ProjectPhotoManagerModal';
import { AutoNotificationPortalModal } from './AutoNotificationPortalModal';
import { FonnteSettingsModal } from './FonnteSettingsModal';
import { sendClientProgressWA, getFonnteSettings } from '../utils/fonnte';
import { compressBase64Image } from '../utils/imageCompressor';
import { downloadMasterSchedulePDF } from '../utils/masterSchedulePdf';
import { Bot } from 'lucide-react';

export const ProductionKanban: React.FC = () => {
  const { 
    kanbanStages, 
    projects, 
    vendors, 
    spks,
    bomItems,
    updateProjectKanbanStage, 
    updateProject,
    addKanbanStage, 
    deleteKanbanStage,
    userRole,
    currentUser,
    activeVendorId
  } = useERP();

  const [isAddStageModalOpen, setIsAddStageModalOpen] = useState(false);
  const [isMasterWorkflowModalOpen, setIsMasterWorkflowModalOpen] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('bg-slate-100 text-slate-800 border-slate-300');
  const [closingProjectId, setClosingProjectId] = useState<string | null>(null);
  const [photoManagerProjectId, setPhotoManagerProjectId] = useState<string | null>(null);
  const [adminVendorFilter, setAdminVendorFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'kanban' | 'master_schedule'>('kanban');
  const [bomLockAlertProject, setBomLockAlertProject] = useState<Project | null>(null);

  // Auto Notification Portal & Fonnte Modal State
  const [isAutoNotifPortalOpen, setIsAutoNotifPortalOpen] = useState(false);
  const [isFonnteSettingsModalOpen, setIsFonnteSettingsModalOpen] = useState(false);

  // Image Zoom Modal State
  const [zoomImages, setZoomImages] = useState<ImageZoomItem[] | null>(null);
  const [zoomIndex, setZoomIndex] = useState<number>(0);

  // Confirmation Modal State for Moving Stage
  const [stageMoveConfirm, setStageMoveConfirm] = useState<{
    projectId: string;
    targetStageId: string;
    proj: Project;
    currentStageName: string;
    targetStageName: string;
    isForward: boolean;
  } | null>(null);

  // Stage Move Handler with Strict Business Flow Validation (BOM Check & Role Security)
  const handleStageMove = (projectId: string, targetStageId: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;

    const currentStageIndex = kanbanStages.findIndex(s => s.id === proj.kanbanStageId);
    const targetStageIndex = kanbanStages.findIndex(s => s.id === targetStageId);

    // Security Check 1: Non-admin CANNOT move backwards
    if (!isAdmin && targetStageIndex < currentStageIndex) {
      alert('Akses Ditolak: Role Penjahit / Vendor tidak memiliki izin untuk memundurkan stage workflow.');
      return;
    }

    // Security Check 2: Non-admin can ONLY move forward if the CURRENT stage is within their role domain
    const currentStageObj = kanbanStages[currentStageIndex];
    if (!isAdmin && currentStageObj && !canUserEditStage(currentStageObj)) {
      alert(`Akses Ditolak: Anda tidak memiliki wewenang untuk mengubah status di tahap "${currentStageObj.name}".`);
      return;
    }

    const projectBOM = bomItems.filter(b => b.projectId === projectId);

    // Enforce business rule: Cannot move past Stage #1 if BOM has not been input!
    if (targetStageIndex > 0 && projectBOM.length === 0) {
      setBomLockAlertProject(proj);
      return;
    }

    const targetStageObj = kanbanStages.find(s => s.id === targetStageId);
    const isForward = targetStageIndex > currentStageIndex;

    setStageMoveConfirm({
      projectId,
      targetStageId,
      proj,
      currentStageName: currentStageObj?.name || 'Tahap Awal',
      targetStageName: targetStageObj?.name || 'Tahap Selanjutnya',
      isForward
    });
  };

  const executeStageMove = (projectId: string, targetStageId: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;

    updateProjectKanbanStage(projectId, targetStageId);

    // Auto-Send WA to Customer on Kanban Movement if Enabled
    const fonnteSettings = getFonnteSettings();
    if (fonnteSettings.autoSendClientProgress && proj.customerPhone) {
      const targetStageObj = kanbanStages.find(s => s.id === targetStageId);
      const stageName = targetStageObj?.name || 'Proses Produksi';
      const publicTrackingUrl = `${window.location.origin}${window.location.pathname}?track=${encodeURIComponent(proj.projectNo || proj.quotationNo || proj.id)}`;

      sendClientProgressWA(
        {
          projectName: proj.projectName,
          customerName: proj.customerName,
          customerPhone: proj.customerPhone,
          deadline: proj.deadline,
          projectNo: proj.projectNo,
          quotationNo: proj.quotationNo,
          trackingUrl: publicTrackingUrl
        },
        stageName,
        `Status produksi bergerak ke ${stageName}`,
        false // background auto-trigger (no manual window.open)
      ).then(res => {
        if (res.success) {
          console.log(`Auto WA update progress ke client ${proj.customerName} via Fonnte berhasil.`);
        } else {
          console.warn(`Fonnte API response for ${proj.customerName}: ${res.message}`);
        }
      }).catch(err => {
        console.error('Auto WA update progress error:', err);
      });
    }

    setStageMoveConfirm(null);
  };

  // Master Schedule Modal State
  const [scheduleEditingProject, setScheduleEditingProject] = useState<Project | null>(null);
  const [tempStageDeadlines, setTempStageDeadlines] = useState<{ [stageId: string]: string }>({});

  const isAdmin = userRole === 'Owner' || userRole === 'Finance' || userRole === 'Admin';

  // Identify current vendor account
  const getVendorObjForCurrentUser = () => {
    if (currentUser?.vendorId) {
      return vendors.find(v => v.id === currentUser.vendorId);
    }
    if (activeVendorId) {
      return vendors.find(v => v.id === activeVendorId);
    }
    if (currentUser?.name) {
      return vendors.find(v => v.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim());
    }
    return undefined;
  };

  const userVendorObj = getVendorObjForCurrentUser();
  const vendorType = userVendorObj?.type || '';

  // Filter projects by vendor assignment (Privacy Protection)
  const visibleProjects = projects.filter(proj => {
    if (isAdmin) {
      if (adminVendorFilter === 'all') return true;
      return (
        proj.vendorJahitId === adminVendorFilter ||
        proj.vendorBordirId === adminVendorFilter ||
        spks.some(s => s.projectId === proj.id && s.vendorId === adminVendorFilter)
      );
    }

    // Vendor / Worker Role Isolation
    if (userVendorObj) {
      const vId = userVendorObj.id;
      const isAssigned = (
        proj.vendorJahitId === vId ||
        proj.vendorBordirId === vId ||
        spks.some(s => s.projectId === proj.id && (s.vendorId === vId || s.vendorName.toLowerCase().trim() === userVendorObj.name.toLowerCase().trim()))
      );
      return isAssigned;
    }

    // Fallback if no explicit vendorObj linked
    if (currentUser?.name) {
      const uName = currentUser.name.toLowerCase();
      return spks.some(s => s.projectId === proj.id && s.vendorName.toLowerCase().includes(uName));
    }

    return true;
  });

  // Role permissions per stage
  const canUserEditStage = (stage: KanbanStage): boolean => {
    if (isAdmin) return true;

    const sId = stage.id.toLowerCase();
    const sName = stage.name.toLowerCase();

    // Penjahit / Vendor Jahit
    if (userRole === 'Karyawan Jahit' || vendorType === 'Jahit' || vendorType === 'Konveksi') {
      return (
        sId.includes('potong') || sName.includes('potong') ||
        sId.includes('jahit') || sName.includes('jahit') ||
        sId.includes('qc') || sName.includes('qc') || sName.includes('finishing')
      );
    }

    // Operator Sablon / Vendor Sablon
    if (userRole === 'Karyawan Sablon' || vendorType === 'Sablon') {
      return sId.includes('sablon') || sName.includes('sablon') || sName.includes('dtf');
    }

    // Operator Bordir / Vendor Bordir
    if (userRole === 'Karyawan Bordir' || vendorType === 'Bordir') {
      return sId.includes('bordir') || sName.includes('bordir') || sName.includes('embroidery');
    }

    if (userRole === 'Vendor') {
      if (vendorType === 'Sablon') return sId.includes('sablon') || sName.includes('sablon');
      if (vendorType === 'Bordir') return sId.includes('bordir') || sName.includes('bordir');
      return (
        sId.includes('potong') || sName.includes('potong') ||
        sId.includes('jahit') || sName.includes('jahit') ||
        sId.includes('qc') || sName.includes('qc') || sName.includes('finishing')
      );
    }

    return false;
  };

  const getStageAllowedRoleLabel = (stageId: string, stageName: string) => {
    const sId = stageId.toLowerCase();
    const sName = stageName.toLowerCase();

    if (sId.includes('backlog') || sId.includes('material') || sName.includes('backlog') || sName.includes('material')) {
      return { label: 'Owner / Admin', color: 'bg-amber-500/10 text-amber-300 border-amber-500/30' };
    }
    if (sId.includes('potong') || sName.includes('potong')) {
      return { label: 'Penjahit / Cutting', color: 'bg-orange-500/10 text-orange-300 border-orange-500/30' };
    }
    if (sId.includes('bordir') || sName.includes('bordir')) {
      return { label: 'Bordir Komputer', color: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30' };
    }
    if (sId.includes('sablon') || sName.includes('sablon')) {
      return { label: 'Operator Sablon', color: 'bg-purple-500/10 text-purple-300 border-purple-500/30' };
    }
    if (sId.includes('jahit') || sName.includes('jahit')) {
      return { label: 'Penjahit / Konveksi', color: 'bg-blue-500/10 text-blue-300 border-blue-500/30' };
    }
    if (sId.includes('qc') || sName.includes('qc') || sName.includes('finishing')) {
      return { label: 'QC & Finishing', color: 'bg-teal-500/10 text-teal-300 border-teal-500/30' };
    }
    if (sId.includes('done') || sId.includes('packing') || sName.includes('kirim') || sName.includes('delivery')) {
      return { label: 'Owner Delivery', color: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' };
    }

    return { label: 'Disesuaikan Role', color: 'bg-slate-800 text-slate-300 border-slate-700' };
  };

  const handleAddStageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;
    addKanbanStage(newStageName, newStageColor);
    setNewStageName('');
    setIsAddStageModalOpen(false);
  };

  const getVendorName = (vendorId?: string) => {
    if (!vendorId) return '-';
    return vendors.find(v => v.id === vendorId)?.name || '-';
  };

  // Open Master Schedule Editor Modal for a project
  const openMasterScheduleModal = (proj: Project) => {
    if (!isAdmin) return;
    setScheduleEditingProject(proj);
    setTempStageDeadlines(proj.stageDeadlines || {});
  };

  // Auto calculate sub-deadlines backwards from final project deadline
  const autoCalculateSubDeadlines = () => {
    if (!scheduleEditingProject?.deadline) return;

    const finalDate = new Date(scheduleEditingProject.deadline);
    const totalStages = kanbanStages.length;
    const computed: { [stageId: string]: string } = {};

    kanbanStages.forEach((stage, idx) => {
      // Days offset before final deadline
      const daysBeforeFinal = (totalStages - 1 - idx) * 2;
      const stageDate = new Date(finalDate);
      stageDate.setDate(stageDate.getDate() - daysBeforeFinal);
      computed[stage.id] = stageDate.toISOString().split('T')[0];
    });

    setTempStageDeadlines(computed);
  };

  const saveMasterSchedule = () => {
    if (!scheduleEditingProject) return;
    updateProject(scheduleEditingProject.id, {
      stageDeadlines: tempStageDeadlines
    });
    setScheduleEditingProject(null);
  };

  // Direct photo upload handler for card in Kanban
  const handleCardPhotoUpload = async (proj: Project, file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      if (e.target?.result) {
        const compressed = await compressBase64Image(e.target.result as string, 1000, 1000, 0.7);
        const existingPhotos = (proj as any).photoUrls || [];
        const updatedPhotos = [compressed, ...existingPhotos];
        const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
        const stageName = stageObj?.name || 'Proses Produksi';

        const newLog = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          title: `Upload Foto QC: ${stageName}`,
          status: 'IN_PRODUCTION',
          locationOrDept: stageName,
          message: `Foto bukti pengerjaan / QC untuk stage ${stageName} telah diunggah dari Kanban.`,
          createdBy: userRole || 'Operator Workstation',
          trackingNo: proj.projectNo || proj.quotationNo,
          photoUrls: [compressed]
        };

        const updatedLogs = [newLog, ...(proj.progressLogs || [])];

        updateProject(proj.id, {
          photoUrls: updatedPhotos,
          progressLogs: updatedLogs
        });

        alert(`Foto QC berhasil diunggah untuk pesanan ${proj.projectName}!`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Sub-deadline status calculator for card badges
  const getSubDeadlineBadge = (proj: Project, stageId: string) => {
    const targetStr = proj.stageDeadlines?.[stageId];
    if (!targetStr) {
      if (!isAdmin) return null;
      return (
        <button
          onClick={() => openMasterScheduleModal(proj)}
          className="text-[10px] text-slate-500 hover:text-amber-300 flex items-center gap-1 font-mono transition-colors"
          title="Atur Target Sub-Deadline Process"
        >
          <Calendar className="w-3 h-3 text-slate-600" />
          <span>Set Target</span>
        </button>
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetStr);
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return isAdmin ? (
        <button
          onClick={() => openMasterScheduleModal(proj)}
          className="bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 animate-pulse"
          title={`Target Pengerjaan: ${targetStr} (Overdue ${Math.abs(diffDays)} Hari)`}
        >
          <AlertTriangle className="w-3 h-3 text-rose-400" />
          <span>Overdue {Math.abs(diffDays)}H ({targetStr})</span>
        </button>
      ) : (
        <span
          className="bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 animate-pulse"
          title={`Target Pengerjaan: ${targetStr}`}
        >
          <AlertTriangle className="w-3 h-3 text-rose-400" />
          <span>Overdue {Math.abs(diffDays)}H ({targetStr})</span>
        </span>
      );
    } else if (diffDays === 0) {
      return isAdmin ? (
        <button
          onClick={() => openMasterScheduleModal(proj)}
          className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1"
          title={`Target Pengerjaan: ${targetStr} (Deadline Hari Ini)`}
        >
          <Clock className="w-3 h-3 text-amber-400" />
          <span>Target Hari Ini ({targetStr})</span>
        </button>
      ) : (
        <span
          className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1"
          title={`Target Pengerjaan: ${targetStr}`}
        >
          <Clock className="w-3 h-3 text-amber-400" />
          <span>Target Hari Ini ({targetStr})</span>
        </span>
      );
    } else {
      return isAdmin ? (
        <button
          onClick={() => openMasterScheduleModal(proj)}
          className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-semibold flex items-center gap-1 hover:border-emerald-400 transition-colors"
          title={`Target Pengerjaan: ${targetStr}`}
        >
          <Calendar className="w-3 h-3 text-emerald-400" />
          <span>Target: {targetStr} ({diffDays}H lagi)</span>
        </button>
      ) : (
        <span
          className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-semibold flex items-center gap-1"
          title={`Target Pengerjaan: ${targetStr}`}
        >
          <Calendar className="w-3 h-3 text-emerald-400" />
          <span>Target: {targetStr} ({diffDays}H lagi)</span>
        </span>
      );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-md">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Kanban className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <span>Jadwal Produksi (Workflow & Master Schedule)</span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Monitoring pengerjaan order per tahap proses produksi dengan otorisasi khusus role vendor dan master sub-deadline target.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls & Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setActiveTab('kanban')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'kanban' 
                  ? 'bg-amber-500 text-slate-950 shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Board Kanban</span>
            </button>
            <button
              onClick={() => setActiveTab('master_schedule')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'master_schedule' 
                  ? 'bg-amber-500 text-slate-950 shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Master Schedule Sub-Deadline</span>
            </button>
          </div>

          <button
            onClick={() => setIsAutoNotifPortalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold px-3 py-1.5 rounded-xl transition-colors text-xs shadow-sm"
            title="Atur Auto Follow-up Client & Multi-Vendor Daily Schedule Reminders"
          >
            <Bot className="w-4 h-4 text-amber-400 animate-pulse" />
            <span>🤖 Portal Auto-Chat & Reminders</span>
          </button>

          {userRole === 'Owner' && (
            <button
              onClick={() => setIsMasterWorkflowModalOpen(true)}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-1.5 rounded-xl transition-colors text-xs shadow-md"
            >
              <Settings2 className="w-4 h-4" />
              <span>Master Workflow Manager</span>
            </button>
          )}
        </div>
      </div>

      {/* Security Banner & Multi-Vendor Filter */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <span className="font-bold text-emerald-400 block">
              {!isAdmin 
                ? `Proteksi Rahasia Vendor: ${userVendorObj?.name || currentUser?.name || 'Vendor Active'}`
                : 'Otorisasi Flow Proses & Master Schedule Central'}
            </span>
            <span className="text-slate-400 text-[11px]">
              {!isAdmin 
                ? `Hanya menampilkan jadwal pengerjaan yang ditugaskan khusus untuk konveksi ${userVendorObj?.name || currentUser?.name}.`
                : 'Pilih filter vendor untuk meninjau jadwal spesifik masing-masing mitra konveksi.'}
            </span>
          </div>
        </div>

        {/* Vendor Filter for Owner/Finance */}
        {isAdmin && (
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-xs shrink-0">
            <Filter className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400 font-semibold">Filter Vendor:</span>
            <select
              value={adminVendorFilter}
              onChange={(e) => setAdminVendorFilter(e.target.value)}
              className="bg-slate-900 text-amber-300 font-bold px-2.5 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="all">Semua Vendor ({projects.length} Total Order)</option>
              {vendors.map(v => {
                const count = projects.filter(p => p.vendorJahitId === v.id || p.vendorBordirId === v.id).length;
                return (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.type}) — {count} Order
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {/* ================= VIEW TAB 1: KANBAN BOARD FLOW ================= */}
      {activeTab === 'kanban' && (
        <div className="overflow-x-auto pb-6">
          <div className="flex items-start gap-4 min-w-max">
            {kanbanStages.map((stage) => {
              const stageProjects = visibleProjects.filter(p => p.kanbanStageId === stage.id);
              const isEditableByRole = canUserEditStage(stage);
              const stageRoleInfo = getStageAllowedRoleLabel(stage.id, stage.name);

              return (
                <div 
                  key={stage.id} 
                  className={`w-80 bg-slate-900 border rounded-2xl flex flex-col max-h-[78vh] shadow-lg shrink-0 transition-all ${
                    isEditableByRole ? 'border-slate-800' : 'border-slate-800/60 opacity-95'
                  }`}
                >
                  
                  {/* Stage Column Header */}
                  <div className="p-3.5 border-b border-slate-800 bg-slate-950/70 rounded-t-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${stage.color.split(' ')[0]}`}></span>
                        <h3 className="font-bold text-sm text-white">{stage.name}</h3>
                        <span className="text-xs bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full border border-slate-700">
                          {stageProjects.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {!isEditableByRole && (
                          <span className="text-[10px] bg-slate-800 text-slate-400 font-medium px-2 py-0.5 rounded flex items-center gap-1 border border-slate-700/60" title={`Tahap ini khusus role terkait.`}>
                            <Lock className="w-3 h-3 text-slate-500" /> Read-only
                          </span>
                        )}

                        {userRole === 'Owner' && kanbanStages.length > 3 && (
                          <button
                            onClick={() => {
                              if (confirm(`Hapus stage "${stage.name}"? Project di dalamnya akan dipindahkan.`)) {
                                deleteKanbanStage(stage.id);
                              }
                            }}
                            className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                            title="Hapus Stage"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Stage Role Permission Tag */}
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`px-2 py-0.5 rounded border font-semibold ${stageRoleInfo.color}`}>
                        Role: {stageRoleInfo.label}
                      </span>
                    </div>
                  </div>

                  {/* Stage Cards List */}
                  <div className="p-3 space-y-3 overflow-y-auto flex-1">
                    {stageProjects.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-600 border border-dashed border-slate-800/80 rounded-xl">
                        Tidak ada project di tahap ini
                      </div>
                    ) : (
                      stageProjects.map((proj) => {
                        const currentStageIndex = kanbanStages.findIndex(s => s.id === stage.id);
                        const prevStage = kanbanStages[currentStageIndex - 1];
                        const nextStage = kanbanStages[currentStageIndex + 1];

                        // STRICT ROLE SECURITY RULES:
                        // 1. Moving Prev (backward): STRICTLY FOR ADMIN / OWNER ONLY.
                        const canMovePrev = isAdmin && !!prevStage;

                        // 2. Moving Next (forward): Allowed for Admin OR if current stage is authorized for user's role.
                        const canMoveNext = !!nextStage && (isAdmin || isEditableByRole);

                        return (
                          <div 
                            key={proj.id} 
                            className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-all shadow-sm space-y-3 relative group"
                          >
                            {/* Project Header */}
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">
                                  {proj.salesOrderNo || proj.quotationNo}
                                </span>
                                {proj.stageDeadlines && (
                                  <div>
                                    {getSubDeadlineBadge(proj, stage.id)}
                                  </div>
                                )}
                              </div>

                              <h4 className="font-bold text-white text-sm leading-snug line-clamp-2 mt-0.5">
                                {proj.projectName}
                              </h4>
                              <p className="text-xs text-slate-400">{proj.customerName} ({proj.companyName || '-'})</p>
                            </div>

                            {/* Item Summary */}
                            <div className="text-xs text-slate-300 bg-slate-900/90 p-2 rounded-lg border border-slate-800/70">
                              {proj.items.map(i => `${i.productName} (${i.qty} pcs)`).join(', ')}
                            </div>

                            {/* Vendor Assignment & Sub-Deadline Quick Info */}
                            <div className="space-y-1 text-[11px] text-slate-400">
                              <div className="flex items-center justify-between text-[10px]">
                                <span>Vendor Jahit: <strong className="text-slate-200">{getVendorName(proj.vendorJahitId)}</strong></span>
                                <span>Bordir: <strong className="text-slate-200">{getVendorName(proj.vendorBordirId)}</strong></span>
                              </div>

                              <div className="flex items-center justify-between pt-1 border-t border-slate-900">
                                <span className="flex items-center gap-1 text-slate-300 font-mono text-[10px]">
                                  <Clock className="w-3 h-3 text-amber-400" /> Deadline Final: {proj.deadline}
                                </span>

                                {!proj.stageDeadlines && (
                                  <div>{getSubDeadlineBadge(proj, stage.id)}</div>
                                )}
                              </div>
                            </div>

                            {/* Project Attachments & Desain Zoom Preview */}
                            {proj.attachments && proj.attachments.length > 0 && (
                              <div className="space-y-1">
                                <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                  <span>Desain & Artwork ({proj.attachments.length})</span>
                                  <span className="text-amber-400 font-medium text-[9px]">🔍 Perbesar</span>
                                </div>
                                <div className="flex gap-1.5 overflow-x-auto pb-1">
                                  {proj.attachments.map((att, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => {
                                        if (att.fileUrl) {
                                          setZoomImages(proj.attachments.map(a => ({
                                            url: a.fileUrl,
                                            title: `${proj.projectName} - ${a.fileName}`
                                          })));
                                          setZoomIndex(idx);
                                        }
                                      }}
                                      className="group relative border border-slate-800 hover:border-amber-500 rounded-lg overflow-hidden shrink-0 bg-slate-900 cursor-pointer"
                                    >
                                      {att.fileUrl ? (
                                        <div className="relative">
                                          <img src={att.fileUrl} alt={att.fileName} className="h-12 w-12 object-cover" />
                                          <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                                            <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="h-12 w-12 flex items-center justify-center text-[9px] text-slate-500">
                                          File
                                        </div>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Quick Link & Photo Upload for Public Customer Tracking & QC Photos */}
                            {(() => {
                              const qcPhotos = Array.from(new Set([
                                ...(proj.photoUrls || []),
                                ...((proj.progressLogs || []).flatMap(l => l.photoUrls || []))
                              ]));

                              return (
                                <div className="space-y-1.5 pt-1 border-t border-slate-800/60">
                                  {qcPhotos.length > 0 && (
                                    <div className="space-y-1">
                                      <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                        <span className="flex items-center gap-1 font-semibold text-amber-400">
                                          <Camera className="w-3 h-3" /> Foto QC ({qcPhotos.length})
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setPhotoManagerProjectId(proj.id)}
                                          className="text-[9.5px] font-bold text-amber-300 hover:text-amber-200 underline"
                                        >
                                          Kelola / Hapus
                                        </button>
                                      </div>
                                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                                        {qcPhotos.slice(0, 4).map((imgUrl, pIdx) => (
                                          <div key={pIdx} className="group/qc relative shrink-0 w-11 h-11 rounded-lg overflow-hidden border border-slate-800 bg-slate-900">
                                            <img src={imgUrl} alt="QC" className="w-full h-full object-cover" />
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                if (window.confirm('Hapus foto QC ini?')) {
                                                  const newUrls = (proj.photoUrls || []).filter(u => u !== imgUrl);
                                                  const newLogs = (proj.progressLogs || []).map(l => ({
                                                    ...l,
                                                    photoUrls: (l.photoUrls || []).filter(u => u !== imgUrl)
                                                  }));
                                                  updateProject(proj.id, { photoUrls: newUrls, progressLogs: newLogs });
                                                }
                                              }}
                                              className="absolute inset-0 bg-rose-950/80 text-rose-300 opacity-0 group-hover/qc:opacity-100 flex items-center justify-center transition-opacity"
                                              title="Hapus Foto"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        ))}
                                        {qcPhotos.length > 4 && (
                                          <button
                                            type="button"
                                            onClick={() => setPhotoManagerProjectId(proj.id)}
                                            className="shrink-0 w-11 h-11 rounded-lg border border-slate-800 bg-slate-900 text-amber-400 text-[10px] font-bold flex items-center justify-center"
                                          >
                                            +{qcPhotos.length - 4}
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-1.5">
                                    <label className="flex-1 py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-amber-300 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer" title="Upload Foto QC / Bukti Produksi untuk Customer">
                                      <Camera className="w-3.5 h-3.5 text-amber-400" />
                                      <span>+ Upload Foto QC</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) handleCardPhotoUpload(proj, file);
                                        }}
                                      />
                                    </label>

                                    <button
                                      type="button"
                                      onClick={() => setPhotoManagerProjectId(proj.id)}
                                      className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-amber-300 hover:text-amber-200 border border-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
                                      title="Kelola & Hapus Foto QC"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                    </button>

                                    <a
                                      href={`?track=${encodeURIComponent(proj.projectNo || proj.quotationNo || proj.id)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors shrink-0"
                                      title="Buka Portal Tracking Public"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                                    </a>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Closing & Material Quick Action (Admin Only) */}
                            {isAdmin && (
                              <button
                                onClick={() => setClosingProjectId(proj.id)}
                                className="w-full py-1.5 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                <span>Cek Material & Closing Biaya</span>
                              </button>
                            )}

                            {/* Stage Navigation Arrows */}
                            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs gap-1">
                              {prevStage ? (
                                canMovePrev ? (
                                  <button
                                    onClick={() => handleStageMove(proj.id, prevStage.id)}
                                    className="min-h-[38px] px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors flex items-center font-medium"
                                    title={`Mundur ke: ${prevStage.name}`}
                                  >
                                    <MoveLeft className="w-4 h-4 mr-1 text-amber-400 shrink-0" />
                                    <span className="text-[11px]">{prevStage.name.split(' ')[0]}</span>
                                  </button>
                                ) : (
                                  <span className="text-slate-600 flex items-center cursor-not-allowed text-[11px] px-2 py-1">
                                    <Lock className="w-3.5 h-3.5 mr-1 text-slate-600" /> {prevStage.name.split(' ')[0]}
                                  </span>
                                )
                              ) : <div></div>}

                              {isAdmin && (
                                <button
                                  onClick={() => openMasterScheduleModal(proj)}
                                  className="min-h-[38px] px-2 py-1.5 text-slate-400 hover:text-amber-300 transition-colors"
                                  title="Atur Master Schedule Stage Deadline"
                                >
                                  <Calendar className="w-4 h-4" />
                                </button>
                              )}

                              {nextStage ? (
                                canMoveNext ? (
                                  <button
                                    onClick={() => handleStageMove(proj.id, nextStage.id)}
                                    className="min-h-[38px] px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg transition-colors flex items-center font-bold"
                                    title={`Maju ke: ${nextStage.name}`}
                                  >
                                    <span className="text-[11px]">Maju {nextStage.name.split(' ')[0]}</span>
                                    <MoveRight className="w-4 h-4 ml-1 text-emerald-400 shrink-0" />
                                  </button>
                                ) : (
                                  <span className="text-slate-600 flex items-center cursor-not-allowed text-[11px] px-2 py-1">
                                    {nextStage.name.split(' ')[0]} <Lock className="w-3.5 h-3.5 ml-1 text-slate-600" />
                                  </span>
                                )
                              ) : null}
                            </div>

                          </div>
                        );
                      })
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= VIEW TAB 2: MASTER SCHEDULE SUB-DEADLINE MATRIX ================= */}
      {activeTab === 'master_schedule' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ListOrdered className="w-5 h-5 text-amber-400" />
                <span>Master Schedule & Sub-Deadline Matriks</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Target waktu pengerjaan rinci untuk tiap tahap proses (Belanja Bahan, Potong, Bordir/Sablon, Jahit, QC, Delivery).
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const selectedVendorObj = vendors.find(v => v.id === adminVendorFilter);
                const filterLabel = adminVendorFilter !== 'all' ? selectedVendorObj?.name : 'Semua Vendor';
                downloadMasterSchedulePDF(visibleProjects, kanbanStages, vendors, filterLabel);
              }}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl transition-all text-xs shadow-md shrink-0 cursor-pointer"
              title="Download PDF Matriks Master Schedule Produksi & Sub-Deadline"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Cetak PDF Master Schedule</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-max">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                  <th className="p-3">Order & Project</th>
                  <th className="p-3">Vendor Jahit</th>
                  <th className="p-3">Deadline Final</th>
                  <th className="p-3">Tahap Saat Ini</th>
                  {kanbanStages.map(s => (
                    <th key={s.id} className="p-3 text-center border-l border-slate-800/50">
                      {s.name}
                    </th>
                  ))}
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {visibleProjects.length === 0 ? (
                  <tr>
                    <td colSpan={5 + kanbanStages.length} className="p-8 text-center text-slate-500">
                      Belum ada order produksi yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  visibleProjects.map((proj) => {
                    const currentStageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
                    return (
                      <tr key={proj.id} className="hover:bg-slate-950/40 transition-colors">
                        <td className="p-3">
                          <span className="font-mono font-bold text-amber-400 text-[11px] block">
                            {proj.salesOrderNo || proj.quotationNo}
                          </span>
                          <span className="font-bold text-white text-xs leading-snug block">
                            {proj.projectName}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {proj.customerName}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-slate-300">
                          {getVendorName(proj.vendorJahitId)}
                        </td>
                        <td className="p-3 font-mono font-bold text-amber-300">
                          {proj.deadline}
                        </td>
                        <td className="p-3">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                            {currentStageObj?.name || proj.kanbanStageId}
                          </span>
                        </td>

                        {/* Stage Sub-Deadline Columns */}
                        {kanbanStages.map(s => {
                          const target = proj.stageDeadlines?.[s.id];
                          const isCurrentStage = proj.kanbanStageId === s.id;
                          return (
                            <td 
                              key={s.id} 
                              className={`p-3 text-center border-l border-slate-800/50 font-mono text-[11px] ${
                                isCurrentStage ? 'bg-amber-500/10 font-bold' : ''
                              }`}
                            >
                              {target ? (
                                <span className={isCurrentStage ? 'text-amber-300 font-bold' : 'text-slate-300'}>
                                  {target}
                                </span>
                              ) : (
                                <span className="text-slate-600">-</span>
                              )}
                            </td>
                          );
                        })}

                        <td className="p-3 text-right">
                          {isAdmin ? (
                            <button
                              onClick={() => openMasterScheduleModal(proj)}
                              className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg font-semibold text-[11px] transition-colors"
                            >
                              Edit Schedule
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 italic">Read-only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MASTER SCHEDULE EDIT MODAL ================= */}
      {scheduleEditingProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-400" />
                  <span>Setup Master Sub-Deadline Schedule</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {scheduleEditingProject.projectName} ({scheduleEditingProject.salesOrderNo || scheduleEditingProject.quotationNo})
                </p>
              </div>
              <button onClick={() => setScheduleEditingProject(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Deadline Final Project: </span>
                  <strong className="text-amber-300 font-mono text-sm">{scheduleEditingProject.deadline}</strong>
                </div>
                <button
                  type="button"
                  onClick={autoCalculateSubDeadlines}
                  className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                  title="Hitung otomatis target tanggal tiap tahap berdasarkan deadline akhir"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>⚡ Auto-Generate Schedule</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Target Date Per Stage Process:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {kanbanStages.map((stage) => {
                  const roleTag = getStageAllowedRoleLabel(stage.id, stage.name);
                  return (
                    <div key={stage.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${stage.color.split(' ')[0]}`}></span>
                          {stage.name}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded border ${roleTag.color}`}>
                          {roleTag.label}
                        </span>
                      </div>

                      <input
                        type="date"
                        value={tempStageDeadlines[stage.id] || ''}
                        onChange={(e) => setTempStageDeadlines({
                          ...tempStageDeadlines,
                          [stage.id]: e.target.value
                        })}
                        className="w-full bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setScheduleEditingProject(null)}
                className="px-4 py-2 text-slate-400 hover:text-white text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveMasterSchedule}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Master Schedule</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Add Stage Modal */}
      {isAddStageModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Tambah Tahap Workflow Produksi</h3>
              <button onClick={() => setIsAddStageModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStageSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Nama Tahapan Baru</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Washing / Quality Control 2"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Warna Badge</label>
                <select
                  value={newStageColor}
                  onChange={(e) => setNewStageColor(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="bg-slate-100 text-slate-800 border-slate-300">Slate Default</option>
                  <option value="bg-amber-100 text-amber-800 border-amber-300">Amber Warning</option>
                  <option value="bg-purple-100 text-purple-800 border-purple-300">Purple Sablon</option>
                  <option value="bg-emerald-100 text-emerald-800 border-emerald-300">Emerald Success</option>
                  <option value="bg-blue-100 text-blue-800 border-blue-300">Blue Process</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddStageModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Tahap
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Closing & Material Reconciliation Modal */}
      {closingProjectId && (
        <ProjectClosingModal
          projectId={closingProjectId}
          isOpen={!!closingProjectId}
          onClose={() => setClosingProjectId(null)}
        />
      )}

      {/* Master Workflow Manager Modal */}
      <MasterWorkflowModal
        isOpen={isMasterWorkflowModalOpen}
        onClose={() => setIsMasterWorkflowModalOpen(false)}
      />

      {/* BOM Validation Lock Alert Modal */}
      {bomLockAlertProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl shrink-0 animate-bounce">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base leading-snug">
                  WORKFLOW DIKUNCI: BOM Belum Diinput!
                </h3>
                <p className="text-xs text-amber-300 font-semibold mt-0.5">
                  Project: {bomLockAlertProject.projectName} ({bomLockAlertProject.customerName})
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                Sesuai SOP bisnis konveksi yang ketat, sebelum order melaju ke <strong className="text-white">Tahap #2 (Material Purchase / Potong / Jahit / Bordir)</strong>, Owner/Admin <strong className="text-amber-400">WAJIB</strong> menginput rincian BOM (Bahan Kain, Benang, Aksesoris & Estimasi Biaya) terlebih dahulu!
              </p>
              <p className="text-slate-400 text-[11px] pt-1 border-t border-slate-800/80">
                💡 <em>Hal ini dilakukan agar HPP aktual tercatat presisi & tidak terjadi kebocoran keuangan konveksi.</em>
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBomLockAlertProject(null)}
                className="px-4 py-2 text-slate-400 hover:text-white text-xs font-semibold"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setBomLockAlertProject(null);
                  alert(`Silakan buka menu "BOM & Pembelian Material" lalu pilih project "${bomLockAlertProject.projectName}" untuk menginput kebutuhan kain.`);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
              >
                <span>Input BOM Sekarang</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Detail Zoom Viewer Modal */}
      {zoomImages && (
        <ImageZoomModal
          images={zoomImages}
          initialIndex={zoomIndex}
          isOpen={!!zoomImages}
          onClose={() => setZoomImages(null)}
        />
      )}

      {/* Project Photo Manager Modal */}
      {photoManagerProjectId && (
        <ProjectPhotoManagerModal
          projectId={photoManagerProjectId}
          onClose={() => setPhotoManagerProjectId(null)}
        />
      )}

      {/* Auto Notification & Daily Schedule Reminders Portal Modal */}
      {isAutoNotifPortalOpen && (
        <AutoNotificationPortalModal
          onClose={() => setIsAutoNotifPortalOpen(false)}
          onOpenFonnteSettings={() => {
            setIsAutoNotifPortalOpen(false);
            setIsFonnteSettingsModalOpen(true);
          }}
        />
      )}

      {/* Fonnte Settings Modal */}
      {isFonnteSettingsModalOpen && (
        <FonnteSettingsModal
          onClose={() => setIsFonnteSettingsModalOpen(false)}
        />
      )}

      {/* Stage Move Confirmation Modal */}
      {stageMoveConfirm && (() => {
        const fonnteSettings = getFonnteSettings();
        const willTriggerAutoWA = fonnteSettings.autoSendClientProgress && !!stageMoveConfirm.proj.customerPhone;

        return (
          <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-2xl shrink-0 ${stageMoveConfirm.isForward ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">Konfirmasi Perubahan Tahap Produksi</h3>
                  <p className="text-xs text-slate-400">
                    Apakah Anda yakin ingin {stageMoveConfirm.isForward ? 'memajukan' : 'memundurkan'} tahap pengerjaan untuk order ini?
                  </p>
                </div>
              </div>

              {/* Project Details & Stage Transition */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">
                    {stageMoveConfirm.proj.salesOrderNo || stageMoveConfirm.proj.quotationNo || stageMoveConfirm.proj.projectNo}
                  </span>
                  <h4 className="font-bold text-white text-sm">{stageMoveConfirm.proj.projectName}</h4>
                  <p className="text-xs text-slate-400">Customer: {stageMoveConfirm.proj.customerName}</p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700/60 text-slate-300 font-medium">
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Dari Tahap</span>
                    {stageMoveConfirm.currentStageName}
                  </div>

                  <MoveRight className="w-5 h-5 text-amber-400 shrink-0 mx-2" />

                  <div className="bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-300 font-bold">
                    <span className="text-[10px] text-emerald-500/80 block uppercase font-bold">Ke Tahap</span>
                    {stageMoveConfirm.targetStageName}
                  </div>
                </div>
              </div>

              {/* Auto-WA Notification Notice */}
              <div className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${willTriggerAutoWA ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200' : 'bg-slate-800/60 border-slate-700/60 text-slate-300'}`}>
                <Bot className={`w-5 h-5 shrink-0 mt-0.5 ${willTriggerAutoWA ? 'text-emerald-400' : 'text-slate-400'}`} />
                <div>
                  {willTriggerAutoWA ? (
                    <>
                      <strong className="text-emerald-400 block font-bold mb-0.5">📲 Auto-WA Customer AKTIF</strong>
                      Update progress & link tracking publik akan <strong>langsung terkirim otomatis</strong> ke WhatsApp pelanggan (<strong>{stageMoveConfirm.proj.customerName}</strong> - {stageMoveConfirm.proj.customerPhone}) via Fonnte.
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-200 block font-bold mb-0.5">ℹ️ Auto-WA Customer Non-Aktif</strong>
                      Auto-WA tidak diaktifkan / nomor WhatsApp pelanggan belum terdaftar, sehingga tidak ada pesan otomatis yang dikirim ke pelanggan.
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStageMoveConfirm(null)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => executeStageMove(stageMoveConfirm.projectId, stageMoveConfirm.targetStageId)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Ya, Update Tahap & Kirim Progress</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};
