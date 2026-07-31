import React, { useEffect, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { SPK } from '../types';
import { generateSPKPDFDataUri, downloadSPKPDF, getSPKShareableUrl } from '../utils/spkPdf';
import { ClipboardList, Download, ExternalLink, X, Check, FileText, ZoomIn } from 'lucide-react';
import { ImageZoomModal, ImageZoomItem } from './ImageZoomModal';

export const SPKDirectViewerModal: React.FC = () => {
  const { spks } = useERP();
  const [activeSPK, setActiveSPK] = useState<SPK | null>(null);
  const [pdfUri, setPdfUri] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [zoomImages, setZoomImages] = useState<ImageZoomItem[] | null>(null);
  const [zoomIndex, setZoomIndex] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const spkQuery = params.get('spk');
    if (spkQuery && spks.length > 0) {
      const cleanTarget = decodeURIComponent(spkQuery).toLowerCase();
      const found = spks.find(s => 
        s.spkNo.toLowerCase() === cleanTarget || 
        s.spkNo.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() === cleanTarget ||
        s.id.toLowerCase() === cleanTarget
      );
      if (found) {
        setActiveSPK(found);
        const uri = found.pdfDataUri || generateSPKPDFDataUri(found);
        setPdfUri(uri);
      }
    }
  }, [spks]);

  if (!activeSPK) return null;

  const handleCopyLink = () => {
    const link = getSPKShareableUrl(activeSPK);
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    const newUrl = window.location.pathname;
    window.history.pushState({}, '', newUrl);
    setActiveSPK(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Surat Perintah Kerja: <span className="text-amber-400">{activeSPK.spkNo}</span>
              </h2>
              <p className="text-xs text-slate-400">
                Project: <strong className="text-white">{activeSPK.projectName}</strong> | Vendor: <strong className="text-white">{activeSPK.vendorName}</strong>
              </p>
            </div>
          </div>

          <button 
            onClick={handleClose} 
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="p-3 bg-slate-950/40 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">Dokumen PDF Resmi SAVZ.OFC tersimpan di Database</span>
            <span className="sm:hidden font-semibold text-white">SPK #{activeSPK.spkNo}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleCopyLink}
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl inline-flex items-center justify-center gap-1.5 font-medium transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <ExternalLink className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
            </button>

            <button
              onClick={() => downloadSPKPDF(activeSPK)}
              className="flex-1 sm:flex-none min-h-[40px] px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* PDF Viewer Canvas / Iframe & Mobile Helper */}
        <div className="flex-1 bg-slate-950 p-2 overflow-hidden flex flex-col items-center justify-center min-h-[350px] sm:min-h-[500px]">
          <div className="sm:hidden w-full mb-2 bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl text-center">
            <p className="text-xs text-amber-300 font-semibold">Tampilan Mobile Device</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Jika PDF tidak tampil otomatis di browser HP Anda, klik tombol di bawah:</p>
            <button
              onClick={() => {
                const win = window.open();
                if (win) {
                  win.document.write(`<iframe src="${pdfUri}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                } else {
                  downloadSPKPDF(activeSPK);
                }
              }}
              className="mt-2 w-full py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Buka PDF di Tab Baru</span>
            </button>
          </div>

          {pdfUri ? (
            <iframe 
              src={pdfUri} 
              className="w-full h-full min-h-[350px] sm:min-h-[450px] rounded-xl border border-slate-800"
              title={`SPK PDF ${activeSPK.spkNo}`}
            />
          ) : (
            <div className="text-center text-slate-500 text-xs">Memuat dokumen PDF SPK...</div>
          )}

          {/* Attachments & Desain Zoom Gallery */}
          {activeSPK.attachments && activeSPK.attachments.length > 0 && (
            <div className="w-full mt-3 p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wide">
                  Lampiran Desain ({activeSPK.attachments.length})
                </span>
                <span className="text-[11px] text-slate-400">🔍 Klik thumbnail untuk zoom & download HD</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {activeSPK.attachments.map((att, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (att.fileUrl) {
                        setZoomImages(activeSPK.attachments.map(a => ({
                          url: a.fileUrl,
                          title: `${activeSPK.spkNo} - ${a.fileName}`
                        })));
                        setZoomIndex(idx);
                      }
                    }}
                    className="relative group shrink-0 border border-slate-700 hover:border-amber-500 rounded-lg p-1.5 bg-slate-950 flex flex-col items-center cursor-pointer transition-all"
                  >
                    {att.fileUrl ? (
                      <div className="relative">
                        <img src={att.fileUrl} alt={att.fileName} className="h-20 w-20 object-cover rounded" />
                        <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 rounded flex items-center justify-center transition-opacity text-white">
                          <ZoomIn className="w-5 h-5 text-amber-400" />
                        </div>
                      </div>
                    ) : (
                      <div className="h-20 w-20 bg-slate-800 rounded flex items-center justify-center text-slate-400 text-[10px]">
                        Design File
                      </div>
                    )}
                    <span className="text-[9px] text-slate-300 truncate max-w-[80px] mt-1">
                      {att.fileName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-[11px] text-slate-500">
          SAVZ.OFC ERP System • Confidential Vendor Work Order Document
        </div>

      </div>

      {/* Image Detail Zoom Viewer Modal */}
      {zoomImages && (
        <ImageZoomModal
          images={zoomImages}
          initialIndex={zoomIndex}
          isOpen={!!zoomImages}
          onClose={() => setZoomImages(null)}
        />
      )}
    </div>
  );
};
