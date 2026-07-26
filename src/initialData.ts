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
  BankAccount
} from './types';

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
