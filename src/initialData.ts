import { 
  Project, 
  Customer, 
  Vendor, 
  ProductMaster, 
  KanbanStage, 
  FinanceTransaction, 
  InventoryItem, 
  SPK, 
  BOMItem,
  UserAccount,
  BankAccount,
  TransactionCategory,
  FixedAsset,
  DebtItem,
  ChatMessage
} from './types';

export const initialTransactionCategories: TransactionCategory[] = [
  // Income Categories
  { id: 'cat-inc-1', name: 'DP Customer', type: 'INCOME', description: 'Penerimaan Uang Muka Pesanan Project', isSystem: true },
  { id: 'cat-inc-2', name: 'Pelunasan Customer', type: 'INCOME', description: 'Pelunasan Final Pesanan Project', isSystem: true },
  { id: 'cat-inc-3', name: 'Penjualan Sisa Kain / Perca', type: 'INCOME', description: 'Hasil Penjualan Sisa Bahan/Limbah Kain' },
  { id: 'cat-inc-4', name: 'Suntikan Modal / Investasi Owner', type: 'INCOME', description: 'Tambahan Kas Modal Usaha dari Owner' },
  { id: 'cat-inc-5', name: 'Penyesuaian Saldo Kas / Bank', type: 'INCOME', description: 'Koreksi penyesuaian saldo kas atau rekening bank', isSystem: true },
  { id: 'cat-inc-6', name: 'Pemasukan Lain-lain', type: 'INCOME', description: 'Pendapatan Diluar Operasional Utama' },

  // Expense Categories
  { id: 'cat-exp-1', name: 'Pembelian Material & Kain', type: 'EXPENSE', description: 'Pembelian Kain, Aksesoris & Bahan Baku', isSystem: true },
  { id: 'cat-exp-2', name: 'Upah Vendor Jahit', type: 'EXPENSE', description: 'Pembayaran Maklon / SPK Jahit', isSystem: true },
  { id: 'cat-exp-3', name: 'Upah Vendor Bordir', type: 'EXPENSE', description: 'Pembayaran Maklon / SPK Bordir', isSystem: true },
  { id: 'cat-exp-4', name: 'Upah Sablon', type: 'EXPENSE', description: 'Pembayaran / Upah Sablon', isSystem: true },
  { id: 'cat-exp-5', name: 'Biaya Operasional & Usaha', type: 'EXPENSE', description: 'Listrik, Internet, Konsumsi, Maintenance', isSystem: true },
  { id: 'cat-exp-6', name: 'Sewa Tempat & Workshop', type: 'EXPENSE', description: 'Sewa Gedung / Ruko / Workshop' },
  { id: 'cat-exp-7', name: 'Gaji Staff & Karyawan', type: 'EXPENSE', description: 'Gaji Tetap Admin, Sales, Staff Operational' },
  { id: 'cat-exp-8', name: 'Ongkir & Pengiriman Cargo', type: 'EXPENSE', description: 'Biaya Expedisi & Delivery Ke Customer', isSystem: true },
  { id: 'cat-exp-9', name: 'Penyesuaian Saldo Kas / Bank', type: 'EXPENSE', description: 'Koreksi penyesuaian saldo kas atau rekening bank', isSystem: true },
  { id: 'cat-exp-10', name: 'Pengeluaran Lain-lain', type: 'EXPENSE', description: 'Biaya Tak Terduga Lainnya' },
];

export const initialBankAccounts: BankAccount[] = [
  {
    id: 'bank-bca-1',
    name: 'Bank BCA Utama',
    bankName: 'BCA',
    accountNumber: '8221029381',
    holderName: 'SAVZ CLOTHING',
    type: 'Bank',
    initialBalance: 0,
    createdAt: new Date().toISOString().split('T')[0],
  },
  {
    id: 'bank-kas-1',
    name: 'Kas Tunai Workshop',
    bankName: 'Kas Tunai',
    accountNumber: 'Tunai',
    holderName: 'Kasir / Admin',
    type: 'Kas',
    initialBalance: 0,
    createdAt: new Date().toISOString().split('T')[0],
  },
  {
    id: 'bank-smbc-1',
    name: 'Bank SMBC',
    bankName: 'SMBC',
    accountNumber: '90130469806',
    holderName: 'FAKHRI SABILLA ARBY',
    type: 'Bank',
    initialBalance: 0,
    createdAt: new Date().toISOString().split('T')[0],
  },
  {
    id: 'bank-seabank-1',
    name: 'Bank SeaBank',
    bankName: 'SeaBank',
    accountNumber: '901091765539',
    holderName: 'FAKHRI SABILLA ARBY',
    type: 'Bank',
    initialBalance: 0,
    createdAt: new Date().toISOString().split('T')[0],
  },
  {
    id: 'bank-dana-1',
    name: 'E-Wallet DANA',
    bankName: 'DANA',
    accountNumber: '082111321173',
    holderName: 'FAKHRI SABILLA ARBY',
    type: 'E-Wallet',
    initialBalance: 0,
    createdAt: new Date().toISOString().split('T')[0],
  }
];

export const initialUsers: UserAccount[] = [
  {
    id: 'user-owner-1',
    name: 'Owner SAVZ.OFC',
    email: 'savz.ofc@gmail.com',
    password: 'admin',
    role: 'Owner',
    phone: '08123456789',
    status: 'Active',
    createdAt: new Date().toISOString().split('T')[0],
  }
];

export const initialKanbanStages: KanbanStage[] = [
  { id: 'stage-backlog', name: '1. Backlog / Order', color: 'bg-slate-100 text-slate-800 border-slate-300', order: 1 },
  { id: 'stage-material', name: '2. Material Purchase', color: 'bg-amber-100 text-amber-800 border-amber-300', order: 2 },
  { id: 'stage-potong', name: '3. Potong', color: 'bg-orange-100 text-orange-800 border-orange-300', order: 3 },
  { id: 'stage-bordir', name: '4. Bordir', color: 'bg-indigo-100 text-indigo-800 border-indigo-300', order: 4 },
  { id: 'stage-jahit', name: '5. Jahit', color: 'bg-blue-100 text-blue-800 border-blue-300', order: 5 },
  { id: 'stage-qc', name: '6. Finishing / QC', color: 'bg-teal-100 text-teal-800 border-teal-300', order: 6 },
  { id: 'stage-done', name: '7. Delivery / Kirim', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', order: 7 },
];

export const initialCustomers: Customer[] = [];

export const initialVendors: Vendor[] = [];

export const initialProductsMaster: ProductMaster[] = [];

export const initialProjects: Project[] = [];

export const initialSPKs: SPK[] = [];

export const initialBOMItems: BOMItem[] = [];

export const initialInventory: InventoryItem[] = [];

export const initialFinanceTransactions: FinanceTransaction[] = [];

export const initialFixedAssets: FixedAsset[] = [
  {
    id: 'fa-1',
    name: 'Mesin Jahit High Speed Juki DDL-8700',
    category: 'Mesin Production',
    purchaseDate: '2025-10-12',
    purchasePrice: 4500000,
    usefulLifeYears: 5,
    status: 'Aktif',
    fundingAccount: 'Bank BCA Utama',
    notes: 'Mesin jahit utama konveksi',
    createdAt: new Date().toISOString()
  },
  {
    id: 'fa-2',
    name: 'Mesin Obras 4 Benang Yamato',
    category: 'Mesin Production',
    purchaseDate: '2025-11-20',
    purchasePrice: 5200000,
    usefulLifeYears: 5,
    status: 'Aktif',
    fundingAccount: 'Bank BCA Utama',
    notes: 'Mesin obras pinggir kaos & kemeja',
    createdAt: new Date().toISOString()
  }
];

export const initialDebts: DebtItem[] = [];

export const initialChatMessages: ChatMessage[] = [
  {
    id: 'msg-1',
    channelId: 'general',
    senderId: 'user-owner-1',
    senderName: 'Owner SAVZ.OFC',
    senderRole: 'Owner',
    text: 'Selamat datang di Live Chat Internal SAVZ ERP! Gunakan saluran ini untuk koordinasi tim produksi, finance, dan vendor.',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 'msg-2',
    channelId: 'produksi',
    senderId: 'user-owner-1',
    senderName: 'Owner SAVZ.OFC',
    senderRole: 'Owner',
    text: 'Halo Tim Workshop, mohon cek stok kain American Drill Hitam di gudang sebelum potong pola untuk SPK baru minggu ini.',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'msg-3',
    channelId: 'produksi',
    senderId: 'user-karyawan-1',
    senderName: 'Budi - Potong & Pola',
    senderRole: 'Karyawan Jahit',
    text: 'Siap Pak Owner! Stok kain di rak A2 sudah kita ukur, cukup untuk 120 pcs Kemeja Drill.',
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'msg-4',
    channelId: 'keuangan',
    senderId: 'user-finance-1',
    senderName: 'Siti - Admin Finance',
    senderRole: 'Finance',
    text: 'Konfirmasi: DP 50% untuk pesanan PT Astra (Wearpack Mekanik) sebesar Rp 8.500.000 sudah masuk ke Rekening Bank BCA Utama.',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];
