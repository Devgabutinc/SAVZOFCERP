import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { FinanceTransaction, BankAccount, TransactionCategory, FixedAsset, DebtItem, isIncomeTransaction } from '../types';
import { downloadCashFlowPDF, downloadJournalPDF } from '../utils/financePdf';
import { 
  NeracaView, 
  HutangPiutangView, 
  AsetTetapView, 
  LaporanEvaluasiKategoriView,
  AuditDatabaseView,
  DebtModal, 
  DebtPayModal, 
  AssetModal 
} from './AccountingExtraViews';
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
  Filter,
  Tags,
  FolderPlus,
  Printer,
  Lock,
  Scale,
  Wrench,
  ShieldAlert,
  TrendingUp,
  PiggyBank,
  FileText,
  Layers,
  Coins,
  Truck,
  HandCoins,
  Calendar,
  BarChart3,
  Sparkles
} from 'lucide-react';

export const FinanceModule: React.FC = () => {
  const { 
    currentUser,
    userRole,
    financeTransactions, 
    bankAccounts,
    fixedAssets = [],
    debts = [],
    transactionCategories = [],
    projects, 
    spks = [],
    inventory = [],
    addFinanceTransaction, 
    updateFinanceTransaction,
    deleteFinanceTransaction,
    recordDPPayment, 
    companyProfile,
    recordFinalPayment,
    addBankAccount,
    updateBankAccount,
    deleteBankAccount,
    addTransactionCategory,
    updateTransactionCategory,
    deleteTransactionCategory,
    recordTransfer,
    addFixedAsset,
    updateFixedAsset,
    deleteFixedAsset,
    addDebt,
    recordDebtPayment,
    deleteDebt,
    recordSPKPayment,
    getAccountBalance,
    getProjectFinancialSummary,
    auditAndRepairFinancialData,
    syncProjectPayments
  } = useERP();

  // Navigation Tab State
  const [activeTab, setActiveTab] = useState<'jurnal' | 'neraca' | 'hutang-piutang' | 'aset-tetap' | 'kategori' | 'arus-kas' | 'evaluasi-kategori' | 'audit-db'>('jurnal');

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isBankConfigModalOpen, setIsBankConfigModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [previewAttachmentUrl, setPreviewAttachmentUrl] = useState<string | null>(null);

  // New Accounting Modals State (Aset Tetap & Hutang Piutang)
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [isDebtPayModalOpen, setIsDebtPayModalOpen] = useState(false);
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);

  // Debt Form State (Pinjaman Pemilik / Hutang Usaha)
  const [debtTitle, setDebtTitle] = useState('Pinjaman Pemilik - Angkut & Beli Mesin Bordir');
  const [debtType, setDebtType] = useState<'HUTANG_PEMILIK' | 'HUTANG_SUPPLIER' | 'HUTANG_BANK' | 'PIUTANG_CUSTOMER'>('HUTANG_PEMILIK');
  const [debtCounterparty, setDebtCounterparty] = useState('Pemilik (Fakhri)');
  const [debtAmount, setDebtAmount] = useState<number>(10000000);
  const [debtDepositAccount, setDebtDepositAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [debtRecordInjection, setDebtRecordInjection] = useState<boolean>(true);
  const [debtDueDate, setDebtDueDate] = useState<string>('');
  const [debtNotes, setDebtNotes] = useState<string>('Pinjaman modal pemilik 10jt untuk ongkos angkut & pembelian mesin bordir computer');

  // Debt Payment Form State
  const [selectedDebtForPay, setSelectedDebtForPay] = useState<DebtItem | null>(null);
  const [payDebtAmount, setPayDebtAmount] = useState<number>(0);
  const [payDebtAccount, setPayDebtAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [payDebtDate, setPayDebtDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payDebtNotes, setPayDebtNotes] = useState<string>('');

  // Fixed Asset Form State (Mesin & Peralatan)
  const [assetName, setAssetName] = useState('Mesin Bordir Computer 12 Head');
  const [assetCategory, setAssetCategory] = useState<'Mesin Production' | 'Peralatan Workshop' | 'Kendaraan Operasional' | 'Gedung & Bangunan' | 'Elektronik & Kantor'>('Mesin Production');
  const [assetPurchaseDate, setAssetPurchaseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [assetPurchasePrice, setAssetPurchasePrice] = useState<number>(10000000);
  const [assetUsefulLife, setAssetUsefulLife] = useState<number>(5);
  const [assetStatus, setAssetStatus] = useState<'Aktif' | 'Rusak / Perbaikan' | 'Dijual / Afkir'>('Aktif');
  const [assetFundingAccount, setAssetFundingAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [assetRecordExpense, setAssetRecordExpense] = useState<boolean>(true);
  const [assetNotes, setAssetNotes] = useState<string>('Mesin bordir baru untuk workshop konveksi');

  // Filter state
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [periodType, setPeriodType] = useState<'all' | 'today' | 'this_month' | 'last_month' | 'this_year' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Date in Period Helper
  const isDateInPeriod = (dateStr?: string) => {
    if (!dateStr || periodType === 'all') return true;
    
    const cleanDate = dateStr.slice(0, 10);
    const now = new Date();
    const yearNow = now.getFullYear();
    const monthNow = String(now.getMonth() + 1).padStart(2, '0');
    const todayStr = `${yearNow}-${monthNow}-${String(now.getDate()).padStart(2, '0')}`;
    const thisMonthPrefix = `${yearNow}-${monthNow}`;

    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = String(prevMonthDate.getMonth() + 1).padStart(2, '0');
    const lastMonthPrefix = `${prevYear}-${prevMonth}`;

    if (periodType === 'today') return cleanDate === todayStr;
    if (periodType === 'this_month') return cleanDate.startsWith(thisMonthPrefix);
    if (periodType === 'last_month') return cleanDate.startsWith(lastMonthPrefix);
    if (periodType === 'this_year') return cleanDate.startsWith(String(yearNow));
    if (periodType === 'custom') {
      if (startDate && cleanDate < startDate) return false;
      if (endDate && cleanDate > endDate) return false;
      return true;
    }
    return true;
  };

  const getPeriodLabel = () => {
    return periodType === 'today' ? 'Hari Ini' :
      periodType === 'this_month' ? 'Bulan Ini' :
      periodType === 'last_month' ? 'Bulan Lalu' :
      periodType === 'this_year' ? 'Tahun Ini' :
      periodType === 'custom' ? `Kustom (${startDate || 'Awal'} s.d ${endDate || 'Sekarang'})` : 'Semua Data';
  };

  // Form Tx (Pengeluaran)
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<FinanceTransaction['type']>('EXPENSE_OPERATIONAL');
  const [category, setCategory] = useState<string>('Biaya Operasional');
  const [amount, setAmount] = useState<number>(100000);
  const [account, setAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [notes, setNotes] = useState('');
  const [txAttachmentUrl, setTxAttachmentUrl] = useState<string>('');

  // Master Category Form
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catFormName, setCatFormName] = useState('');
  const [catFormType, setCatFormType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [catFormDesc, setCatFormDesc] = useState('');

  // Payment Form (Penerimaan Customer & Pemasukan Lainnya)
  const [paymentProjectId, setPaymentProjectId] = useState('');
  const [paymentCategory, setPaymentCategory] = useState<string>('DP Customer');
  const [paymentType, setPaymentType] = useState<'DP' | 'PELUNASAN'>('DP');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentAccount, setPaymentAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [paymentAttachmentUrl, setPaymentAttachmentUrl] = useState<string>('');

  // Helper to determine if a transaction is income
  const isIncomeTx = (tx: FinanceTransaction) => {
    return isIncomeTransaction(tx, transactionCategories);
  };

  // Role Check (Khusus Owner)
  const isOwner = currentUser?.role === 'Owner' || userRole === 'Owner';

  // Edit Transaction State (Khusus Owner)
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [isEditTxModalOpen, setIsEditTxModalOpen] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editAccount, setEditAccount] = useState('');
  const [editToAccount, setEditToAccount] = useState('');
  const [editProjectId, setEditProjectId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editAttachmentUrl, setEditAttachmentUrl] = useState('');

  const handleOpenEditTxModal = (tx: FinanceTransaction) => {
    if (!isOwner) {
      alert('Akses Ditolak: Hanya pengguna dengan Role Owner yang diizinkan mengedit transaksi keuangan!');
      return;
    }
    setEditingTx(tx);
    setEditDate(tx.date || new Date().toISOString().split('T')[0]);
    setEditCategory(tx.category || 'Biaya Operasional');
    setEditAmount(tx.amount || 0);
    setEditAccount(tx.account || bankAccounts[0]?.name || 'Bank BCA Utama');
    setEditToAccount(tx.toAccount || bankAccounts[1]?.name || 'Kas Tunai Workshop');
    setEditProjectId(tx.projectId || '');
    setEditNotes(tx.notes || '');
    setEditAttachmentUrl(tx.attachmentUrl || '');
    setIsEditTxModalOpen(true);
  };

  const handleSaveEditTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) {
      alert('Akses Ditolak: Hanya Owner yang dapat menyimpan perubahan transaksi.');
      return;
    }
    if (!editingTx) return;
    if (editAmount <= 0) {
      alert('Nominal transaksi harus lebih besar dari 0!');
      return;
    }

    const selectedProj = projects.find(p => p.id === editProjectId);

    let updatedType = editingTx.type;
    if (editingTx.type !== 'TRANSFER') {
      const isInc = isIncomeTransaction({ ...editingTx, category: editCategory }, transactionCategories);
      if (isInc) {
        updatedType = editCategory === 'Pelunasan Customer' ? 'INCOME_PELUNASAN' : 'INCOME_DP';
      } else {
        if (editCategory.includes('Material') || editCategory.includes('Kain')) updatedType = 'EXPENSE_MATERIAL';
        else if (editCategory.includes('Vendor') || editCategory.includes('Jahit') || editCategory.includes('Bordir') || editCategory.includes('Sablon')) updatedType = 'EXPENSE_VENDOR_JAHIT';
        else if (editCategory.includes('Ongkir')) updatedType = 'EXPENSE_ONGKIR';
        else updatedType = 'EXPENSE_OPERATIONAL';
      }
    }

    await updateFinanceTransaction(editingTx.id, {
      type: updatedType,
      date: editDate,
      category: editCategory,
      amount: editAmount,
      account: editAccount,
      toAccount: editingTx.type === 'TRANSFER' ? editToAccount : undefined,
      projectId: editProjectId || undefined,
      projectName: selectedProj?.projectName || (editProjectId ? editingTx.projectName : undefined),
      notes: editNotes,
      attachmentUrl: editAttachmentUrl,
    });

    setIsEditTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDeleteTx = async (tx: FinanceTransaction) => {
    if (!isOwner) {
      alert('Akses Ditolak: Hanya pengguna dengan Role Owner yang diizinkan menghapus transaksi!');
      return;
    }
    if (window.confirm(`Apakah Anda yakin ingin menghapus transaksi "${tx.category}" sebesar ${formatIDR(tx.amount)}?`)) {
      await deleteFinanceTransaction(tx.id);
    }
  };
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
    return getAccountBalance(accountName);
  };

  const handleSelectPaymentCategory = (catName: string) => {
    setPaymentCategory(catName);
    if (catName === 'DP Customer') {
      setPaymentType('DP');
      if (paymentProjectId) handleSelectPaymentProject(paymentProjectId, 'DP');
    } else if (catName === 'Pelunasan Customer') {
      setPaymentType('PELUNASAN');
      if (paymentProjectId) handleSelectPaymentProject(paymentProjectId, 'PELUNASAN');
    }
  };

  const handleSelectPaymentProject = (pId: string, overrideType?: 'DP' | 'PELUNASAN') => {
    setPaymentProjectId(pId);
    const pType = overrideType || paymentType;
    const proj = projects.find(p => p.id === pId);
    if (proj) {
      if (pType === 'DP') {
        setPaymentAmount(Math.round(proj.totalSellingPrice * 0.5));
      } else {
        const remaining = proj.totalSellingPrice - (proj.paidDP || 0) - (proj.paidFinal || 0);
        setPaymentAmount(Math.max(0, remaining));
      }
    }
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) {
      alert('Masukkan nominal pemasukan yang valid!');
      return;
    }

    const date = new Date().toISOString().split('T')[0];
    const selectedProj = projects.find(p => p.id === paymentProjectId);

    if (paymentCategory === 'DP Customer' && paymentProjectId) {
      recordDPPayment(
        paymentProjectId, 
        paymentAmount, 
        paymentAccount as any, 
        date, 
        paymentNotes || `Pembayaran DP Customer (${selectedProj?.projectName || ''})`, 
        paymentAttachmentUrl
      );
    } else if (paymentCategory === 'Pelunasan Customer' && paymentProjectId) {
      recordFinalPayment(
        paymentProjectId, 
        paymentAmount, 
        paymentAccount as any, 
        date, 
        paymentNotes || `Pembayaran Pelunasan Customer (${selectedProj?.projectName || ''})`, 
        paymentAttachmentUrl
      );
    } else {
      // Non-project income OR custom income categories (e.g. Suntikan Modal / Investasi Owner, Penjualan Perca, etc.)
      addFinanceTransaction({
        date,
        projectId: paymentProjectId || undefined,
        projectName: selectedProj?.projectName,
        type: 'INCOME_DP',
        category: paymentCategory,
        amount: paymentAmount,
        account: paymentAccount,
        notes: paymentNotes || `Pemasukan: ${paymentCategory}`,
        paymentStatus: 'Lunas',
        attachmentUrl: paymentAttachmentUrl,
      });
    }

    setIsPaymentModalOpen(false);
    setPaymentAttachmentUrl('');
    setPaymentNotes('');
    setPaymentAmount(0);
  };

  const handleCreateTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      alert('Masukkan nominal transaksi pengeluaran yang valid!');
      return;
    }

    const currentBalance = calculateAccountBalance(account);
    if (currentBalance < amount) {
      alert(`Saldo ${account} tidak mencukupi untuk pengeluaran ini! Saldo Tersedia: ${formatIDR(currentBalance)}, Dibutuhkan: ${formatIDR(amount)}`);
      return;
    }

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

    const currentBalance = calculateAccountBalance(transferFromAccount);
    if (currentBalance < transferAmount) {
      alert(`Saldo ${transferFromAccount} tidak mencukupi untuk transfer ini! Saldo Tersedia: ${formatIDR(currentBalance)}, Dibutuhkan: ${formatIDR(transferAmount)}`);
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

    const today = new Date().toISOString().split('T')[0];

    if (editingBankId) {
      const oldBank = bankAccounts.find(b => b.id === editingBankId);
      if (oldBank) {
        const currentLiveBalance = calculateAccountBalance(oldBank.name);
        const targetBalance = bankFormInitBalance;
        const diff = targetBalance - currentLiveBalance;

        // 1. Record adjustment transaction if balance is changed
        if (diff !== 0) {
          const isPositive = diff > 0;
          const absDiff = Math.abs(diff);

          addFinanceTransaction({
            date: today,
            type: isPositive ? 'INCOME_DP' : 'EXPENSE_OPERATIONAL',
            category: 'Penyesuaian Saldo Kas / Bank',
            amount: absDiff,
            account: bankFormName,
            notes: `Penyesuaian saldo bank ${bankFormName} (${isPositive ? 'Koreksi Tambah' : 'Koreksi Kurang'} dari ${formatIDR(currentLiveBalance)} menjadi ${formatIDR(targetBalance)})`,
            paymentStatus: 'Lunas',
          });
        }

        // 2. If bank account name changed, update existing transactions
        if (oldBank.name !== bankFormName) {
          financeTransactions.forEach(t => {
            const updates: Partial<FinanceTransaction> = {};
            if (t.account === oldBank.name) updates.account = bankFormName;
            if (t.toAccount === oldBank.name) updates.toAccount = bankFormName;
            if (Object.keys(updates).length > 0) {
              updateFinanceTransaction(t.id, updates);
            }
          });
        }

        // 3. Update Bank Account document
        await updateBankAccount(editingBankId, {
          name: bankFormName,
          bankName: bankFormBankName,
          accountNumber: bankFormAccNumber,
          holderName: bankFormHolder,
          type: bankFormType,
          initialBalance: oldBank.initialBalance || 0,
          notes: bankFormNotes,
        });
      }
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

      if (bankFormInitBalance > 0) {
        addFinanceTransaction({
          date: today,
          type: 'INCOME_DP',
          category: 'Suntikan Modal / Investasi Owner',
          amount: bankFormInitBalance,
          account: bankFormName,
          notes: `Saldo awal pembukaan rekening / kas ${bankFormName}`,
          paymentStatus: 'Lunas',
        });
      }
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
    setBankFormInitBalance(calculateAccountBalance(bank.name));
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

  // Master Category CRUD Handlers
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catFormName.trim()) {
      alert('Masukkan nama kategori!');
      return;
    }

    if (editingCatId) {
      await updateTransactionCategory(editingCatId, {
        name: catFormName,
        type: catFormType,
        description: catFormDesc,
      });
    } else {
      await addTransactionCategory({
        name: catFormName,
        type: catFormType,
        description: catFormDesc,
      });
    }

    resetCategoryForm();
  };

  const startEditCat = (cat: TransactionCategory) => {
    setEditingCatId(cat.id);
    setCatFormName(cat.name);
    setCatFormType(cat.type);
    setCatFormDesc(cat.description || '');
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatFormName('');
    setCatFormType('EXPENSE');
    setCatFormDesc('');
  };

  const handleDeleteCat = async (catId: string, catName: string) => {
    if (window.confirm(`Hapus kategori transaksi "${catName}"?`)) {
      await deleteTransactionCategory(catId);
    }
  };

  const handleDeleteBank = async (bankId: string, bankName: string) => {
    if (window.confirm(`Hapus rekening bank "${bankName}"? Rekening ini akan dihapus dari daftar opsi.`)) {
      await deleteBankAccount(bankId);
    }
  };

  // Debt / Loan Submission
  const handleCreateDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (debtAmount <= 0) {
      alert('Nominal pinjaman/hutang harus lebih besar dari 0!');
      return;
    }

    await addDebt(
      {
        title: debtTitle,
        type: debtType,
        counterparty: debtCounterparty,
        initialAmount: debtAmount,
        dueDate: debtDueDate || undefined,
        notes: debtNotes,
      },
      debtRecordInjection,
      debtDepositAccount
    );

    setIsDebtModalOpen(false);
  };

  // Debt Payment Submission
  const handleDebtPaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebtForPay) return;
    if (payDebtAmount <= 0) {
      alert('Masukkan nominal pembayaran yang valid!');
      return;
    }

    await recordDebtPayment(
      selectedDebtForPay.id,
      payDebtAmount,
      payDebtAccount,
      payDebtDate,
      payDebtNotes
    );

    setIsDebtPayModalOpen(false);
    setSelectedDebtForPay(null);
  };

  // Fixed Asset Submission
  const handleCreateAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (assetPurchasePrice <= 0) {
      alert('Harga perolehan mesin/aset harus lebih besar dari 0!');
      return;
    }

    await addFixedAsset(
      {
        name: assetName,
        category: assetCategory,
        purchaseDate: assetPurchaseDate,
        purchasePrice: assetPurchasePrice,
        usefulLifeYears: assetUsefulLife,
        status: assetStatus,
        fundingAccount: assetFundingAccount,
        notes: assetNotes,
      },
      assetRecordExpense,
      assetFundingAccount
    );

    setIsAssetModalOpen(false);
  };

  // Quick Preset Shortcut for 10Jt Owner Loan for Embroidery Machine
  const openQuickOwnerLoanModal = () => {
    setDebtTitle('Pinjaman Pemilik - Angkut & Beli Mesin Bordir');
    setDebtType('HUTANG_PEMILIK');
    setDebtCounterparty('Pemilik (Fakhri)');
    setDebtAmount(10000000);
    setDebtDepositAccount(bankAccounts[0]?.name || 'Bank BCA Utama');
    setDebtRecordInjection(true);
    setDebtNotes('Pinjaman modal konveksi 10jt untuk ongkos angkut & pembelian mesin bordir computer');
    setIsDebtModalOpen(true);
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Filtered Transactions
  const filteredTransactions = financeTransactions.filter(tx => {
    if (!isDateInPeriod(tx.date)) return false;

    const matchesSearch = 
      (tx.projectName && tx.projectName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.notes && tx.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.account && tx.account.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.toAccount && tx.toAccount.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.category && tx.category.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterType === 'income') return isIncomeTx(tx);
    if (filterType === 'expense') return !isIncomeTx(tx) && tx.type !== 'TRANSFER';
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
            onClick={openQuickOwnerLoanModal}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md border border-indigo-400/30"
            title="Tambah Pinjaman Pemilik / Hutang & Piutang Modal"
          >
            <HandCoins className="w-3.5 h-3.5 text-amber-300" />
            <span>+ Hutang & Piutang</span>
          </button>

          <button
            onClick={() => setIsAssetModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md border border-purple-400/30"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-300" />
            <span>+ Beli / Tambah Mesin</span>
          </button>

          <button
            onClick={() => setIsBankConfigModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span>Kelola Bank</span>
          </button>

          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transfer</span>
          </button>

          <button
            onClick={() => setIsPaymentModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>+ Pemasukan</span>
          </button>

          <button
            onClick={() => setIsTxModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Pengeluaran</span>
          </button>
        </div>
      </div>

      {/* FILTER PERIODE TANGGAL & BULAN */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mr-1">
            <Calendar className="w-4 h-4 text-amber-400" />
            Filter Periode Laporan:
          </span>
          
          <button
            onClick={() => setPeriodType('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'all'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Semua Data
          </button>

          <button
            onClick={() => setPeriodType('today')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'today'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Hari Ini
          </button>

          <button
            onClick={() => setPeriodType('this_month')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'this_month'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Bulan Ini
          </button>

          <button
            onClick={() => setPeriodType('last_month')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'last_month'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Bulan Lalu
          </button>

          <button
            onClick={() => setPeriodType('this_year')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'this_year'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Tahun Ini
          </button>

          <button
            onClick={() => setPeriodType('custom')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              periodType === 'custom'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Kustom Tanggal
          </button>
        </div>

        {periodType === 'custom' && (
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <label className="text-slate-400">Dari:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-amber-500"
            />
            <label className="text-slate-400">s.d.:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-2 rounded-2xl border border-slate-800">
        <button
          onClick={() => setActiveTab('jurnal')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'jurnal'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>1. Jurnal Transaksi</span>
        </button>

        <button
          onClick={() => setActiveTab('neraca')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'neraca'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Scale className="w-4 h-4 text-amber-400" />
          <span>2. Neraca & Posisi Aset</span>
        </button>

        <button
          onClick={() => setActiveTab('hutang-piutang')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'hutang-piutang'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <HandCoins className="w-4 h-4 text-indigo-400" />
          <span>3. Hutang & Piutang ({debts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('aset-tetap')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'aset-tetap'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Wrench className="w-4 h-4 text-purple-400" />
          <span>4. Aset Tetap & Mesin ({fixedAssets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('kategori')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'kategori'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Tags className="w-4 h-4" />
          <span>5. Master Kategori</span>
        </button>

        <button
          onClick={() => setActiveTab('arus-kas')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'arus-kas'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Wallet className="w-4 h-4 text-emerald-400" />
          <span>6. Arus Kas</span>
        </button>

        <button
          onClick={() => setActiveTab('evaluasi-kategori')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'evaluasi-kategori'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-rose-400" />
          <span>7. Evaluasi Bulanan Kategori</span>
        </button>

        <button
          onClick={() => setActiveTab('audit-db')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'audit-db'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-amber-400/90 hover:text-white hover:bg-amber-500/10 border border-amber-500/20'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>8. Audit & Sinkronisasi DB</span>
        </button>
      </div>

      {/* TAB 1: JURNAL & REKENING BANK */}
      {activeTab === 'jurnal' && (
        <div className="space-y-6">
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
            <button
              onClick={() => downloadJournalPDF(filteredTransactions, filterType, getPeriodLabel(), transactionCategories)}
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-xl transition-all text-xs shadow-md shrink-0 cursor-pointer ml-2"
              title="Download PDF Riwayat Jurnal Transaksi Keuangan"
            >
              <Printer className="w-3.5 h-3.5 text-slate-950" />
              <span>Cetak Jurnal PDF</span>
            </button>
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

        {!isOwner && (
          <div className="mx-6 mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Akses Dibatasi:</strong> Anda saat ini login sebagai <strong className="text-white capitalize">{currentUser?.role || userRole}</strong>. Fitur <strong>Edit & Hapus Transaksi</strong> pada Riwayat Transaksi hanya diizinkan untuk akun dengan Role <strong className="text-emerald-400">Owner</strong>.
              </span>
            </div>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md font-mono">Read-Only History</span>
          </div>
        )}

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
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-400">
                    Tidak ada transaksi yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isIncome = isIncomeTx(tx);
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
                      <td className="px-4 py-3 text-xs text-slate-400 truncate max-w-[200px]">
                        {tx.notes}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {isOwner ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenEditTxModal(tx)}
                              title="Edit Transaksi (Khusus Owner)"
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg transition-colors text-xs font-semibold"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteTx(tx)}
                              title="Hapus Transaksi (Khusus Owner)"
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span 
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800"
                            title="Khusus Role Owner: Staff / Finance tidak dapat mengubah riwayat transaksi"
                          >
                            <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>Owner Only</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )}

      {/* TAB 2: NERACA & POSISI ASET */}
      {activeTab === 'neraca' && (
        <NeracaView
          bankAccounts={bankAccounts}
          fixedAssets={fixedAssets}
          debts={debts}
          projects={projects}
          spks={spks}
          inventory={inventory}
          getAccountBalance={calculateAccountBalance}
          formatIDR={formatIDR}
          openQuickOwnerLoanModal={openQuickOwnerLoanModal}
          openAssetModal={() => setIsAssetModalOpen(true)}
        />
      )}

      {/* TAB 3: HUTANG & PIUTANG */}
      {activeTab === 'hutang-piutang' && (
        <HutangPiutangView
          debts={debts.filter(d => isDateInPeriod(d.createdAt))}
          projects={projects}
          spks={spks}
          bankAccounts={bankAccounts}
          formatIDR={formatIDR}
          openQuickOwnerLoanModal={openQuickOwnerLoanModal}
          openDebtModal={() => setIsDebtModalOpen(true)}
          onOpenPayDebt={(debt) => {
            setSelectedDebtForPay(debt);
            setPayDebtAmount(debt.remainingAmount);
            setIsDebtPayModalOpen(true);
          }}
          onDeleteDebt={deleteDebt}
          recordDPPayment={recordDPPayment}
          recordFinalPayment={recordFinalPayment}
          recordSPKPayment={recordSPKPayment}
          getProjectFinancialSummary={getProjectFinancialSummary}
        />
      )}

      {/* TAB 4: ASET TETAP & MESIN */}
      {activeTab === 'aset-tetap' && (
        <AsetTetapView
          fixedAssets={fixedAssets.filter(f => isDateInPeriod(f.purchaseDate))}
          formatIDR={formatIDR}
          openAssetModal={() => setIsAssetModalOpen(true)}
          onDeleteAsset={deleteFixedAsset}
          onUpdateAsset={updateFixedAsset}
        />
      )}

      {/* TAB 5: MASTER KATEGORI TRANSAKSI */}
      {activeTab === 'kategori' && (
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Tags className="w-5 h-5 text-amber-400" />
                  Master Kategori Transaksi Pemasukan & Pengeluaran
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Kelola kategori kustom untuk mengelompokkan transaksi keuangan konveksi secara fleksibel.
                </p>
              </div>

              <button
                onClick={() => {
                  resetCategoryForm();
                  setIsCategoryModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Kategori Baru</span>
              </button>
            </div>

            {/* List Categories Grid (Grouped by Pemasukan & Pengeluaran) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Category Pemasukan (Income) */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-bold text-emerald-400 text-sm flex items-center gap-1.5">
                    <ArrowUpRight className="w-4 h-4" />
                    Kategori Pemasukan (Income)
                  </h3>
                  <span className="text-xs font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                    {transactionCategories.filter(c => c.type === 'INCOME').length} Kategori
                  </span>
                </div>

                <div className="space-y-2">
                  {transactionCategories.filter(c => c.type === 'INCOME').map(cat => (
                    <div key={cat.id} className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-white text-xs">{cat.name}</div>
                        {cat.description && <div className="text-[11px] text-slate-400 mt-0.5">{cat.description}</div>}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            startEditCat(cat);
                            setIsCategoryModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800"
                          title="Edit Kategori"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCat(cat.id, cat.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                          title="Hapus Kategori"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Category Pengeluaran (Expense) */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-bold text-rose-400 text-sm flex items-center gap-1.5">
                    <ArrowDownRight className="w-4 h-4" />
                    Kategori Pengeluaran (Expense)
                  </h3>
                  <span className="text-xs font-mono bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full font-bold">
                    {transactionCategories.filter(c => c.type === 'EXPENSE').length} Kategori
                  </span>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {transactionCategories.filter(c => c.type === 'EXPENSE').map(cat => (
                    <div key={cat.id} className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-white text-xs">{cat.name}</div>
                        {cat.description && <div className="text-[11px] text-slate-400 mt-0.5">{cat.description}</div>}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            startEditCat(cat);
                            setIsCategoryModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800"
                          title="Edit Kategori"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCat(cat.id, cat.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                          title="Hapus Kategori"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LAPORAN ARUS KAS */}
      {activeTab === 'arus-kas' && (
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-emerald-400" />
                  Laporan Arus Kas Operasional (Cash Flow)
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Arus Kas Masuk vs Arus Kas Keluar & Saldo Kas Terakhir ({
                    periodType === 'today' ? 'Hari Ini' :
                    periodType === 'this_month' ? 'Bulan Ini' :
                    periodType === 'last_month' ? 'Bulan Lalu' :
                    periodType === 'this_year' ? 'Tahun Ini' :
                    periodType === 'custom' ? `Kustom (${startDate} s.d ${endDate})` : 'Semua Periode'
                  }).
                </p>
              </div>

              <button
                onClick={() => downloadCashFlowPDF(filteredTransactions, bankAccounts, getPeriodLabel(), transactionCategories)}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md cursor-pointer"
                title="Download PDF Laporan Arus Kas"
              >
                <Printer className="w-4 h-4 text-white" />
                <span>Cetak PDF Arus Kas (+Catatan)</span>
              </button>
            </div>

            {/* Account Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 font-semibold uppercase">Total Penerimaan (In)</span>
                <div className="text-xl font-extrabold text-emerald-400 mt-1">
                  {formatIDR(
                    financeTransactions
                      .filter(t => isDateInPeriod(t.date) && isIncomeTx(t))
                      .reduce((sum, t) => sum + t.amount, 0)
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 font-semibold uppercase">Total Pengeluaran (Out)</span>
                <div className="text-xl font-extrabold text-rose-400 mt-1">
                  {formatIDR(
                    financeTransactions
                      .filter(t => isDateInPeriod(t.date) && !isIncomeTx(t) && t.type !== 'TRANSFER')
                      .reduce((sum, t) => sum + t.amount, 0)
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 font-semibold uppercase">Arus Kas Bersih (Net)</span>
                <div className="text-xl font-extrabold text-blue-400 mt-1">
                  {formatIDR(
                    financeTransactions
                      .filter(t => isDateInPeriod(t.date) && isIncomeTx(t))
                      .reduce((sum, t) => sum + t.amount, 0) -
                    financeTransactions
                      .filter(t => isDateInPeriod(t.date) && !isIncomeTx(t) && t.type !== 'TRANSFER')
                      .reduce((sum, t) => sum + t.amount, 0)
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 font-semibold uppercase">Total Kas Likuid</span>
                <div className="text-xl font-extrabold text-amber-400 mt-1">
                  {formatIDR(bankAccounts.reduce((sum, b) => sum + calculateAccountBalance(b.name), 0))}
                </div>
              </div>
            </div>

            {/* Table Detail Arus Kas dengan Catatan */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-white flex items-center justify-between">
                <span>Rincian Transaksi Arus Kas Periode Ini ({filteredTransactions.length} Transaksi)</span>
              </h3>

              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">Kategori</th>
                        <th className="p-3">Project / Catatan / Keterangan</th>
                        <th className="p-3">Rekening</th>
                        <th className="p-3 text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            Tidak ada transaksi arus kas untuk periode terpilih.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map(t => {
                          const isIncome = isIncomeTx(t);
                          return (
                            <tr key={t.id} className="hover:bg-slate-900/50">
                              <td className="p-3 font-mono text-slate-300 whitespace-nowrap">{t.date}</td>
                              <td className="p-3 font-semibold text-white">{t.category}</td>
                              <td className="p-3 text-slate-300">
                                {t.projectName ? <span className="font-bold text-amber-400 mr-1.5">[{t.projectName}]</span> : null}
                                <span>{t.notes || '-'}</span>
                              </td>
                              <td className="p-3 text-slate-400 whitespace-nowrap">{t.account}</td>
                              <td className={`p-3 text-right font-mono font-bold whitespace-nowrap ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {isIncome ? '+' : '-'}{formatIDR(t.amount)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: LAPORAN EVALUASI BULANAN PER KATEGORI */}
      {activeTab === 'evaluasi-kategori' && (
        <LaporanEvaluasiKategoriView
          financeTransactions={financeTransactions.filter(t => isDateInPeriod(t.date))}
          transactionCategories={transactionCategories}
          formatIDR={formatIDR}
          periodLabel={
            periodType === 'today' ? 'Hari Ini' :
            periodType === 'this_month' ? 'Bulan Ini' :
            periodType === 'last_month' ? 'Bulan Lalu' :
            periodType === 'this_year' ? 'Tahun Ini' :
            periodType === 'custom' ? `Kustom (${startDate} s.d ${endDate})` : 'Semua Data'
          }
        />
      )}

      {/* TAB 8: AUDIT & REKONSILIASI DATABASE KEUANGAN */}
      {activeTab === 'audit-db' && (
        <AuditDatabaseView
          projects={projects}
          financeTransactions={financeTransactions}
          getProjectFinancialSummary={getProjectFinancialSummary}
          auditAndRepairFinancialData={auditAndRepairFinancialData}
          syncProjectPayments={syncProjectPayments}
          formatIDR={formatIDR}
          onOpenEditTx={(tx) => handleOpenEditTxModal(tx)}
        />
      )}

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
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      {editingBankId ? 'Target Saldo Live / Penyesuaian (Rp) *' : 'Saldo Awal Modal (Rp)'}
                    </label>
                    <input
                      type="number"
                      value={bankFormInitBalance}
                      onChange={(e) => setBankFormInitBalance(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 text-emerald-400 font-bold rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      {editingBankId 
                        ? 'Ubah angka ini untuk menyesuaikan saldo live. Selisih akan otomatis dicatat di Jurnal Transaksi.'
                        : 'Saldo awal saat pertama kali mendaftarkan rekening.'}
                    </p>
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

      {/* Receive Customer Payment / Income Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-emerald-400" />
                Catat Pemasukan / Terima Pembayaran
              </h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecutePayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Kategori Pemasukan *
                </label>
                <select
                  value={paymentCategory}
                  onChange={(e) => handleSelectPaymentCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 font-bold text-emerald-400"
                >
                  {transactionCategories
                    .filter(c => c.type === 'INCOME')
                    .map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  {/* Fallback default categories if empty */}
                  {transactionCategories.filter(c => c.type === 'INCOME').length === 0 && (
                    <>
                      <option value="DP Customer">DP Customer</option>
                      <option value="Pelunasan Customer">Pelunasan Customer</option>
                      <option value="Penjualan Sisa Kain / Perca">Penjualan Sisa Kain / Perca</option>
                      <option value="Suntikan Modal / Investasi Owner">Suntikan Modal / Investasi Owner</option>
                      <option value="Pemasukan Lain-lain">Pemasukan Lain-lain</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Hubungkan ke Project {(paymentCategory === 'DP Customer' || paymentCategory === 'Pelunasan Customer') ? '(Sangat Direkomendasikan)' : '(Opsional)'}
                </label>
                <select
                  value={paymentProjectId}
                  onChange={(e) => handleSelectPaymentProject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="">-- Tanpa Project / Non-Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.projectName} ({p.customerName})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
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

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nominal (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={paymentAmount || ''}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    placeholder="Contoh: 5000000"
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold text-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan / Keterangan</label>
                <input
                  type="text"
                  placeholder={
                    paymentCategory === 'Suntikan Modal / Investasi Owner'
                      ? 'Contoh: Tambahan kas modal usaha dari Owner Fakhri...'
                      : paymentCategory === 'Penjualan Sisa Kain / Perca'
                      ? 'Contoh: Hasil penjualan sisa kain perca 20kg...'
                      : 'Contoh: Pembayaran DP / Pelunasan / Pemasukan...'
                  }
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Simpan Pemasukan</span>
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
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setType('EXPENSE_OPERATIONAL');
                    }}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    {transactionCategories
                      .filter(c => c.type === 'EXPENSE')
                      .map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    <option value="Biaya Operasional">Biaya Operasional Lainnya</option>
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

      {/* Modal Edit Transaksi (Khusus Owner) */}
      {isEditTxModalOpen && editingTx && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-xl">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Edit Transaksi Keuangan</h3>
                  <p className="text-xs text-amber-400 font-medium flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Fitur Koreksi Khusus Role Owner
                  </p>
                </div>
              </div>
              <button onClick={() => setIsEditTxModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTx} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Tanggal Transaksi *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Nominal (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editAmount || ''}
                    onChange={(e) => setEditAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 font-bold text-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Kategori Transaksi *</label>
                  <input
                    type="text"
                    required
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Rekening / Kas *</label>
                  <select
                    value={editAccount}
                    onChange={(e) => setEditAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
                    ))}
                  </select>
                </div>
              </div>

              {editingTx.type === 'TRANSFER' && (
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Rekening Tujuan (Transfer)</label>
                  <select
                    value={editToAccount}
                    onChange={(e) => setEditToAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Hubungkan ke Project (Opsional)</label>
                <select
                  value={editProjectId}
                  onChange={(e) => setEditProjectId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
                >
                  <option value="">-- Tanpa Project / Non-Project --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.projectName} ({p.customerName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Catatan / Keterangan</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Upload Bukti Bayar / Struk Baru (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, setEditAttachmentUrl)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {editAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-blue-500/30 rounded-lg">
                    <img src={editAttachmentUrl} alt="Bukti Transaksi" className="w-9 h-9 object-cover rounded" />
                    <span className="text-xs text-blue-400 font-medium">Bukti terlampir</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditTxModalOpen(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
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

      {/* Category Add/Edit Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Tags className="w-5 h-5 text-amber-400" />
                {editingCatId ? 'Edit Kategori Transaksi' : 'Tambah Kategori Transaksi Baru'}
              </h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => {
              handleCategorySubmit(e);
              setIsCategoryModalOpen(false);
            }} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Kategori *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Penjualan Kain Sisa, Sewa Mesin, Listrik Workshop"
                  value={catFormName}
                  onChange={(e) => setCatFormName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Tipe Transaksi *</label>
                <select
                  value={catFormType}
                  onChange={(e) => setCatFormType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                >
                  <option value="EXPENSE">Pengeluaran (Expense)</option>
                  <option value="INCOME">Pemasukan (Income)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Keterangan / Deskripsi (Opsional)</label>
                <textarea
                  rows={2}
                  placeholder="Penjelasan penggunaan kategori ini..."
                  value={catFormDesc}
                  onChange={(e) => setCatFormDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cash Flow Print Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-4xl shadow-2xl p-8 space-y-6 printable-area">
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={companyProfile?.logoUrl || "/savz-logo.jpg"}
                  alt={companyProfile?.companyName || "savz.ofc"}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-300 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">{companyProfile?.companyName || "savz.ofc"}</h1>
                  <p className="text-xs text-amber-600 font-bold">{companyProfile?.tagline || "Your Solution For Every Custom Need"}</p>
                  <p className="text-[11px] text-slate-500">{companyProfile?.workshopAddress}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded border border-slate-300">
                  LAPORAN ARUS KAS
                </span>
                <p className="text-[10px] text-slate-500 mt-1">Dicetak: {new Date().toLocaleDateString('id-ID')}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                <h2 className="text-base font-black text-slate-900 uppercase">LAPORAN ARUS KAS (CASH FLOW STATEMENT)</h2>
                <p className="text-xs text-slate-600">
                  Periode: {
                    periodType === 'today' ? 'Hari Ini' :
                    periodType === 'this_month' ? 'Bulan Ini' :
                    periodType === 'last_month' ? 'Bulan Lalu' :
                    periodType === 'this_year' ? 'Tahun Ini' :
                    periodType === 'custom' ? `Kustom (${startDate} s.d ${endDate})` : 'Semua Periode'
                  }
                </p>
              </div>

              <table className="w-full text-xs text-left border border-slate-200">
                <thead className="bg-slate-100 font-bold border-b border-slate-200 text-slate-800">
                  <tr>
                    <th className="p-2 border-r border-slate-200 w-8 text-center">No</th>
                    <th className="p-2 border-r border-slate-200 w-24">Tanggal</th>
                    <th className="p-2 border-r border-slate-200 w-36">Kategori</th>
                    <th className="p-2 border-r border-slate-200">Catatan / Keterangan</th>
                    <th className="p-2 border-r border-slate-200 w-28">Rekening</th>
                    <th className="p-2 text-right w-32">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {financeTransactions.filter(t => isDateInPeriod(t.date)).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-500 italic">
                        Tidak ada transaksi pada periode terpilih.
                      </td>
                    </tr>
                  ) : (
                    financeTransactions.filter(t => isDateInPeriod(t.date)).map((t, idx) => {
                      const isIncome = isIncomeTx(t);
                      return (
                        <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-2 border-r border-slate-100 text-center font-mono text-[11px] text-slate-500">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-100 font-mono text-[11px] text-slate-700 whitespace-nowrap">{t.date}</td>
                          <td className="p-2 border-r border-slate-100 font-bold text-slate-900">{t.category}</td>
                          <td className="p-2 border-r border-slate-100 text-slate-800 leading-snug">
                            {t.projectName ? <span className="font-bold text-slate-950 mr-1">[{t.projectName}]</span> : null}
                            <span>{t.notes || '-'}</span>
                          </td>
                          <td className="p-2 border-r border-slate-100 text-slate-700 whitespace-nowrap">{t.account}</td>
                          <td className={`p-2 text-right font-mono font-bold whitespace-nowrap ${isIncome ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isIncome ? '+' : '-'}{formatIDR(t.amount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Official Signatures */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 text-center text-xs text-slate-800 my-4">
              <div>
                <p className="font-semibold text-slate-600">Dibuat Oleh,</p>
                <div className="h-12 flex items-center justify-center my-1">
                  <span className="text-slate-400 italic text-[11px]">Tim Keuangan</span>
                </div>
                <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                  ( Finance Admin )
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-600">Disetujui Oleh,</p>
                {companyProfile?.signatureUrl ? (
                  <img src={companyProfile.signatureUrl} alt="TTD Digital" className="h-12 object-contain mx-auto my-1" />
                ) : (
                  <div className="h-12"></div>
                )}
                <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                  ( {companyProfile?.signatureName || 'Fakhri Sabilla Arby'} )
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {companyProfile?.signatureTitle || 'Owner savz.ofc'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 no-print">
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-bold text-xs"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadCashFlowPDF(filteredTransactions, bankAccounts, getPeriodLabel(), transactionCategories);
                  setIsPrintModalOpen(false);
                }}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-950" />
                <span>Cetak / Download PDF Resmi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEBT MODAL */}
      <DebtModal
        isOpen={isDebtModalOpen}
        onClose={() => setIsDebtModalOpen(false)}
        onSubmit={handleCreateDebtSubmit}
        debtTitle={debtTitle} setDebtTitle={setDebtTitle}
        debtType={debtType} setDebtType={setDebtType}
        debtCounterparty={debtCounterparty} setDebtCounterparty={setDebtCounterparty}
        debtAmount={debtAmount} setDebtAmount={setDebtAmount}
        debtDepositAccount={debtDepositAccount} setDebtDepositAccount={setDebtDepositAccount}
        debtRecordInjection={debtRecordInjection} setDebtRecordInjection={setDebtRecordInjection}
        debtNotes={debtNotes} setDebtNotes={setDebtNotes}
        bankAccounts={bankAccounts}
      />

      {/* DEBT PAY MODAL */}
      <DebtPayModal
        isOpen={isDebtPayModalOpen}
        onClose={() => setIsDebtPayModalOpen(false)}
        onSubmit={handleDebtPaySubmit}
        debtItem={selectedDebtForPay}
        payAmount={payDebtAmount} setPayAmount={setPayDebtAmount}
        payAccount={payDebtAccount} setPayAccount={setPayDebtAccount}
        payDate={payDebtDate} setPayDate={setPayDebtDate}
        payNotes={payDebtNotes} setPayNotes={setPayDebtNotes}
        bankAccounts={bankAccounts}
        formatIDR={formatIDR}
      />

      {/* ASSET MODAL */}
      <AssetModal
        isOpen={isAssetModalOpen}
        onClose={() => setIsAssetModalOpen(false)}
        onSubmit={handleCreateAssetSubmit}
        assetName={assetName} setAssetName={setAssetName}
        assetCategory={assetCategory} setAssetCategory={setAssetCategory}
        assetPurchaseDate={assetPurchaseDate} setAssetPurchaseDate={setAssetPurchaseDate}
        assetPurchasePrice={assetPurchasePrice} setAssetPurchasePrice={setAssetPurchasePrice}
        assetUsefulLife={assetUsefulLife} setAssetUsefulLife={setAssetUsefulLife}
        assetStatus={assetStatus} setAssetStatus={setAssetStatus}
        assetFundingAccount={assetFundingAccount} setAssetFundingAccount={setAssetFundingAccount}
        assetRecordExpense={assetRecordExpense} setAssetRecordExpense={setAssetRecordExpense}
        assetNotes={assetNotes} setAssetNotes={setAssetNotes}
        bankAccounts={bankAccounts}
      />

    </div>
  );
};
