import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { FinanceTransaction } from '../types';
import { 
  Wallet, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  CreditCard, 
  Building, 
  DollarSign, 
  X,
  FileCheck,
  Paperclip,
  Eye,
  Image as ImageIcon
} from 'lucide-react';

export const FinanceModule: React.FC = () => {
  const { 
    financeTransactions, 
    projects, 
    addFinanceTransaction, 
    recordDPPayment, 
    recordFinalPayment 
  } = useERP();

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [previewAttachmentUrl, setPreviewAttachmentUrl] = useState<string | null>(null);

  // Form Tx
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<FinanceTransaction['type']>('EXPENSE_OPERATIONAL');
  const [category, setCategory] = useState<FinanceTransaction['category']>('Biaya Operasional');
  const [amount, setAmount] = useState<number>(100000);
  const [account, setAccount] = useState<FinanceTransaction['account']>('Bank BCA');
  const [notes, setNotes] = useState('');
  const [txAttachmentUrl, setTxAttachmentUrl] = useState<string>('');

  // Payment Form
  const [paymentProjectId, setPaymentProjectId] = useState('');
  const [paymentType, setPaymentType] = useState<'DP' | 'PELUNASAN'>('DP');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentAccount, setPaymentAccount] = useState<'Kas' | 'Bank BRI' | 'Bank BCA' | 'E-Wallet'>('Bank BCA');
  const [paymentAttachmentUrl, setPaymentAttachmentUrl] = useState<string>('');

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) { // 1MB Limit
      alert('Ukuran file bukti bayar / struk melebihi batas maksimal 1MB! Mohon gunakan foto/gambar dengan ukuran lebih kecil.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setter(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Account Balances
  const calculateAccountBalance = (acc: string) => {
    return financeTransactions.reduce((sum, t) => {
      if (t.account !== acc) return sum;
      if (t.type === 'INCOME_DP' || t.type === 'INCOME_PELUNASAN') {
        return sum + t.amount;
      } else {
        return sum - t.amount;
      }
    }, 0);
  };

  const kasBalance = calculateAccountBalance('Kas');
  const bcaBalance = calculateAccountBalance('Bank BCA');
  const briBalance = calculateAccountBalance('Bank BRI');
  const walletBalance = calculateAccountBalance('E-Wallet');

  const handleSelectPaymentProject = (pId: string) => {
    setPaymentProjectId(pId);
    const proj = projects.find(p => p.id === pId);
    if (proj) {
      if (paymentType === 'DP') {
        setPaymentAmount(Math.round(proj.totalSellingPrice * 0.5));
      } else {
        const remaining = proj.totalSellingPrice - (proj.paidDP || 0) - (proj.paidFinal || 0);
        setPaymentAmount(Math.max(0, remaining));
      }
    }
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentProjectId) return;

    const date = new Date().toISOString().split('T')[0];
    if (paymentType === 'DP') {
      recordDPPayment(paymentProjectId, paymentAmount, paymentAccount, date, 'Pembayaran DP Customer', paymentAttachmentUrl);
    } else {
      recordFinalPayment(paymentProjectId, paymentAmount, paymentAccount, date, 'Pembayaran Pelunasan Customer', paymentAttachmentUrl);
    }

    setIsPaymentModalOpen(false);
    setPaymentAttachmentUrl('');
  };

  const handleCreateTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find(p => p.id === projectId);
    const date = new Date().toISOString().split('T')[0];

    addFinanceTransaction({
      date,
      projectId: proj?.id,
      projectName: proj?.projectName,
      type,
      category,
      amount,
      account,
      notes: notes || `Transaksi ${category}`,
      paymentStatus: 'Lunas',
      attachmentUrl: txAttachmentUrl,
    });

    setIsTxModalOpen(false);
    setTxAttachmentUrl('');
    setNotes('');
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            Keuangan, Arus Kas & Saldo Rekening
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan mutasi penerimaan DP, pelunasan customer, biaya produksi vendor, serta pengeluaran operasional secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPaymentModalOpen(true)}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <DollarSign className="w-4 h-4" />
            <span>Terima Pembayaran Customer</span>
          </button>

          <button
            onClick={() => setIsTxModalOpen(true)}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      </div>

      {/* Account Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase">Kas Tunai Workshop</div>
          <div className="text-xl font-bold text-white mt-1">{formatIDR(kasBalance)}</div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase">Bank BCA Utama</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{formatIDR(bcaBalance)}</div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase">Bank BRI Cadangan</div>
          <div className="text-xl font-bold text-blue-400 mt-1">{formatIDR(briBalance)}</div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase">E-Wallet Operasional</div>
          <div className="text-xl font-bold text-amber-400 mt-1">{formatIDR(walletBalance)}</div>
        </div>
      </div>

      {/* Transactions History Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white">
          Riwayat Transaksi Keuangan ({financeTransactions.length})
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Nama Project</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Rekening Akun</th>
                <th className="px-4 py-3 text-right">Nominal (Rp)</th>
                <th className="px-4 py-3">Bukti Transfer</th>
                <th className="px-4 py-3">Catatan / Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {financeTransactions.map((tx) => {
                const isIncome = tx.type === 'INCOME_DP' || tx.type === 'INCOME_PELUNASAN';

                return (
                  <tr key={tx.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3 font-bold text-white truncate max-w-[200px]">
                      {tx.projectName || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold rounded border ${
                        isIncome ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                      }`}>
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300 font-medium">
                      {tx.account}
                    </td>
                    <td className={`px-4 py-3 text-right font-bold ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isIncome ? '+' : '-'}{formatIDR(tx.amount)}
                    </td>
                    <td className="px-4 py-3">
                      {tx.attachmentUrl ? (
                        <button
                          onClick={() => setPreviewAttachmentUrl(tx.attachmentUrl!)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs rounded-lg transition-colors font-medium"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>Bukti</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600 font-mono">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400 truncate max-w-[250px]">
                      {tx.notes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receive Customer Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Terima Pembayaran Customer</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecutePayment} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Pilih Project</label>
                <select
                  required
                  value={paymentProjectId}
                  onChange={(e) => handleSelectPaymentProject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="">-- Pilih Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.projectName} ({p.customerName})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipe Pembayaran</label>
                  <select
                    value={paymentType}
                    onChange={(e) => {
                      setPaymentType(e.target.value as any);
                      if (paymentProjectId) handleSelectPaymentProject(paymentProjectId);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-semibold"
                  >
                    <option value="DP">DP (Uang Muka 50%)</option>
                    <option value="PELUNASAN">Pelunasan Final (100%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Rekening Tujuan</label>
                  <select
                    value={paymentAccount}
                    onChange={(e) => setPaymentAccount(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="Bank BCA">Bank BCA</option>
                    <option value="Bank BRI">Bank BRI</option>
                    <option value="Kas">Kas Tunai</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nominal Pembayaran (Rp)</label>
                <input
                  type="number"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold text-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Upload Bukti Bayar / Struk (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, setPaymentAttachmentUrl)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {paymentAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-emerald-500/30 rounded-lg">
                    <img src={paymentAttachmentUrl} alt="Bukti Transfer" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-emerald-400 font-medium">Bukti terlampir (Siap disimpan)</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Expense Modal */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Catat Pengeluaran Operasional / Vendor</h3>
              <button onClick={() => setIsTxModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTxSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Hubungkan ke Project (Opsional)</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="">-- Umum / Tanpa Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Kategori Pengeluaran</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="EXPENSE_VENDOR_JAHIT">Upah Vendor Jahit</option>
                    <option value="EXPENSE_VENDOR_BORDIR">Upah Vendor Bordir</option>
                    <option value="EXPENSE_SABLON">Upah Sablon Internal</option>
                    <option value="EXPENSE_MATERIAL">Pembelian Material</option>
                    <option value="EXPENSE_OPERATIONAL">Biaya Operasional</option>
                    <option value="EXPENSE_ONGKIR">Ongkir & Pengiriman</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Akun Sumber Dana</label>
                  <select
                    value={account}
                    onChange={(e) => setAccount(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="Bank BCA">Bank BCA</option>
                    <option value="Bank BRI">Bank BRI</option>
                    <option value="Kas">Kas Tunai</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Jumlah Pengeluaran (Rp)</label>
                <input
                  type="number"
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold text-rose-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan</label>
                <input
                  type="text"
                  placeholder="Keterangan pengeluaran"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Upload Nota / Bukti Pembayaran (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, setTxAttachmentUrl)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {txAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-amber-500/30 rounded-lg">
                    <img src={txAttachmentUrl} alt="Nota Pengeluaran" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-amber-400 font-medium">Bukti terlampir (Siap disimpan)</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Attachment Preview */}
      {previewAttachmentUrl && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                Bukti Bayar / Struk Transfer
              </h3>
              <button 
                onClick={() => setPreviewAttachmentUrl(null)}
                className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-slate-950 p-3 rounded-xl border border-slate-800 max-h-[70vh] overflow-auto">
              <img 
                src={previewAttachmentUrl} 
                alt="Bukti Bayar" 
                className="max-w-full max-h-[60vh] object-contain rounded-lg"
              />
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setPreviewAttachmentUrl(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
