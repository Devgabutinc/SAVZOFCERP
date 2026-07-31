import React, { useState, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  CheckCircle, 
  AlertTriangle, 
  Boxes, 
  DollarSign, 
  FileCheck, 
  X, 
  ClipboardCheck, 
  ArrowRight,
  TrendingUp,
  Package,
  ShoppingCart
} from 'lucide-react';

interface ProjectClosingModalProps {
  projectId: string;
  spkId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ProjectClosingModal: React.FC<ProjectClosingModalProps> = ({
  projectId,
  spkId,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { 
    projects, 
    bomItems, 
    inventory, 
    spks, 
    financeTransactions, 
    addInventoryMovement, 
    updateSPKStatus, 
    updateProject 
  } = useERP();

  const project = projects.find(p => p.id === projectId);
  
  // Find BOM items for this project
  const projectBOM = bomItems.filter(b => b.projectId === projectId);
  
  // Find SPKs for this project
  const projectSPKs = spks.filter(s => s.projectId === projectId);

  // Find finance transactions for this project
  const projectExpenses = financeTransactions.filter(
    t => t.projectId === projectId && t.type.startsWith('EXPENSE')
  );

  // State to track actual usage input per material
  // Key: bomId or materialName, Value: qtyUsed
  const [materialUsage, setMaterialUsage] = useState<{ [key: string]: number }>(() => {
    const initial: { [key: string]: number } = {};
    projectBOM.forEach(b => {
      initial[b.id] = b.qty; // Default to full BOM qty
    });
    return initial;
  });

  // State for interactive audit checklist initialized from Firestore project data
  const [checkedBOM, setCheckedBOM] = useState(() => project?.closingChecklist?.checkedBOM ?? project?.closingDetails?.checkedBOM ?? true);
  const [checkedMaterial, setCheckedMaterial] = useState(() => project?.closingChecklist?.checkedMaterial ?? project?.closingDetails?.checkedMaterial ?? true);
  const [checkedVendors, setCheckedVendors] = useState(() => project?.closingChecklist?.checkedVendors ?? project?.closingDetails?.checkedVendors ?? true);
  const [checkedExpenses, setCheckedExpenses] = useState(() => project?.closingChecklist?.checkedExpenses ?? project?.closingDetails?.checkedExpenses ?? true);

  // Sync state if project changes
  useEffect(() => {
    if (project) {
      setCheckedBOM(project.closingChecklist?.checkedBOM ?? project.closingDetails?.checkedBOM ?? true);
      setCheckedMaterial(project.closingChecklist?.checkedMaterial ?? project.closingDetails?.checkedMaterial ?? true);
      setCheckedVendors(project.closingChecklist?.checkedVendors ?? project.closingDetails?.checkedVendors ?? true);
      setCheckedExpenses(project.closingChecklist?.checkedExpenses ?? project.closingDetails?.checkedExpenses ?? true);
    }
  }, [project?.id, project?.closingChecklist]);

  const updateChecklistInDB = (updates: { checkedBOM?: boolean; checkedMaterial?: boolean; checkedVendors?: boolean; checkedExpenses?: boolean }) => {
    if (!project) return;
    const newChecklist = {
      checkedBOM: updates.checkedBOM ?? checkedBOM,
      checkedMaterial: updates.checkedMaterial ?? checkedMaterial,
      checkedVendors: updates.checkedVendors ?? checkedVendors,
      checkedExpenses: updates.checkedExpenses ?? checkedExpenses,
    };
    updateProject(project.id, {
      closingChecklist: newChecklist
    });
  };

  if (!isOpen || !project) return null;

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Financial calculations
  const totalBOMCost = projectBOM.reduce((sum, b) => sum + (b.purchased ? b.actualTotalCost : b.qty * b.estimatedUnitPrice), 0);
  
  // Calculate material usage cost based on actual input
  const totalMaterialUsedCost = projectBOM.reduce((sum, b) => {
    const used = materialUsage[b.id] !== undefined ? materialUsage[b.id] : b.qty;
    const unitPrice = b.purchased ? b.actualUnitPrice : b.estimatedUnitPrice;
    return sum + (used * unitPrice);
  }, 0);

  const totalSisaStockValue = totalBOMCost - totalMaterialUsedCost;

  const totalOtherExpenses = projectExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Estimated realized total HPP
  const totalRealizedCost = totalMaterialUsedCost + totalOtherExpenses;
  const totalSellingPrice = project.totalSellingPrice || 0;
  const netProfit = totalSellingPrice - totalRealizedCost;
  const profitMargin = totalSellingPrice > 0 ? ((netProfit / totalSellingPrice) * 100).toFixed(1) : '0';

  // Warnings / Unsaved check
  const unpurchasedBOM = projectBOM.filter(b => !b.purchased);

  const handleConfirmCompletion = () => {
    // 1. Log inventory OUT movements for each material used
    projectBOM.forEach(b => {
      const usedQty = materialUsage[b.id] !== undefined ? materialUsage[b.id] : b.qty;
      if (usedQty > 0) {
        const unitPrice = b.purchased ? b.actualUnitPrice : b.estimatedUnitPrice;
        addInventoryMovement(
          b.materialName,
          b.category,
          b.unit,
          'OUT',
          usedQty,
          unitPrice,
          project.id,
          project.projectName,
          `Penggunaan Produksi Project: ${project.projectName}`
        );
      }
    });

    // 2. If spkId provided, update SPK status to Completed
    if (spkId) {
      updateSPKStatus(spkId, 'Completed');
    } else {
      // Mark all SPKs for this project as Completed
      projectSPKs.forEach(s => {
        if (s.status !== 'Completed') {
          updateSPKStatus(s.id, 'Completed');
        }
      });
    }

    // 3. Update project status and save full closing details audit log to database
    updateProject(project.id, {
      status: 'Closed',
      closingDetails: {
        closedAt: new Date().toISOString(),
        closedBy: 'Owner / Admin',
        checkedBOM,
        checkedMaterial,
        checkedVendors,
        checkedExpenses,
        totalMaterialUsedCost,
        totalRealizedHPP: totalRealizedCost,
        finalNetProfit: netProfit,
        notes: `Project ${project.projectName} resmi selesai dan seluruh biaya HPP direkonsiliasi.`
      }
    });

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Closing Project & Rekonsiliasi Penggunaan Bahan
              </h2>
              <p className="text-xs text-slate-400">
                Project: <strong className="text-amber-400">{project.projectName}</strong> ({project.customerName})
              </p>
            </div>
          </div>

          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 text-sm text-slate-300">

          {/* Warning Banner if unpurchased items exist */}
          {unpurchasedBOM.length > 0 && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-amber-300 text-xs">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-amber-400">Peringatan Material BOM belum dibeli:</strong> Ada {unpurchasedBOM.length} item material BOM yang statusnya belum dibeli. Pastikan semua pembelian material sudah dicatat di menu BOM & Pembelian.
              </div>
            </div>
          )}

          {/* Section 1: Penggunaan Bahan / Material Actual */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                <Boxes className="w-4 h-4 text-amber-400" />
                1. Input Penggunaan Material Actual (M/Pcs) & Sisa Stok
              </h3>
              <span className="text-[11px] text-slate-400">
                Bahan terpakai akan dipotong dari Stok, sisa bahan otomatis tercatat sebagai Aset.
              </span>
            </div>

            {projectBOM.length === 0 ? (
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center text-xs text-slate-500">
                Belum ada rincian BOM Material untuk project ini.
              </div>
            ) : (
              <div className="space-y-2">
                {projectBOM.map((bom) => {
                  const usedQty = materialUsage[bom.id] !== undefined ? materialUsage[bom.id] : bom.qty;
                  const sisaQty = Math.round(Math.max(0, bom.qty - usedQty) * 100) / 100;
                  const unitPrice = bom.purchased ? bom.actualUnitPrice : bom.estimatedUnitPrice;
                  const sisaValue = Math.round(sisaQty * unitPrice);

                  return (
                    <div key={bom.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="font-bold text-white text-xs">{bom.materialName}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">{bom.category}</span>
                          <span>BOM Dibeli: <strong className="text-slate-200">{bom.qty} {bom.unit}</strong></span>
                          <span>Harga: <strong className="text-slate-200">{formatIDR(unitPrice)}/{bom.unit}</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-0.5">Terpakai ({bom.unit})</label>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={bom.qty * 2}
                            value={usedQty}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value));
                              setMaterialUsage(prev => ({ ...prev, [bom.id]: val }));
                            }}
                            className="w-24 bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs text-center font-bold focus:outline-none focus:border-amber-400"
                          />
                        </div>

                        <div className="text-right min-w-[110px]">
                          <div className="text-[10px] text-slate-400">Sisa Stok Aset</div>
                          <div className={`text-xs font-bold ${sisaQty > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                            {sisaQty} {bom.unit} ({formatIDR(sisaValue)})
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Preview Biaya Project & Margin Profit */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                2. Preview Rekapitulasi Biaya & Profit Realisasi
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">Nilai Omset Project</span>
                <span className="text-base font-bold text-white block">{formatIDR(totalSellingPrice)}</span>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">Total HPP Realized (Bahan + Ext)</span>
                <span className="text-base font-bold text-rose-400 block">{formatIDR(totalRealizedCost)}</span>
                <span className="text-[10px] text-slate-500">
                  Bahan Terpakai: {formatIDR(totalMaterialUsedCost)}
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-amber-500/30 bg-amber-500/5">
                <span className="text-[11px] text-amber-400 block mb-1">Net Profit Estimasi</span>
                <span className="text-base font-bold text-emerald-400 block">{formatIDR(netProfit)}</span>
                <span className="text-[10px] text-amber-300 font-semibold">
                  Margin: {profitMargin}%
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Interactive Checklist Reminder */}
          <div className="space-y-3">
            <div className="border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                <FileCheck className="w-4 h-4 text-blue-400" />
                3. Checklist Reminder Sebelum Closing
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 cursor-pointer hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={checkedBOM}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setCheckedBOM(val);
                    updateChecklistInDB({ checkedBOM: val });
                  }}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                />
                <span className="text-slate-200">1. Semua rincian pembelian material BOM sudah dicatat dan berstatus Lunas.</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 cursor-pointer hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={checkedMaterial}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setCheckedMaterial(val);
                    updateChecklistInDB({ checkedMaterial: val });
                  }}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                />
                <span className="text-slate-200">2. Jumlah penggunaan kain / material actual sudah benar. Sisa kain akan tersimpan ke Aset Stok.</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 cursor-pointer hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={checkedVendors}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setCheckedVendors(val);
                    updateChecklistInDB({ checkedVendors: val });
                  }}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                />
                <span className="text-slate-200">3. Seluruh ongkos vendor SPK (Jahit / Bordir / Sablon) sudah diinput ke Modul Vendor / Keuangan.</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 cursor-pointer hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={checkedExpenses}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setCheckedExpenses(val);
                    updateChecklistInDB({ checkedExpenses: val });
                  }}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                />
                <span className="text-slate-200">4. Sudah tidak ada biaya tersembunyi / bon pengiriman yang belum di-input.</span>
              </label>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-xs transition-colors"
          >
            Batal
          </button>

          <button
            onClick={handleConfirmCompletion}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center gap-2 shadow-lg"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Simpan Penggunaan & Selesaikan Project</span>
          </button>
        </div>

      </div>
    </div>
  );
};
