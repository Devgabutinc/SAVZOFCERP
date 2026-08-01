import React, { useState, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { Project, ProgressLog } from '../types';
import { 
  Search, 
  SearchCheck, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  ExternalLink, 
  Copy, 
  Share2, 
  Sparkles, 
  Phone, 
  Calendar, 
  Package, 
  Camera, 
  X, 
  ZoomIn, 
  ShieldCheck,
  ChevronRight,
  Send
} from 'lucide-react';

interface PublicTrackingPortalProps {
  initialSearchQuery?: string;
  onBackToApp?: () => void;
  isStandalonePublic?: boolean;
}

export const PublicTrackingPortal: React.FC<PublicTrackingPortalProps> = ({
  initialSearchQuery = '',
  onBackToApp,
  isStandalonePublic = false
}) => {
  const { projects, kanbanStages, companyProfile } = useERP();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Parse URL query parameter "?track=..." on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track');
    const query = trackParam || initialSearchQuery;

    if (query) {
      setSearchQuery(query);
      findAndSelectProject(query);
    }
  }, [projects]);

  const findAndSelectProject = (query: string) => {
    const cleanQ = query.trim().toLowerCase();
    if (!cleanQ) return;

    const matched = projects.find(p => {
      const pNo = (p.projectNo || '').toLowerCase();
      const qNo = (p.quotationNo || '').toLowerCase();
      const sNo = (p.salesOrderNo || '').toLowerCase();
      const name = p.projectName.toLowerCase();
      const cust = p.customerName.toLowerCase();
      const phone = (p.customerPhone || '').replace(/[^0-9]/g, '');
      const searchPhone = cleanQ.replace(/[^0-9]/g, '');

      return pNo.includes(cleanQ) || 
             qNo.includes(cleanQ) || 
             sNo.includes(cleanQ) || 
             name.includes(cleanQ) || 
             cust.includes(cleanQ) || 
             (searchPhone.length >= 4 && phone.includes(searchPhone));
    });

    if (matched) {
      setSelectedProject(matched);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    findAndSelectProject(searchQuery);
  };

  const getTrackingUrl = (proj: Project) => {
    const code = proj.projectNo || proj.quotationNo || proj.id;
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?track=${encodeURIComponent(code)}`;
  };

  const handleCopyLink = () => {
    if (!selectedProject) return;
    const url = getTrackingUrl(selectedProject);
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const formatTimestamp = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) + ' WIB';
    } catch {
      return isoStr;
    }
  };

  // Helper to determine stage details & progress percentage
  const getStageInfo = (proj: Project) => {
    const stageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
    const stageIndex = kanbanStages.findIndex(s => s.id === proj.kanbanStageId);
    const totalStages = kanbanStages.length || 6;
    const progressPct = stageIndex >= 0 ? Math.min(100, Math.round(((stageIndex + 1) / totalStages) * 100)) : 50;

    return {
      stageName: stageObj?.name || 'Proses Produksi',
      stageIndex: stageIndex >= 0 ? stageIndex + 1 : 1,
      totalStages,
      progressPct
    };
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950 pb-12">
      
      {/* Top Branding Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 shadow-xl">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <img 
              src={companyProfile?.logoUrl || "/savz-logo.jpg"} 
              alt={companyProfile?.companyName || "savz.ofc"} 
              className="w-10 h-10 rounded-xl object-cover border border-amber-500/40 shadow-lg shadow-amber-500/20 shrink-0"
              referrerPolicy="no-referrer"
            />

            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-black tracking-tight text-white font-mono">
                  {companyProfile?.companyName || "savz.ofc"}
                </h1>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Official Order Portal
                </span>
              </div>
              <p className="text-xs text-amber-400 font-medium">
                {companyProfile?.tagline || "Your Solution For Every Custom Need"}
              </p>
            </div>
          </div>

          {onBackToApp && (
            <button
              onClick={onBackToApp}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all border border-slate-700 flex items-center gap-1"
            >
              <span>← Kembali ke ERP</span>
            </button>
          )}

        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6 flex-1 w-full">
        
        {/* Search Bar Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <SearchCheck className="w-5 h-5 text-amber-400" />
                <span>Cek Resi / Status Order Pesanan</span>
              </h2>
              <p className="text-xs text-slate-400">
                Masukkan Kode Project (contoh: PRJ/2026/07/001) atau No. HP terdaftar.
              </p>
            </div>

            {selectedProject && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-slate-700 transition-all"
                >
                  <Copy className="w-3.5 h-3.5 text-amber-400" />
                  <span>{copiedLink ? 'Link Tersalin! ✅' : 'Salin Link Tracking'}</span>
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Masukkan Kode Project, Quotation, atau No. HP..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold rounded-2xl text-xs shadow-lg shadow-amber-500/20 transition-all shrink-0 flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>Cek Status</span>
            </button>
          </form>
        </div>

        {/* Selected Project Display */}
        {selectedProject ? (() => {
          const { stageName, stageIndex, totalStages, progressPct } = getStageInfo(selectedProject);
          const rawLogs = selectedProject.progressLogs || [];
          const projectCode = selectedProject.projectNo || selectedProject.quotationNo;

          // Guarantee non-empty stages list even if Firestore state is loading
          const effectiveStages = (kanbanStages && kanbanStages.length > 0) ? kanbanStages : [
            { id: 'stage-backlog', name: '1. Backlog / Order' },
            { id: 'stage-material', name: '2. Material Purchase' },
            { id: 'stage-potong', name: '3. Potong' },
            { id: 'stage-bordir', name: '4. Bordir' },
            { id: 'stage-jahit', name: '5. Jahit' },
            { id: 'stage-qc', name: '6. Finishing / QC' },
            { id: 'stage-done', name: '7. Delivery / Kirim' },
          ];

          // Smart log processing & deduplication
          let logs: ProgressLog[] = [];

          const currentStageIdx = effectiveStages.findIndex(s => s.id === selectedProject.kanbanStageId);
          const safeCurrentIdx = currentStageIdx >= 0 ? currentStageIdx : 0;

          if (rawLogs.length > 0) {
            // Filter out old automated system logs for stages ahead of current stage (unless they have custom photos/notes)
            const cleanedRawLogs = rawLogs.filter(log => {
              const logStageIdx = effectiveStages.findIndex(stg => 
                log.title?.includes(stg.name) || log.locationOrDept === stg.name
              );
              
              const hasPhotos = log.photoUrls && log.photoUrls.length > 0;
              const hasCustomNote = log.message && !log.message.startsWith('Status pengerjaan pesanan telah diperbarui ke tahap');

              if (logStageIdx > safeCurrentIdx && !hasPhotos && !hasCustomNote) {
                return false;
              }
              return true;
            });

            // Deduplicate duplicate default automated stage logs (keep the newest one for each stage)
            const seenStageKeys = new Set<string>();
            const deduplicatedLogs: ProgressLog[] = [];

            for (const log of cleanedRawLogs) {
              const isDefaultMessage = log.message?.startsWith('Status pengerjaan pesanan telah diperbarui ke tahap');
              const key = `${log.title || ''}-${log.locationOrDept || ''}`;

              if (isDefaultMessage) {
                if (!seenStageKeys.has(key)) {
                  seenStageKeys.add(key);
                  deduplicatedLogs.push(log);
                }
              } else {
                deduplicatedLogs.push(log);
              }
            }

            logs = deduplicatedLogs;
          }

          // If logs is empty after filtering, generate clean fallback timeline up to safeCurrentIdx with staggered timestamps
          if (logs.length === 0) {
            const fallbackLogs: ProgressLog[] = [];
            const baseTime = new Date(selectedProject.updatedAt || selectedProject.date || Date.now()).getTime();

            for (let i = safeCurrentIdx; i >= 0; i--) {
              const stg = effectiveStages[i];
              if (stg) {
                const staggeredTime = new Date(baseTime - (safeCurrentIdx - i) * 1800000).toISOString();
                fallbackLogs.push({
                  id: `synth-log-${stg.id}`,
                  timestamp: staggeredTime,
                  title: `Tahap: ${stg.name}`,
                  status: i === effectiveStages.length - 1 ? 'DELIVERED' : 'IN_PRODUCTION',
                  locationOrDept: stg.name,
                  message: `Pesanan telah memasuki tahapan ${stg.name}.`,
                  createdBy: 'Sistem QC Production',
                  trackingNo: projectCode
                });
              }
            }
            logs = fallbackLogs;
          }

          // Collect all photos from logs, project photoUrls, and design image attachments
          const photosFromLogs = (selectedProject.progressLogs || []).flatMap(l => (l.photoUrls || []).map(url => ({
            url,
            title: l.title || 'Foto Progress Produksi',
            timestamp: l.timestamp,
            dept: l.locationOrDept || 'QC Workstation'
          })));

          const photosFromProject = (selectedProject.photoUrls || []).map(url => ({
            url,
            title: `Foto QC & Bukti Produksi (${stageName})`,
            timestamp: selectedProject.updatedAt || selectedProject.date || new Date().toISOString(),
            dept: stageName
          }));

          const photosFromAttachments = (selectedProject.attachments || [])
            .filter(att => att.fileUrl && att.fileUrl.trim() !== '')
            .map(att => ({
              url: att.fileUrl,
              title: `Desain & Artwork: ${att.fileName || 'Dokumen Artwork'}`,
              timestamp: selectedProject.date || new Date().toISOString(),
              dept: 'Desain & Artwork'
            }));

          // Deduplicate by URL
          const combinedPhotosMap = new Map<string, { url: string; title: string; timestamp: string; dept?: string }>();
          [...photosFromLogs, ...photosFromProject, ...photosFromAttachments].forEach(p => {
            if (p.url && !combinedPhotosMap.has(p.url)) {
              combinedPhotosMap.set(p.url, p);
            }
          });
          const allPhotos = Array.from(combinedPhotosMap.values());

          return (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Order Overview Header Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest font-mono block">
                      NO. ORDER / PROJECT
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white font-mono mt-0.5 flex items-center gap-2">
                      #{projectCode}
                    </h2>
                    <p className="text-sm font-semibold text-slate-200 mt-1">
                      {selectedProject.projectName}
                    </p>
                  </div>

                  <div className="text-left sm:text-right bg-slate-950 p-3 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-medium block">STATUS SAAT INI:</span>
                    <span className="text-sm font-extrabold text-amber-400 inline-block mt-0.5">
                      {stageName.toUpperCase()}
                    </span>
                    <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                      Tahap {stageIndex} dari {totalStages} ({progressPct}%)
                    </div>
                  </div>
                </div>

                {/* Progress Bar Component */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-400 font-medium">
                    <span>Proses Produksi Konveksi</span>
                    <span className="text-amber-400 font-bold">{progressPct}% Selesai</span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 rounded-full transition-all duration-500 shadow-md"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Key Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
                  <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                      <Package className="w-3.5 h-3.5 text-amber-400" />
                      <span>Pemesan</span>
                    </div>
                    <span className="font-bold text-white block">{selectedProject.customerName}</span>
                    {selectedProject.companyName && (
                      <span className="text-[11px] text-slate-400 block">{selectedProject.companyName}</span>
                    )}
                  </div>

                  <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      <span>Target Selesai</span>
                    </div>
                    <span className="font-bold text-emerald-400 block font-mono">{selectedProject.deadline || 'Sesuai Jadwal'}</span>
                    <span className="text-[10px] text-slate-400 block">Standard QC SAVZ</span>
                  </div>

                  <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                      <Camera className="w-3.5 h-3.5 text-amber-400" />
                      <span>Foto QC Produksi</span>
                    </div>
                    <span className="font-bold text-amber-300 block">{allPhotos.length} Foto Terlampir</span>
                    <span className="text-[10px] text-slate-400 block">Dokumentasi Tahapan</span>
                  </div>

                  <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                      <Phone className="w-3.5 h-3.5 text-amber-400" />
                      <span>Bantuan / CS</span>
                    </div>
                    <a
                      href={`https://wa.me/62${(selectedProject.salesRep || '81234567890').replace(/^0/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline font-bold block"
                    >
                      Hubungi CS →
                    </a>
                  </div>
                </div>

              </div>

              {/* Photo QC & Production Proof Gallery Section */}
              {allPhotos.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Camera className="w-5 h-5 text-amber-400" />
                      <h3 className="text-sm font-bold text-white">📸 Galeri Foto QC & Bukti Produksi ({allPhotos.length})</h3>
                    </div>
                    <span className="text-xs text-slate-400">Klik foto untuk memperbesar</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {allPhotos.map((photo, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedImage(photo.url)}
                        className="group relative bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 hover:border-amber-500/50 cursor-pointer transition-all aspect-square shadow-lg"
                      >
                        <img 
                          src={photo.url} 
                          alt={photo.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end">
                          <span className="text-[10px] font-bold text-amber-300 line-clamp-1">{photo.title}</span>
                          <span className="text-[9px] text-slate-300 font-mono">{formatTimestamp(photo.timestamp)}</span>
                        </div>
                        <div className="absolute top-2 right-2 bg-slate-950/80 backdrop-blur-sm p-1 rounded-lg text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ZoomIn className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timeline History Section */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-400" />
                    <h3 className="text-sm font-bold text-white">Riwayat Milestone & Update Progress ({logs.length})</h3>
                  </div>
                  <span className="text-xs text-slate-400">Diurutkan dari terbaru</span>
                </div>

                {logs.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-950 rounded-2xl border border-slate-800">
                    Belum ada riwayat update. Pesanan sedang disiapkan dalam antrian produksi.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                    {logs.map((log, index) => {
                      const isLatest = index === 0;

                      return (
                        <div key={log.id || index} className="relative group">
                          
                          {/* Point Dot */}
                          <div className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                            isLatest 
                              ? 'bg-amber-500 border-slate-900 text-slate-950 shadow-md shadow-amber-500/40 animate-pulse' 
                              : 'bg-slate-900 border-slate-700 text-slate-500'
                          }`}>
                            <div className={`w-2 h-2 rounded-full ${isLatest ? 'bg-slate-950' : 'bg-slate-500'}`} />
                          </div>

                          <div className="space-y-1.5">
                            
                            {/* Timestamp & Status Pill */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-amber-400 font-mono font-semibold">
                                📅 {formatTimestamp(log.timestamp)}
                              </span>
                              {isLatest && (
                                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                                  Status Terkini
                                </span>
                              )}
                            </div>

                            {/* Title & Dept */}
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className={`text-sm font-extrabold ${isLatest ? 'text-white' : 'text-slate-300'}`}>
                                {log.title}
                              </h4>
                              {log.locationOrDept && (
                                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                  {log.locationOrDept}
                                </span>
                              )}
                            </div>

                            {/* Message Body */}
                            <p className="text-xs text-slate-200 bg-slate-950 p-3 rounded-2xl border border-slate-800 leading-relaxed font-sans">
                              {log.message}
                            </p>

                            {/* Attached Photos inline in log */}
                            {log.photoUrls && log.photoUrls.length > 0 && (
                              <div className="pt-1 flex gap-2 overflow-x-auto">
                                {log.photoUrls.map((pUrl, pIdx) => (
                                  <div
                                    key={pIdx}
                                    onClick={() => setSelectedImage(pUrl)}
                                    className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 hover:border-amber-400 cursor-pointer shrink-0"
                                  >
                                    <img src={pUrl} alt="Bukti QC" className="w-full h-full object-cover" />
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Author */}
                            {log.createdBy && (
                              <span className="text-[10px] text-slate-500 italic block">
                                Petugas: <strong className="text-slate-400 font-semibold">{log.createdBy}</strong>
                              </span>
                            )}

                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          );
        })() : searchQuery.trim() !== '' ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <Search className="w-10 h-10 text-rose-500/70 mx-auto" />
            <h3 className="text-base font-bold text-white">Pesanan Tidak Ditemukan</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Primary key &quot;<span className="text-amber-400 font-mono">{searchQuery}</span>&quot; tidak cocok dengan data apapun. Periksa kembali Kode Project, Quotation, atau Nomor HP Anda.
            </p>
          </div>
        ) : (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <ShieldCheck className="w-10 h-10 text-amber-400/80 mx-auto" />
            <h3 className="text-base font-bold text-white">Masukkan Primary Key Pesanan</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Silakan ketik Kode Project (contoh: PRJ/...), Nomor Quotation, atau Nomor HP terdaftar pada kolom pencarian di atas.
            </p>
          </div>
        )}

      </main>

      {/* Lightbox Photo Preview Modal */}
      {selectedImage && (
        <div 
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="relative max-w-3xl w-full max-h-[90vh] flex flex-col items-center justify-center">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-3 right-3 z-30 bg-rose-600 text-white p-2.5 rounded-full hover:bg-rose-500 transition-colors shadow-2xl border border-rose-400"
              title="Tutup Foto"
            >
              <X className="w-6 h-6" />
            </button>
            <img 
              src={selectedImage} 
              alt="Bukti QC Foto Produksi" 
              className="max-w-full max-h-[85vh] object-contain rounded-2xl border border-slate-800 shadow-2xl"
            />
            <p className="text-xs text-slate-400 mt-3 font-mono">📸 Dokumen Foto Asli Bukti QC Produksi SAVZ.OFC</p>
          </div>
        </div>
      )}

    </div>
  );
};
