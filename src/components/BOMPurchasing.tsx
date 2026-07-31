import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { BOMItem } from '../types';
import { 
  PackageCheck, 
  Plus, 
  Trash2, 
  CheckCircle, 
  ShoppingCart, 
  Boxes, 
  X,
  AlertTriangle,
  ArrowRightLeft,
  Pencil
} from 'lucide-react';

export const BOMPurchasing: React.FC = () => {
  const { 
    bomItems, 
    projects, 
    inventory,
    bankAccounts,
    getAccountBalance,
    addBOMItem, 
    updateBOMItem,
    deleteBOMItem, 
    markBOMPurchased,
    fulfillBOMFromStock
  } = useERP();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBOMId, setEditingBOMId] = useState<string | null>(null);

  // Form State
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>('');
  const [materialName, setMaterialName] = useState('');
  const [category, setCategory] = useState<BOMItem['category']>('Kain');
  const [qty, setQty] = useState<number>(1.5);
  const [unit, setUnit] = useState('Meter');
  const [estimatedUnitPrice, setEstimatedUnitPrice] = useState<number>(35000);
  const [supplier, setSupplier] = useState('');

  // Purchase Modal State
  const [purchasingBOMId, setPurchasingBOMId] = useState<string | null>(null);
  const [actualUnitPrice, setActualUnitPrice] = useState<number>(0);
  const [purchaseSupplier, setPurchaseSupplier] = useState('');
  const [purchaseAccount, setPurchaseAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [purchaseAttachmentUrl, setPurchaseAttachmentUrl] = useState('');

  // Stock Fulfillment Confirm Modal State
  const [stockConfirmBOMId, setStockConfirmBOMId] = useState<string | null>(null);

  const handleBOMFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) { // 1MB limit
      alert('Ukuran file nota / bukti bayar melebihi batas 1MB! Silakan pilih foto dengan ukuran lebih kecil.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPurchaseAttachmentUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const visibleBOM = selectedProjectId 
    ? bomItems.filter(b => b.projectId === selectedProjectId)
    : bomItems;

  const handleSelectInventoryItem = (invId: string) => {
    setSelectedInventoryId(invId);
    if (!invId) {
      return;
    }
    const inv = inventory.find(i => i.id === invId);
    if (inv) {
      setMaterialName(inv.materialName);
      setCategory(inv.category as any);
      setUnit(inv.unit);
      setEstimatedUnitPrice(inv.avgUnitPrice || 35000);
    }
  };

  const openEditBOMModal = (bom: BOMItem) => {
    setEditingBOMId(bom.id);
    setMaterialName(bom.materialName);
    setCategory(bom.category);
    setQty(bom.qty);
    setUnit(bom.unit);
    setEstimatedUnitPrice(bom.estimatedUnitPrice);
    setSupplier(bom.supplier || '');
    setSelectedInventoryId('');
    setIsModalOpen(true);
  };

  const handleAddBOMSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find(p => p.id === selectedProjectId);
    
    if (editingBOMId) {
      updateBOMItem(editingBOMId, {
        materialName,
        category,
        qty,
        unit,
        estimatedUnitPrice,
        actualUnitPrice: estimatedUnitPrice,
        actualTotalCost: qty * estimatedUnitPrice,
        supplier,
      });
    } else {
      if (!proj) {
        alert('Pilih Project terlebih dahulu!');
        return;
      }

      addBOMItem({
        projectId: proj.id,
        projectName: proj.projectName,
        materialName,
        category,
        qty,
        unit,
        estimatedUnitPrice,
        actualUnitPrice: estimatedUnitPrice,
        actualTotalCost: qty * estimatedUnitPrice,
        supplier,
        purchased: false,
      });
    }

    setIsModalOpen(false);
    setEditingBOMId(null);
    setMaterialName('');
    setSelectedInventoryId('');
  };

  const handleConfirmPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchasingBOMId) return;

    const targetBOM = bomItems.find(b => b.id === purchasingBOMId);
    if (!targetBOM) return;

    const totalCost = (targetBOM.qty || 1) * actualUnitPrice;
    const currentBal = getAccountBalance(purchaseAccount);
    if (currentBal < totalCost) {
      alert(`Saldo ${purchaseAccount} tidak mencukupi untuk pembelian material ini! Saldo Tersedia: ${formatIDR(currentBal)}, Dibutuhkan: ${formatIDR(totalCost)}`);
      return;
    }

    markBOMPurchased(purchasingBOMId, actualUnitPrice, purchaseSupplier, purchaseAttachmentUrl, purchaseAccount);
    setPurchasingBOMId(null);
    setPurchaseAttachmentUrl('');
  };

  const handleConfirmStockFulfillment = () => {
    if (!stockConfirmBOMId) return;
    fulfillBOMFromStock(stockConfirmBOMId);
    setStockConfirmBOMId(null);
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const targetStockBOM = bomItems.find(b => b.id === stockConfirmBOMId);
  const targetInvForModal = targetStockBOM 
    ? inventory.find(i => i.materialName.toLowerCase().trim() === targetStockBOM.materialName.toLowerCase().trim())
    : null;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-amber-400" />
            BOM (Bill of Material) & Alokasi Material Project
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola kebutuhan material project. Jika material sudah tersedia di Stok Gudang, Anda dapat langsung mengalokasikannya tanpa perlu membeli baru.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none font-medium"
          >
            <option value="">-- Semua Project --</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.projectName}</option>
            ))}
          </select>

          {selectedProjectId && (
            <button
              onClick={() => {
                setSelectedInventoryId('');
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kebutuhan BOM</span>
            </button>
          )}
        </div>
      </div>

      {/* BOM Table List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Rincian Material Project ({visibleBOM.length})</span>
            {selectedProjectId && (
              <span className="text-xs font-normal bg-amber-500/10 border border-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
                {projects.find(p => p.id === selectedProjectId)?.projectName}
              </span>
            )}
          </div>
          <span className="text-xs font-normal text-slate-400">
            Total Estimasi Material BOM: <strong className="text-amber-400">{formatIDR(visibleBOM.reduce((sum, b) => sum + (b.qty * b.estimatedUnitPrice), 0))}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Nama Material & Stok Gudang</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-center">Qty Dibutuhkan</th>
                <th className="px-4 py-3 text-right">Harga Satuan</th>
                <th className="px-4 py-3 text-right">Total Biaya</th>
                <th className="px-4 py-3 text-center">Status Pemenuhan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {visibleBOM.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500 text-xs">
                    {selectedProjectId 
                      ? 'Belum ada rincian BOM untuk project ini. Klik "Tambah Kebutuhan BOM" di atas.'
                      : 'Belum ada data BOM. Pilih project atau tambahkan kebutuhan BOM baru.'}
                  </td>
                </tr>
              ) : (
                visibleBOM.map((bom) => {
                  const matchingInv = inventory.find(
                    i => i.materialName.toLowerCase().trim() === bom.materialName.toLowerCase().trim()
                  );
                  const availableStock = matchingInv ? matchingInv.currentStock : 0;
                  const isStockSufficient = availableStock >= bom.qty;

                  return (
                    <tr key={bom.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-white truncate max-w-[180px]">
                        {bom.projectName}
                      </td>
                      <td className="px-4 py-3 text-slate-200 font-medium">
                        <div className="text-white font-bold">{bom.materialName}</div>
                        {matchingInv ? (
                          <div className={`mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            availableStock > 0 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                            <Boxes className="w-3 h-3" />
                            Stok Gudang: {availableStock} {matchingInv.unit}
                          </div>
                        ) : (
                          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                            <Boxes className="w-3 h-3" /> Belum ada stok di gudang
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300 rounded border border-slate-700">
                          {bom.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-white">
                        {bom.qty} {bom.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300">
                        {formatIDR(bom.purchased ? bom.actualUnitPrice : bom.estimatedUnitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-400">
                        {formatIDR(bom.purchased ? bom.actualTotalCost : bom.qty * bom.estimatedUnitPrice)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {bom.purchased ? (
                          bom.source === 'STOK_GUDANG' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                              <Boxes className="w-3.5 h-3.5" /> Stok Gudang ({bom.purchaseDate})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle className="w-3.5 h-3.5" /> Dibeli Supplier ({bom.purchaseDate})
                            </span>
                          )
                        ) : (
                          availableStock > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              Ready {availableStock} {bom.unit}
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                              Belum Disediakan
                            </span>
                          )
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!bom.purchased && (
                            <>
                              {availableStock > 0 && (
                                <button
                                  onClick={() => setStockConfirmBOMId(bom.id)}
                                  className="px-2.5 py-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg inline-flex items-center gap-1 transition-colors shadow-sm"
                                  title="Pakai Stok Gudang yang sudah tersedia"
                                >
                                  <Boxes className="w-3.5 h-3.5" />
                                  <span>Ambil Stok</span>
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setPurchasingBOMId(bom.id);
                                  setActualUnitPrice(bom.estimatedUnitPrice);
                                  setPurchaseSupplier(bom.supplier || 'Toko Kain Sinar Jaya');
                                }}
                                className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                                title="Beli baru dari Toko/Supplier"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>Beli Baru</span>
                              </button>
                            </>
                          )}

                          {!bom.purchased && (
                            <button
                              onClick={() => openEditBOMModal(bom)}
                              className="p-1 text-amber-400 hover:bg-amber-500/20 rounded transition-colors"
                              title="Edit Detail / Qty BOM"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => deleteBOMItem(bom.id)}
                            className="p-1 text-rose-400 hover:bg-rose-500/20 rounded transition-colors"
                            title="Hapus BOM Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add BOM Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">
                {editingBOMId ? 'Edit Item BOM Material' : 'Tambah Item BOM Material'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBOMSubmit} className="space-y-3">
              
              {/* Select Existing Inventory Option */}
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Pilih Material dari Stok Gudang (Opsional)
                </label>
                <select
                  value={selectedInventoryId}
                  onChange={(e) => handleSelectInventoryItem(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none font-medium"
                >
                  <option value="">-- Input Material Baru / Manual --</option>
                  {inventory.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.materialName} (Stok: {inv.currentStock} {inv.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Material</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kain American Drill Navy / Benang Jahit"
                  value={materialName}
                  onChange={(e) => setMaterialName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="Kain">Kain</option>
                    <option value="Benang">Benang</option>
                    <option value="Polybag">Polybag</option>
                    <option value="Label">Label</option>
                    <option value="Hangtag">Hangtag</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Aksesoris">Aksesoris</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Satuan</label>
                  <input
                    type="text"
                    required
                    placeholder="Meter / Kg / Roll / Pcs"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Qty Kebutuhan</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0.01}
                    required
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold text-amber-400"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Bisa desimal (contoh: 1.5, 1.8, 2.25 Meter kain).
                  </p>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Harga Satuan Estimasi (Rp)</label>
                  <input
                    type="number"
                    required
                    value={estimatedUnitPrice}
                    onChange={(e) => setEstimatedUnitPrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Supplier (Opsional)</label>
                <input
                  type="text"
                  placeholder="Toko Kain Sinar Jaya / Stok Gudang"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan BOM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Fulfillment Confirmation Modal */}
      {stockConfirmBOMId && targetStockBOM && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/30 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-400" />
                Konfirmasi Pengambilan Stok Gudang
              </h3>
              <button onClick={() => setStockConfirmBOMId(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-300">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div>
                  <span className="text-xs text-slate-500">Project:</span>
                  <div className="font-bold text-white">{targetStockBOM.projectName}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Material Ditagih:</span>
                  <div className="font-semibold text-amber-300">{targetStockBOM.materialName}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-500">Kebutuhan Project:</span>
                    <div className="font-bold text-white">{targetStockBOM.qty} {targetStockBOM.unit}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Stok Gudang Tersedia:</span>
                    <div className="font-bold text-emerald-400">
                      {targetInvForModal ? targetInvForModal.currentStock : 0} {targetStockBOM.unit}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs rounded-xl flex items-start gap-2">
                <ArrowRightLeft className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <p>
                  Pengambilan dari stok gudang akan memotong stok persediaan kain/aksesoris di gudang dan otomatis mencatat HPP Material project tanpa memotong kas/bank.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setStockConfirmBOMId(null)}
                className="px-4 py-2 text-slate-400 hover:text-white text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmStockFulfillment}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Konfirmasi Ambil Stok</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Purchase Modal */}
      {purchasingBOMId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Konfirmasi Pembelian Material Baru</h3>
              <button onClick={() => setPurchasingBOMId(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPurchase} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Harga Aktual per Satuan (Rp)</label>
                <input
                  type="number"
                  required
                  value={actualUnitPrice}
                  onChange={(e) => setActualUnitPrice(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Sumber Rekening / Kas Pembayaran</label>
                <select
                  required
                  value={purchaseAccount}
                  onChange={(e) => setPurchaseAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.name}>
                      {b.name} (Saldo: {formatIDR(getAccountBalance(b.name))})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Supplier Toko / Vendor</label>
                <input
                  type="text"
                  required
                  placeholder="Toko Kain Sinar Jaya Bandung"
                  value={purchaseSupplier}
                  onChange={(e) => setPurchaseSupplier(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Upload Nota / Bukti Pembayaran (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBOMFileUpload}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {purchaseAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-emerald-500/30 rounded-lg">
                    <img src={purchaseAttachmentUrl} alt="Nota Supplier" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-emerald-400 font-medium">Nota terlampir (Siap disimpan)</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-400 italic">
                * Pembelian ini akan memotong saldo Kas/Bank BCA dan mencatat persediaan di Stok Material secara otomatis.
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPurchasingBOMId(null)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Eksekusi Pembelian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
