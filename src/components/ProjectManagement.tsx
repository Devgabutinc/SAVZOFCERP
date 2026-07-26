import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  Briefcase, 
  FileText, 
  ShoppingBag, 
  Receipt, 
  ClipboardList, 
  PackageCheck, 
  Image as ImageIcon,
  DollarSign,
  Trash2,
  X,
  Maximize2,
  Download
} from 'lucide-react';

export const ProjectManagement: React.FC<{ onNavigate: (tab: any) => void }> = ({ onNavigate }) => {
  const { projects, deleteProject, getProjectProfitReport } = useERP();
  const [selectedImage, setSelectedImage] = useState<{ url: string; name: string } | null>(null);

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-amber-400" />
            Project Management (Pusat Terintegrasi Dokumen)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Seluruh transaksi berbasis Project. Setiap order memiliki identitas utama Nama Project yang menghubungkan Quotation, SO, Invoice, SPK, BOM & Profit.
          </p>
        </div>

        <button
          onClick={() => onNavigate('quotations')}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md"
        >
          <FileText className="w-4 h-4" />
          <span>Buat Order / Quotation Baru</span>
        </button>
      </div>

      {/* Projects Cards List */}
      <div className="space-y-4">
        {projects.map((proj) => {
          const profitReport = getProjectProfitReport(proj.id);

          return (
            <div key={proj.id} className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-sm hover:border-slate-700 transition-colors">
              
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-400 uppercase">
                      {proj.salesOrderNo || proj.quotationNo}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {proj.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-lg mt-0.5">{proj.projectName}</h3>
                  <p className="text-xs text-slate-400">{proj.customerName} ({proj.companyName || '-'}) • Ref: {proj.reference}</p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs text-slate-400">Total Nilai Project (Omzet)</div>
                  <div className="text-xl font-black text-amber-400">{formatIDR(proj.totalSellingPrice)}</div>
                </div>
              </div>

              {/* Items & Attachments */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px]">Rincian Item Order</span>
                  {proj.items.map((i) => (
                    <div key={i.id} className="font-semibold text-slate-200">
                      • {i.productName} ({i.qty} pcs) - {i.material}
                    </div>
                  ))}
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px]">Ringkasan Keuangan & Profit</span>
                  <div className="text-slate-300">DP Terbayar: <strong className="text-emerald-400">{formatIDR(proj.paidDP)}</strong></div>
                  <div className="text-slate-300">HPP Aktual: <strong className="text-amber-400">{formatIDR(profitReport.totalActualHPP)}</strong></div>
                  <div className="text-slate-300">
                    Profit: <strong className={profitReport.actualProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{formatIDR(profitReport.actualProfit)}</strong> ({profitReport.marginPercent}%)
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px]">Desain Attachment</span>
                  {proj.attachments && proj.attachments.length > 0 ? (
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      {proj.attachments.map(att => (
                        <button
                          key={att.id}
                          onClick={() => setSelectedImage({ url: att.fileUrl, name: att.fileName })}
                          className="group relative cursor-pointer focus:outline-none"
                          title={`Klik untuk memperbesar ${att.fileName}`}
                        >
                          <img 
                            src={att.fileUrl} 
                            alt={att.fileName} 
                            className="w-12 h-12 object-cover rounded-lg border border-slate-700 group-hover:border-amber-400 group-hover:scale-105 transition-all shadow-sm" 
                          />
                          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center transition-opacity">
                            <Maximize2 className="w-4 h-4 text-amber-400" />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 italic">Tidak ada lampiran gambar</div>
                  )}
                </div>

              </div>

              {/* Connected Action Hub Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={() => onNavigate('quotations')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-amber-400" /> Quotation
                  </button>

                  <button onClick={() => onNavigate('sales-orders')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 flex items-center gap-1">
                    <ShoppingBag className="w-3.5 h-3.5 text-blue-400" /> Sales Order
                  </button>

                  <button onClick={() => onNavigate('invoices')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5 text-emerald-400" /> Invoice
                  </button>

                  <button onClick={() => onNavigate('spk')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 flex items-center gap-1">
                    <ClipboardList className="w-3.5 h-3.5 text-purple-400" /> SPK
                  </button>

                  <button onClick={() => onNavigate('bom-purchasing')} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 flex items-center gap-1">
                    <PackageCheck className="w-3.5 h-3.5 text-cyan-400" /> BOM
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (confirm(`Hapus permanen project "${proj.projectName}"? Seluruh data terkait (SPK, BOM, Transaksi) akan terhapus.`)) {
                      deleteProject(proj.id);
                    }
                  }}
                  className="px-3 py-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg border border-rose-500/30 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus Project
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Image Lightbox Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div 
            className="relative max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <span className="truncate max-w-[400px]">{selectedImage.name}</span>
              </div>
              <button
                onClick={() => setSelectedImage(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex items-center justify-center overflow-auto flex-1 bg-slate-950 min-h-[300px]">
              <img
                src={selectedImage.url}
                alt={selectedImage.name}
                className="max-h-[72vh] max-w-full object-contain rounded-lg border border-slate-800 shadow-lg"
              />
            </div>

            <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
              <span>Desain Attachment High-Resolution</span>
              <a
                href={selectedImage.url}
                download={selectedImage.name}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Gambar</span>
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
