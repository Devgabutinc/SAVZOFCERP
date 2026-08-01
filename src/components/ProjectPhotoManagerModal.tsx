import React, { useState } from 'react';
import { X, Trash2, Camera, ZoomIn, Upload, Image, CheckCircle, AlertCircle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { compressBase64Image } from '../utils/imageCompressor';

interface ProjectPhotoManagerModalProps {
  projectId: string | null;
  onClose: () => void;
}

export const ProjectPhotoManagerModal: React.FC<ProjectPhotoManagerModalProps> = ({
  projectId,
  onClose
}) => {
  const { projects, updateProject, kanbanStages, userRole } = useERP();
  const [selectedZoomPhoto, setSelectedZoomPhoto] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  if (!projectId) return null;
  const project = projects.find(p => p.id === projectId);
  if (!project) return null;

  const currentStageObj = kanbanStages.find(s => s.id === project.kanbanStageId);
  const stageName = currentStageObj?.name || 'Proses Produksi';

  // Gather unique photo URLs from project.photoUrls and progressLogs
  const logPhotos = (project.progressLogs || []).flatMap(l => l.photoUrls || []);
  const allPhotoUrls = Array.from(new Set([...(project.photoUrls || []), ...logPhotos]));

  // Delete a single photo
  const handleDeletePhoto = (photoUrlToDelete: string) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus foto QC / progress ini?')) return;

    const newPhotoUrls = (project.photoUrls || []).filter(url => url !== photoUrlToDelete);
    const newLogs = (project.progressLogs || []).map(log => {
      if (log.photoUrls && log.photoUrls.includes(photoUrlToDelete)) {
        return {
          ...log,
          photoUrls: log.photoUrls.filter(u => u !== photoUrlToDelete)
        };
      }
      return log;
    });

    updateProject(project.id, {
      photoUrls: newPhotoUrls,
      progressLogs: newLogs
    });
  };

  // Delete all photos at once (useful for resetting dummy photos)
  const handleDeleteAllPhotos = () => {
    if (!window.confirm(`Hapus SEMUA (${allPhotoUrls.length}) foto QC/progress untuk pesanan ${project.projectName}?`)) return;

    const newLogs = (project.progressLogs || []).map(log => ({
      ...log,
      photoUrls: []
    }));

    updateProject(project.id, {
      photoUrls: [],
      progressLogs: newLogs
    });
  };

  // Upload new photo
  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newPhotosCompressed: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve((evt.target?.result as string) || '');
          reader.readAsDataURL(file);
        });

        if (base64) {
          const compressed = await compressBase64Image(base64, 1000, 1000, 0.7);
          newPhotosCompressed.push(compressed);
        }
      }

      if (newPhotosCompressed.length > 0) {
        const updatedPhotoUrls = [...newPhotosCompressed, ...(project.photoUrls || [])];

        const newLog = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          title: `Upload Foto QC: ${stageName}`,
          status: 'IN_PRODUCTION',
          locationOrDept: stageName,
          message: `${newPhotosCompressed.length} foto QC / dokumentasi pengerjaan baru diunggah.`,
          createdBy: userRole || 'Petugas Workstation',
          trackingNo: project.projectNo || project.quotationNo,
          photoUrls: newPhotosCompressed
        };

        const updatedLogs = [newLog, ...(project.progressLogs || [])];

        updateProject(project.id, {
          photoUrls: updatedPhotoUrls,
          progressLogs: updatedLogs
        });
      }
    } catch (err) {
      console.error('Failed uploading photo:', err);
      alert('Gagal mengunggah foto. Silakan coba lagi.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Kelola Foto QC & Progress</span>
                <span className="text-xs font-mono font-normal text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                  {project.projectNo || project.quotationNo}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {project.projectName} • {stageName}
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

        {/* Content Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          
          {/* Upload Area & Quick Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <label className="flex-1 w-full py-3 px-4 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl flex items-center justify-center gap-2 font-bold text-xs cursor-pointer transition-all shadow-sm group">
              <Upload className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span>{isUploading ? 'Memproses Foto...' : '+ Tambah / Unggah Foto QC Baru'}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={isUploading}
                onChange={handleUploadPhoto}
              />
            </label>

            {allPhotoUrls.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteAllPhotos}
                className="w-full sm:w-auto py-3 px-4 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus Semua Foto ({allPhotoUrls.length})</span>
              </button>
            )}
          </div>

          {/* Photo Gallery Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Image className="w-4 h-4 text-amber-400" />
                <span>Daftar Foto QC Terpasang ({allPhotoUrls.length})</span>
              </h4>
              <span className="text-[11px] text-slate-500">
                Arahkan kursor atau ketuk foto untuk opsi hapus/zoom
              </span>
            </div>

            {allPhotoUrls.length === 0 ? (
              <div className="py-12 px-4 border border-dashed border-slate-800 rounded-2xl text-center bg-slate-950/50 space-y-2">
                <Camera className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-400">Belum Ada Foto QC Terpasang</p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Unggah foto bukti pengerjaan atau QC agar muncul di Portal Tracking Customer & Rekam Progress.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {allPhotoUrls.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    className="group relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 aspect-square shadow-md hover:border-amber-500/50 transition-all"
                  >
                    <img
                      src={photoUrl}
                      alt={`Foto QC ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-200"
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photoUrl)}
                          className="p-1.5 bg-rose-600 text-white hover:bg-rose-500 rounded-lg shadow-lg text-xs font-bold transition-transform active:scale-95 flex items-center gap-1"
                          title="Hapus foto ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="text-[10px]">Hapus</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-300">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedZoomPhoto(photoUrl)}
                          className="p-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md hover:bg-amber-500/30 transition-colors"
                          title="Zoom Foto"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hint Footer */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[11px] text-slate-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Setiap foto yang Anda hapus di sini akan secara otomatis terhapus dari <strong>Portal Tracking Publik Customer</strong> dan riwayat progress pengerjaan.
            </span>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-colors"
          >
            Selesai
          </button>
        </div>

      </div>

      {/* Fullscreen Photo Zoom Modal */}
      {selectedZoomPhoto && (
        <div className="fixed inset-0 z-[120] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
            <button
              onClick={() => setSelectedZoomPhoto(null)}
              className="absolute top-3 right-3 z-30 p-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full border border-rose-400 shadow-2xl transition-transform active:scale-95"
              title="Tutup Zoom"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={selectedZoomPhoto}
              alt="Zoomed QC"
              className="max-w-full max-h-[85vh] object-contain rounded-xl border border-slate-800 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
