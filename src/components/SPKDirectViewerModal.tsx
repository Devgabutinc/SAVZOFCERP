import React, { useEffect, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { SPK } from '../types';
import { generateSPKPDFDataUri, downloadSPKPDF, getSPKShareableUrl } from '../utils/spkPdf';
import { ClipboardList, Download, ExternalLink, X, Check, FileText } from 'lucide-react';

export const SPKDirectViewerModal: React.FC = () => {
  const { spks } = useERP();
  const [activeSPK, setActiveSPK] = useState<SPK | null>(null);
  const [pdfUri, setPdfUri] = useState<string>('');
  const [copied, setCopied] = useState(false);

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
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Dokumen PDF Resmi SAVZ.OFC tersimpan di Database</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1.5 font-medium transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ExternalLink className="w-3.5 h-3.5 text-slate-400" />}
              <span>{copied ? 'Link Tersalin!' : 'Salin Link SPK'}</span>
            </button>

            <button
              onClick={() => downloadSPKPDF(activeSPK)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF SPK</span>
            </button>
          </div>
        </div>

        {/* PDF Viewer Canvas / Iframe */}
        <div className="flex-1 bg-slate-950 p-2 overflow-hidden flex items-center justify-center min-h-[450px]">
          {pdfUri ? (
            <iframe 
              src={pdfUri} 
              className="w-full h-full min-h-[500px] rounded-xl border border-slate-800"
              title={`SPK PDF ${activeSPK.spkNo}`}
            />
          ) : (
            <div className="text-center text-slate-500 text-xs">Memuat dokumen PDF SPK...</div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-[11px] text-slate-500">
          SAVZ.OFC ERP System • Confidential Vendor Work Order Document
        </div>

      </div>
    </div>
  );
};
