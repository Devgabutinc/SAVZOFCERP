import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { FinanceTransaction, BankAccount } from '../types';
import { 
  Wallet, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  CreditCard, 
  Building2, 
  DollarSign, 
  X,
  Paperclip,
  Image as ImageIcon,
  ArrowRightLeft,
  Settings,
  Edit3,
  Trash2,
  CheckCircle2,
  Smartphone,
  Search,
  Filter
} from 'lucide-react';

export const FinanceModule: React.FC = () => {
  const { 
    financeTransactions, 
    bankAccounts,
    projects, 
    addFinanceTransaction, 
    recordDPPayment, 
    recordFinalPayment,
    addBankAccount,
    updateBankAccount,
    deleteBankAccount,
    recordTransfer
  } = useERP();

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isBankConfigModalOpen, setIsBankConfigModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [previewAttachmentUrl, setPreviewAttachmentUrl] = useState<string | null>(null);

  // Filter state
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form Tx (Pengeluaran)
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<FinanceTransaction['type']>('EXPENSE_OPERATIONAL');
  const [category, setCategory] = useState<FinanceTransaction['category']>('Biaya Operasional');
  const [amount, setAmount] = useState<number>(100000);
  const [account, setAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [notes, setNotes] = useState('');
  const [txAttachmentUrl, setTxAttachmentUrl] = useState<string>('');

  // Payment Form (Penerimaan Customer)
  const [paymentProjectId, setPaymentProjectId] = useState('');
  const [paymentType, setPaymentType] = useState<'DP' | 'PELUNASAN'>('DP');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentAccount, setPaymentAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [paymentAttachmentUrl, setPaymentAttachmentUrl] = useState<string>('');

  // Transfer Form (Pindah Dompet / Tarik Tunai)
  const [transferFromAccount, setTransferFromAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [transferToAccount, setTransferToAccount] = useState<string>(bankAccounts[1]?.name || 'Kas Tunai Workshop');
  const [transferAmount, setTransferAmount] = useState<number>(200000);
  const [transferDate, setTransferDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [transferNotes, setTransferNotes] = useState<string>('Tarik tunai dari BCA ke Kas Tunai Workshop');
  const [transferAttachmentUrl, setTransferAttachmentUrl] = useState<string>('');

  // Bank Account Config Form
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [bankFormName, setBankFormName] = useState('');
  const [bankFormBankName, setBankFormBankName] = useState('');
  const [bankFormAccNumber, setBankFormAccNumber] = useState('');
  const [bankFormHolder, setBankFormHolder] = useState('');
  const [bankFormType, setBankFormType] = useState<'Bank' | 'Kas' | 'E-Wallet'>('Bank');
  const [bankFormInitBalance, setBankFormInitBalance] = useState<number>(0);
  const [bankFormNotes, setBankFormNotes] = useState('');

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

  // Dynamic Account Balance Calculation
  const calculateAccountBalance = (accountName: string) => {
    const bankObj = bankAccounts.find(b => b.name === accountName);
    let balance = bankObj ? (bankObj.initialBalance || 0) : 0;

    financeTransactions.forEach(t => {
      if (t.type === 'INCOME_DP' || t.type === 'INCOME_PELUNASAN') {
        if (t.account === accountName) balance += t.amount;
      } else if (t.type === 'TRANSFER') {
        if (t.account === accountName) balance -= t.amount;      // Source account
        if (t.toAccount === accountName) balance += t.amount;    // Destination account
      } else {
        if (t.account === accountName) balance -= t.amount;      // Expense
      }
    });

    return balance;
  };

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

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferFromAccount === transferToAccount) {
      alert('Rekening Asal dan Rekening Tujuan tidak boleh sama!');
      return;
    }
    if (transferAmount <= 0) {
      alert('Masukkan nominal transfer yang valid!');
      return;
    }

    recordTransfer(
      transferFromAccount,
      transferToAccount,
      transferAmount,
      transferDate,
      transferNotes,
      transferAttachmentUrl
    );

    setIsTransferModalOpen(false);
    setTransferAttachmentUrl('');
  };

  // Bank Config Submit
  const handleBankConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankFormName || !bankFormBankName) {
      alert('Lengkapi nama akun dan nama bank!');
      return;
    }

    if (editingBankId) {
      await updateBankAccount(editingBankId, {
        name: bankFormName,
        bankName: bankFormBankName,
        accountNumber: bankFormAccNumber,
        holderName: bankFormHolder,
        type: bankFormType,
        initialBalance: bankFormInitBalance,
        notes: bankFormNotes,
      });
    } else {
      await addBankAccount({
        name: bankFormName,
        bankName: bankFormBankName,
        accountNumber: bankFormAccNumber,
        holderName: bankFormHolder,
        type: bankFormType,
        initialBalance: bankFormInitBalance,
        notes: bankFormNotes,
      });
    }

    resetBankForm();
  };

  const startEditBank = (bank: BankAccount) => {
    setEditingBankId(bank.id);
    setBankFormName(bank.name);
    setBankFormBankName(bank.bankName);
    setBankFormAccNumber(bank.accountNumber || '');
    setBankFormHolder(bank.holderName || '');
    setBankFormType(bank.type);
    setBankFormInitBalance(bank.initialBalance || 0);
    setBankFormNotes(bank.notes || '');
  };

  const resetBankForm = () => {
    setEditingBankId(null);
    setBankFormName('');
    setBankFormBankName('');
    setBankFormAccNumber('');
    setBankFormHolder('');
    setBankFormType('Bank');
    setBankFormInitBalance(0);
    setBankFormNotes('');
  };

  const handleDeleteBank = async (bankId: string, bankName: string) => {
    if (window.confirm(`Hapus rekening bank "${bankName}"? Rekening ini akan dihapus dari daftar opsi.`)) {
      await deleteBankAccount(bankId);
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Filtered Transactions
  const filteredTransactions = financeTransactions.filter(tx => {
    const matchesSearch = 
      (tx.projectName && tx.projectName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.notes && tx.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.account && tx.account.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.toAccount && tx.toAccount.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.category && tx.category.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterType === 'income') return tx.type === 'INCOME_DP' || tx.type === 'INCOME_PELUNASAN';
    if (filterType === 'expense') return tx.type !== 'INCOME_DP' && tx.type !== 'INCOME_PELUNASAN' && tx.type !== 'TRANSFER';
    if (filterType === 'transfer') return tx.type === 'TRANSFER';

    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            Keuangan, Kas & Konfigurasi Rekening
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan penerimaan customer, pengeluaran vendor, transfer antar dompet/bank, dan konfigurasi rekening resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsBankConfigModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span>Kelola Bank & Dompet</span>
          </button>

          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transfer / Pindah Dompet</span>
          </button>

          <button
            onClick={() => setIsPaymentModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Terima Pembayaran</span>
          </button>

          <button
            onClick={() => setIsTxModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      </div>

      {/* Account Balance Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400" />
            Daftar Rekening Bank & Kas ({bankAccounts.length})
          </h2>
          <button
            onClick={() => setIsBankConfigModalOpen(true)}
            className="text-xs text-amber-400 hover:underline font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah / Edit Rekening</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {bankAccounts.map((bank) => {
            const currentBal = calculateAccountBalance(bank.name);
            const isKas = bank.type === 'Kas';
            const isEwallet = bank.type === 'E-Wallet';

            return (
              <div 
                key={bank.id} 
                className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden group hover:border-slate-700 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                      {bank.bankName} • {bank.type}
                    </span>
                    <h3 className="font-bold text-white text-sm mt-0.5">
                      {bank.name}
                    </h3>
                  </div>

                  <div className={`p-2.5 rounded-xl border ${
                    isKas ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    isEwallet ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                    'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {isKas ? <Wallet className="w-5 h-5" /> :
                     isEwallet ? <Smartphone className="w-5 h-5" /> :
                     <CreditCard className="w-5 h-5" />}
                  </div>
                </div>

                <div className="mt-4">
                  <span className="text-[10px] text-slate-400 uppercase">Saldo Terkalkulasi Realtime:</span>
                  <div className={`text-xl font-black mt-0.5 ${currentBal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatIDR(currentBal)}
                  </div>
                </div>

                {bank.accountNumber && (
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{bank.accountNumber}</span>
                    <span className="truncate max-w-[120px]">{bank.holderName || '-'}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Transactions History Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/60">
          
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white">
              Riwayat Transaksi Keuangan ({filteredTransactions.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari transaksi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-white text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 w-44"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  filterType === 'all' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setFilterType('income')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  filterType === 'income' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400 hover:text-white'
                }`}
              >
                Pemasukan
              </button>
              <button
                onClick={() => setFilterType('expense')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  filterType === 'expense' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'text-slate-400 hover:text-white'
                }`}
              >
                Pengeluaran
              </button>
              <button
                onClick={() => setFilterType('transfer')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  filterType === 'transfer' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' : 'text-slate-400 hover:text-white'
                }`}
              >
                Transfer / Pindah Dompet
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Jenis / Kategori</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Rekening Akun</th>
                <th className="px-4 py-3 text-right">Nominal (Rp)</th>
                <th className="px-4 py-3 text-center">Bukti / Struk</th>
                <th className="px-4 py-3">Catatan / Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    Tidak ada transaksi yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isIncome = tx.type === 'INCOME_DP' || tx.type === 'INCOME_PELUNASAN';
                  const isTransfer = tx.type === 'TRANSFER';

                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                          isIncome ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          isTransfer ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                          'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        }`}>
                          {tx.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-white truncate max-w-[180px]">
                        {tx.projectName || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-300 font-medium">
                        {isTransfer ? (
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-semibold text-rose-300">{tx.account}</span>
                            <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span className="font-semibold text-emerald-300">{tx.toAccount}</span>
                          </div>
                        ) : (
                          <span>{tx.account}</span>
                        )}
                      </td>
                      <td className={`px-4 py-3 text-right font-bold font-mono whitespace-nowrap ${
                        isIncome ? 'text-emerald-400' :
                        isTransfer ? 'text-blue-300' : 'text-rose-400'
                      }`}>
                        {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}{formatIDR(tx.amount)}
                      </td>
                      <td className="px-4 py-3 text-center">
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transfer / Pindah Dompet Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-400" />
                Transfer / Pindah Dompet (Tarik Tunai)
              </h3>
              <button onClick={() => setIsTransferModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Rekening Sumber (Asal)</label>
                <select
                  required
                  value={transferFromAccount}
                  onChange={(e) => setTransferFromAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.name}>
                      {b.name} ({b.bankName}) — Saldo: {formatIDR(calculateAccountBalance(b.name))}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Rekening / Kas Tujuan</label>
                <select
                  required
                  value={transferToAccount}
                  onChange={(e) => setTransferToAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                >
                  {bankAccounts.filter(b => b.name !== transferFromAccount).map(b => (
                    <option key={b.id} value={b.name}>
                      {b.name} ({b.bankName}) — Saldo: {formatIDR(calculateAccountBalance(b.name))}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nominal Transfer / Tarik Tunai (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={1000}
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-blue-400 font-extrabold text-base rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  required
                  value={transferDate}
                  onChange={(e) => setTransferDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Catatan / Keterangan</label>
                <input
                  type="text"
                  placeholder="Contoh: Tarik tunai BCA 200rb pindah ke Kas Tunai Workshop"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Upload Struk Transfer / Struk ATM (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, setTransferAttachmentUrl)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {transferAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-blue-500/30 rounded-lg">
                    <img src={transferAttachmentUrl} alt="Struk Transfer" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-blue-400 font-medium">Struk terlampir (Siap diproses)</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Proses Transfer / Pindah Dompet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bank Accounts Configuration Modal */}
      {isBankConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-6">
            
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-amber-400" />
                Konfigurasi Rekening Bank & Kas Tunai
              </h2>
              <button onClick={() => setIsBankConfigModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              {/* Add / Edit Bank Form */}
              <form onSubmit={handleBankConfigSubmit} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="text-xs font-bold text-amber-400 flex items-center justify-between">
                  <span>{editingBankId ? 'Edit Rekening Bank' : '+ Tambah Rekening Baru'}</span>
                  {editingBankId && (
                    <button
                      type="button"
                      onClick={resetBankForm}
                      className="text-[11px] text-slate-400 hover:underline"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Nama Tampilan Akun *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Bank BCA Utama"
                      value={bankFormName}
                      onChange={(e) => setBankFormName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Nama Bank / Provider *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: BCA, BRI, Kas Tunai, DANA"
                      value={bankFormBankName}
                      onChange={(e) => setBankFormBankName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Nomor Rekening</label>
                    <input
                      type="text"
                      placeholder="Contoh: 123-456-7890"
                      value={bankFormAccNumber}
                      onChange={(e) => setBankFormAccNumber(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Atas Nama (Owner / Usaha)</label>
                    <input
                      type="text"
                      placeholder="Contoh: PT SAVZ Konveksi"
                      value={bankFormHolder}
                      onChange={(e) => setBankFormHolder(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Tipe Akun</label>
                    <select
                      value={bankFormType}
                      onChange={(e) => setBankFormType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    >
                      <option value="Bank">Bank Transfer</option>
                      <option value="Kas">Kas Tunai Workshop</option>
                      <option value="E-Wallet">E-Wallet (Digital)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Saldo Awal Modal (Rp)</label>
                    <input
                      type="number"
                      value={bankFormInitBalance}
                      onChange={(e) => setBankFormInitBalance(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 text-emerald-400 font-bold rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm"
                  >
                    {editingBankId ? 'Simpan Perubahan' : '+ Tambah Rekening'}
                  </button>
                </div>
              </form>

              {/* Bank Accounts Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <div className="bg-slate-950 px-4 py-2.5 text-xs font-bold text-slate-300 border-b border-slate-800">
                  Daftar Rekening Terdaftar
                </div>
                <div className="divide-y divide-slate-800 max-h-60 overflow-y-auto">
                  {bankAccounts.map((b) => (
                    <div key={b.id} className="p-3 bg-slate-900/50 flex items-center justify-between text-xs hover:bg-slate-800/40 transition-colors">
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{b.name}</span>
                          <span className="text-[10px] font-mono bg-slate-800 px-1.5 py-0.5 rounded text-amber-400">
                            {b.bankName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {b.accountNumber ? `${b.accountNumber} a.n ${b.holderName || '-'}` : 'Kas Tunai'} • Saldo Live: <strong className="text-emerald-400">{formatIDR(calculateAccountBalance(b.name))}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => startEditBank(b)}
                          className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-md transition-colors"
                          title="Edit Rekening"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBank(b.id, b.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-md transition-colors"
                          title="Hapus Rekening"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsBankConfigModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl"
              >
                Selesai
              </button>
            </div>

          </div>
        </div>
      )}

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
                    onChange={(e) => setPaymentAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    {bankAccounts.map(b => (
                      <option key={b.id} value={b.name}>
                        {b.name} ({b.bankName})
                      </option>
                    ))}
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
                    onChange={(e) => setAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    {bankAccounts.map(b => (
                      <option key={b.id} value={b.name}>
                        {b.name} ({b.bankName})
                      </option>
                    ))}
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
