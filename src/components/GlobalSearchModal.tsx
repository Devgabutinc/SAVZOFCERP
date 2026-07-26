import React, { useState, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { Search, Briefcase, FileText, ClipboardList, X, ChevronRight } from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: any) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const { projects, searchQuery, setSearchQuery, userRole } = useERP();
  const [query, setQuery] = useState(searchQuery);

  useEffect(() => {
    setQuery(searchQuery);
  }, [searchQuery]);

  if (!isOpen) return null;

  const isOwnerOrFinance = userRole === 'Owner' || userRole === 'Finance';

  const results = projects.filter(p => {
    if (!query.trim()) return false;
    const q = query.toLowerCase();
    return (
      p.projectName.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q) ||
      (p.companyName && p.companyName.toLowerCase().includes(q)) ||
      p.quotationNo.toLowerCase().includes(q) ||
      (p.salesOrderNo && p.salesOrderNo.toLowerCase().includes(q)) ||
      (p.dpInvoiceNo && p.dpInvoiceNo.toLowerCase().includes(q)) ||
      (p.reference && p.reference.toLowerCase().includes(q))
    );
  });

  const handleSelect = (p: any) => {
    setSearchQuery(p.projectName);
    onClose();
    if (isOwnerOrFinance) {
      onNavigate('projects');
    } else {
      onNavigate('spk');
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-start justify-center pt-20 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Input Bar */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3 bg-slate-950">
          <Search className="w-5 h-5 text-amber-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Cari berdasarkan Nama Project (Komatsu, Astra, Shopee), Customer, No SPK, Quotation..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-white placeholder-slate-500 text-sm focus:outline-none"
          />
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results List */}
        <div className="p-4 max-h-96 overflow-y-auto space-y-2">
          {query.trim() === '' ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Ketikkan kata kunci pencarian (misal: "Komatsu", "Astra", "Wearpack", "QUO/2026")
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ditemukan data project yang cocok dengan "{query}"
            </div>
          ) : (
            results.map((p) => (
              <div
                key={p.id}
                onClick={() => handleSelect(p)}
                className="p-3 bg-slate-950 hover:bg-slate-800 rounded-xl border border-slate-800/80 cursor-pointer transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">{p.quotationNo}</span>
                    <span className="text-xs bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded">{p.status}</span>
                  </div>
                  <div className="font-bold text-white text-sm mt-0.5">{p.projectName}</div>
                  <div className="text-xs text-slate-400">{p.customerName} • {p.companyName || '-'} • Ref: {p.reference}</div>
                </div>

                <div className="text-right flex items-center gap-3">
                  <div>
                    {isOwnerOrFinance ? (
                      <div className="font-bold text-amber-400 text-xs">{formatIDR(p.totalSellingPrice)}</div>
                    ) : (
                      <div className="font-bold text-slate-500 text-xs font-mono">••••••••</div>
                    )}
                    <div className="text-[10px] text-slate-500">{p.items.length} items</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-3 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 text-center">
          Pencarian Prioritas Utama: <strong className="text-slate-300">Nama Project & Customer</strong>
        </div>

      </div>
    </div>
  );
};
