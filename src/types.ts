export interface CompanyProfile {
  companyName: string;
  tagline: string;
  workshopAddress: string;
  phone: string;
  email: string;
  websiteLinktree?: string;
  logoUrl: string;
  signatureUrl?: string;
  signatureName?: string;
  signatureTitle?: string;
  bankDetails?: string;
  pdfFooterText?: string;
  quotationTerms?: string; // Syarat & Ketentuan Berlaku di PDF Penawaran / Quotation
  invoiceTerms?: string;   // Catatan & Ketentuan Pembayaran di Invoice
  spkTerms?: string;       // Catatan Kerja & Standar QC di SPK
}

export interface ChatMessage {
  id: string;
  channelId: string; // e.g. 'general', 'produksi', 'keuangan', 'vendor-mitra', 'customer-session_xxx', or 'proj-xxx'
  projectId?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole | 'Customer' | 'System' | 'Admin';
  senderAvatar?: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'IMAGE' | 'FILE';
  replyToId?: string;
  replyToText?: string;
  replyToSender?: string;
  timestamp: string; // ISO string
}

export interface CustomerChatSession {
  id: string; // channelId e.g. 'customer-session_1722500000_abc'
  customerName: string;
  customerPhone?: string;
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
  lastMessageText?: string;
  closedBy?: string;
  closedAt?: string;
}

export type OrderStatus = 
  | 'Quotation' 
  | 'Deal' 
  | 'Invoice DP' 
  | 'In Production' 
  | 'QC' 
  | 'Invoice Pelunasan' 
  | 'Delivered' 
  | 'Closed' 
  | 'Cancelled';

export type UserRole = 
  | 'Owner' 
  | 'Admin'
  | 'Finance' 
  | 'Vendor' 
  | 'Karyawan Jahit' 
  | 'Karyawan Sablon' 
  | 'Karyawan Bordir';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  vendorId?: string; // Links to Vendor ID if role is Vendor
  phone?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface DesignAttachment {
  id: string;
  type: 'PNG_FINAL' | 'LOGO_SATUAN' | 'SPEC_FILE';
  fileName: string;
  fileUrl: string; // Base64 image preview or Drive URL
  driveFileId?: string;
  driveViewLink?: string;
  uploadedAt: string;
}

export interface QuotationItem {
  id: string;
  productName: string;
  material: string;
  color?: string;
  furing?: boolean; // Ada Furing (YES / NO)
  sizes: { [sizeName: string]: number };
  qty: number;
  sablonType: string;
  embroideryType: string;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface ProgressLog {
  id: string;
  timestamp: string; // ISO string e.g. 2026-07-31T16:01:00Z
  title: string;     // e.g. "Terkirim", "Sedang Diantar", "Telah Tiba", "Proses Sablon"
  status?: string;    // e.g. "DELIVERED", "IN_PRODUCTION", "ON_THE_WAY"
  locationOrDept?: string; // e.g. "Workshop Bandung - Dept Potong" or "J&T Express"
  message: string;   // Description e.g. "Pesanan lolos QC & diserahkan ke kurir"
  createdBy?: string;
  courierName?: string;
  trackingNo?: string;
  photoUrls?: string[]; // QC / Production Proof Images
  qcApproved?: boolean;
}

export interface Project {
  id: string;
  projectName: string; // Primary Identity! e.g. "PT Astra - Wearpack Mekanik"
  quotationNo: string; // QUO/2026/07/001
  salesOrderNo?: string; // SO/2026/07/001
  projectNo?: string; // PRJ/2026/07/001
  date: string;
  customerId: string;
  customerName: string;
  companyName: string;
  customerPhone: string;
  customerEmail?: string;
  address: string;
  npwp?: string;
  reference: string; // Shopee, WhatsApp, Tokopedia, etc.
  salesRep: string;
  status: OrderStatus;
  items: QuotationItem[];
  attachments: DesignAttachment[];
  
  // Progress Timeline History (Cek Resi / J&T Style)
  progressLogs?: ProgressLog[];
  trackingNo?: string;
  courierName?: string;
  
  // Pricing & Finance Summary
  totalSellingPrice: number;
  paidDP: number;
  paidFinal: number;
  dpInvoiceNo?: string;
  dpInvoiceDate?: string;
  finalInvoiceNo?: string;
  finalInvoiceDate?: string;
  
  // Vendor Assignments
  vendorJahitId?: string;
  vendorBordirId?: string;
  
  // Production & Audit Closing
  deadline: string;
  kanbanStageId: string;
  stageDeadlines?: { [stageId: string]: string };
  closingChecklist?: {
    checkedBOM?: boolean;
    checkedMaterial?: boolean;
    checkedVendors?: boolean;
    checkedExpenses?: boolean;
  };
  closingDetails?: {
    closedAt: string;
    closedBy: string;
    checkedBOM: boolean;
    checkedMaterial: boolean;
    checkedVendors: boolean;
    checkedExpenses: boolean;
    totalMaterialUsedCost: number;
    totalRealizedHPP: number;
    finalNetProfit: number;
    notes?: string;
  };
  
  createdAt: string;
  updatedAt: string;
}

export interface SPKItem {
  productName: string;
  qty: number;
  material: string;
  color?: string;
  furing?: boolean;
  sizes: { [sizeName: string]: number };
  sablonType: string;
  embroideryType: string;
  ratePerPcs?: number;
  totalBudget?: number;
  notes?: string;
}

export interface SPK {
  id: string;
  spkNo: string; // SPK/2026/07/001
  projectId: string;
  projectName: string;
  vendorId: string;
  vendorName: string;
  vendorType: 'Jahit' | 'Bordir' | 'Sablon' | 'Lainnya';
  deadline: string;
  notes: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  
  // Vendor Budgeting & Rates
  ratePerPcs?: number; // e.g. Rp 30.000/pcs for Jahit, Rp 6.000/pcs for Bordir
  totalBudget?: number; // Total upah/budget SPK (ratePerPcs * totalQty)
  paidAmount?: number;  // Amount paid by konveksi to vendor
  paymentStatus?: 'Belum Dibayar' | 'DP / Sebagian' | 'Lunas';

  items: SPKItem[];
  attachments: DesignAttachment[];
  pdfDataUri?: string; // Auto-generated Base64 PDF saved in database
  pdfUrl?: string;     // Direct shareable link to PDF SPK
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  phone: string;
  email?: string;
  address: string;
  npwp?: string;
  reference: string;
  notes?: string;
  createdAt: string;
}

export interface Vendor {
  id: string;
  name: string;
  type: 'Jahit' | 'Bordir' | 'Sablon' | 'Lainnya';
  phone: string;
  address: string;
  notes: string;
  autoNotificationEnabled?: boolean; // Toggle ON/OFF for WA Auto Reminders & Schedule
}

export interface ProductMaster {
  id: string;
  name: string;
  category: string;
  defaultMaterial: string;
  availableSizes: string[];
  basePriceEstimate: number;
}

export interface BOMItem {
  id: string;
  projectId: string;
  projectName: string;
  materialName: string;
  category: 'Kain' | 'Benang' | 'Polybag' | 'Label' | 'Hangtag' | 'Packaging' | 'Aksesoris' | 'Lainnya';
  qty: number;
  unit: string; // Meter, Roll, Pcs, Pack
  estimatedUnitPrice: number;
  actualUnitPrice: number;
  actualTotalCost: number;
  supplier?: string;
  source?: 'STOK_GUDANG' | 'PEMBELIAN_SUPPLIER';
  purchased: boolean;
  purchaseDate?: string;
}

export interface InventoryMovement {
  id: string;
  date: string;
  type: 'IN' | 'OUT';
  qty: number;
  unitPrice: number;
  projectId?: string;
  projectName?: string;
  notes: string;
  sourceType?: 'PEMBELIAN_KAS' | 'STOK_OPNAME' | 'SISA_PRODUKSI' | 'STOK_AWAL' | 'PENGGUNAAN_PROJECT' | 'PENYESUAIAN';
  isPurchase?: boolean;
  paymentAccount?: string;
  supplier?: string;
  totalCost?: number;
}

export interface InventoryItem {
  id: string;
  materialName: string;
  category: string;
  unit: string;
  currentStock: number;
  avgUnitPrice: number;
  totalStockValue: number;
  history: InventoryMovement[];
}

export type FinanceTransactionType = 
  | 'INCOME_DP' 
  | 'INCOME_PELUNASAN' 
  | 'EXPENSE_MATERIAL' 
  | 'EXPENSE_VENDOR_JAHIT' 
  | 'EXPENSE_VENDOR_BORDIR' 
  | 'EXPENSE_SABLON' 
  | 'EXPENSE_PACKAGING' 
  | 'EXPENSE_ONGKIR' 
  | 'EXPENSE_OPERATIONAL'
  | 'TRANSFER';

export interface BankAccount {
  id: string;
  name: string;             // Display name e.g. "Bank BCA Utama", "Kas Tunai Workshop"
  bankName: string;         // e.g. "BCA", "BRI", "SMBC", "SeaBank", "DANA", "Kas Tunai"
  accountNumber?: string;   // e.g. "8221029381"
  holderName?: string;      // e.g. "SAVZ CLOTHING / FAKHRI SABILLA ARBY"
  type: 'Bank' | 'Kas' | 'E-Wallet';
  initialBalance: number;
  notes?: string;
  createdAt?: string;
}

export interface FixedAsset {
  id: string;
  name: string;             // e.g. "Mesin Bordir Computer 12 Head", "Mesin Jahit High Speed Juki", "Mesin Obras 4 Benang"
  category: 'Mesin Production' | 'Peralatan Workshop' | 'Kendaraan Operasional' | 'Gedung & Bangunan' | 'Elektronik & Kantor';
  purchaseDate: string;     // YYYY-MM-DD
  purchasePrice: number;    // Nilai Perolehan (e.g. Rp 15.000.000)
  usefulLifeYears: number;  // Masa Manfaat (e.g. 5 tahun)
  salvageValue?: number;    // Nilai Residu
  fundingAccount?: string;  // Sumber dana (e.g. Bank BCA Utama, Pinjaman Pemilik)
  notes?: string;
  status: 'Aktif' | 'Rusak / Perbaikan' | 'Dijual / Afkir';
  createdAt?: string;
}

export interface DebtItem {
  id: string;
  title: string;            // e.g. "Pinjaman Pemilik - Angkut & Beli Mesin Bordir", "Hutang Toko Bahan Textile"
  type: 'HUTANG_PEMILIK' | 'HUTANG_SUPPLIER' | 'HUTANG_BANK' | 'PIUTANG_CUSTOMER' | 'PIUTANG_LAINNYA';
  counterparty: string;     // e.g. "Pemilik (Fakhri)", "Toko Bahan Central", "PT Astra"
  initialAmount: number;    // Nominal awal
  paidAmount: number;       // Nominal yang sudah dibayar
  remainingAmount: number;  // Sisa hutang/piutang
  accountName?: string;     // Rekening terkait saat pencairan / pembayaran
  dueDate?: string;
  status: 'Belum Lunas' | 'Lunas';
  notes?: string;
  createdAt: string;
}

export interface TransactionCategory {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  description?: string;
  isSystem?: boolean;
}

export interface FinanceTransaction {
  id: string;
  date: string;
  projectId?: string;
  projectName?: string;
  type: FinanceTransactionType;
  category: string; // Flexible string to support custom categories from TransactionCategory master
  amount: number;
  account: string;           // Sumber Rekening / Rekening Terkait
  toAccount?: string;         // Rekening Tujuan (Khusus Tipe TRANSFER)
  notes: string;
  paymentStatus: 'Lunas' | 'Hutang' | 'Piutang';
  attachmentUrl?: string; // Base64 image or proof of payment receipt URL (max 1MB)
}

export interface KanbanStage {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface ProjectFinancialSummary {
  projectId: string;
  projectName: string;
  customerName: string;
  totalSellingPrice: number;
  totalDPPaid: number;
  totalFinalPaid: number;
  totalPaid: number;
  remainingBalance: number;
  isLunas: boolean;
  statusText: 'Belum Bayar' | 'DP Sebagian' | 'Lunas' | 'Lebih Bayar';
  dpTransactions: FinanceTransaction[];
  finalTransactions: FinanceTransaction[];
  allTransactions: FinanceTransaction[];
  hasAnomalies: boolean;
  anomalyReason?: string;
}

export interface DatabaseAuditResult {
  fixedProjectsCount: number;
  fixedTransactionsCount: number;
  details: string[];
  timestamp: string;
}

export interface ProjectProfitReport {
  projectId: string;
  projectName: string;
  customerName: string;
  date?: string;
  notes?: string;
  sellingPrice: number;
  costMaterial: number; // BBB
  costLabor: number;    // BTKL (Jahit, Bordir, Sablon)
  costOverhead: number; // BOP (Packaging, Ongkir, Operational)
  totalActualHPP: number;
  actualProfit: number;
  marginPercent: number;
  status: 'Untung' | 'Break Even' | 'Boncos';
  paidIncome: number;
  outstandingIncome: number;
}

export const isIncomeTransaction = (tx: FinanceTransaction, categories: TransactionCategory[] = []): boolean => {
  if (!tx) return false;
  // 1. Explicit expense types are NEVER income
  if (tx.type && tx.type.startsWith('EXPENSE')) return false;
  
  // 2. Transfers are NEVER income (internal movements)
  if (tx.type === 'TRANSFER' || tx.category?.toLowerCase().includes('transfer') || tx.category?.toLowerCase().includes('pindah dompet')) return false;

  // 3. Explicit income types
  if (tx.type === 'INCOME_DP' || tx.type === 'INCOME_PELUNASAN' || (tx.type && tx.type.startsWith('INCOME'))) return true;

  // 4. Known income categories
  const incomeCategoryNames = [
    'DP Customer', 
    'Pelunasan Customer', 
    'Penjualan Sisa Kain / Perca', 
    'Suntikan Modal / Investasi Owner', 
    'Pemasukan Lain-lain',
    'Penyesuaian Saldo Kas / Bank',
    'Penerimaan Piutang',
    'Pencairan Pinjaman / Utang Usaha'
  ];
  if (tx.category && incomeCategoryNames.includes(tx.category)) return true;

  // 5. Check against master categories
  if (tx.category && categories && categories.length > 0) {
    const matched = categories.find(c => c.name === tx.category);
    if (matched) return matched.type === 'INCOME';
  }

  return false;
};
