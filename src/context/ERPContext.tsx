import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  getDoc,
  onSnapshot, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  writeBatch,
  deleteField 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  Project, 
  Customer, 
  Vendor, 
  ProductMaster, 
  BOMItem, 
  InventoryItem, 
  InventoryMovement,
  SPK, 
  BankAccount, 
  FinanceTransaction, 
  KanbanStage, 
  UserRole, 
  UserAccount,
  ProjectProfitReport,
  ProjectFinancialSummary,
  DatabaseAuditResult,
  DesignAttachment,
  TransactionCategory,
  FixedAsset,
  DebtItem,
  CompanyProfile,
  ProgressLog,
  isIncomeTransaction,
  ChatMessage,
  CustomerChatSession
} from '../types';
import { getCompanyProfile, saveCompanyProfile } from '../utils/companyProfile';
import { generateSPKPDFDataUri, getSPKShareableUrl } from '../utils/spkPdf';
import { compressBase64Image } from '../utils/imageCompressor';

import { 
  initialProjects, 
  initialCustomers, 
  initialVendors, 
  initialProductsMaster, 
  initialBOMItems, 
  initialInventory, 
  initialSPKs, 
  initialFinanceTransactions, 
  initialKanbanStages,
  initialUsers,
  initialBankAccounts,
  initialTransactionCategories,
  initialFixedAssets,
  initialDebts,
  initialChatMessages
} from '../initialData';

interface ERPContextType {
  projects: Project[];
  customers: Customer[];
  vendors: Vendor[];
  productsMaster: ProductMaster[];
  bomItems: BOMItem[];
  inventory: InventoryItem[];
  spks: SPK[];
  financeTransactions: FinanceTransaction[];
  bankAccounts: BankAccount[];
  fixedAssets: FixedAsset[];
  debts: DebtItem[];
  kanbanStages: KanbanStage[];
  users: UserAccount[];
  chatMessages: ChatMessage[];
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => Promise<ChatMessage>;
  deleteChatMessage: (id: string) => Promise<void>;
  clearChannelMessages: (channelId: string) => Promise<void>;
  customerSessions: CustomerChatSession[];
  saveCustomerSession: (session: CustomerChatSession) => Promise<void>;
  updateCustomerSessionStatus: (sessionId: string, status: 'OPEN' | 'CLOSED', closedBy?: string) => Promise<void>;
  deleteCustomerSession: (sessionId: string) => Promise<void>;
  currentUser: UserAccount | null;
  setCurrentUser: (user: UserAccount | null) => void;
  logoutUser: () => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  activeVendorId: string;
  setActiveVendorId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isFirebaseOnline: boolean;
  companyProfile: CompanyProfile;
  updateCompanyProfile: (profile: CompanyProfile) => void;

  // Fixed Assets Management (Mesin & Peralatan)
  addFixedAsset: (asset: Omit<FixedAsset, 'id'>, recordTransaction?: boolean, paymentAccount?: string) => Promise<FixedAsset>;
  updateFixedAsset: (id: string, updates: Partial<FixedAsset>) => Promise<void>;
  deleteFixedAsset: (id: string) => Promise<void>;

  // Debt & Loan Management (Hutang, Piutang, Pinjaman Pemilik)
  addDebt: (debt: Omit<DebtItem, 'id' | 'paidAmount' | 'remainingAmount' | 'status'>, recordCashInjection?: boolean, depositAccount?: string) => Promise<DebtItem>;
  recordDebtPayment: (debtId: string, amount: number, accountName: string, date: string, notes?: string) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  
  // Account Management
  addUserAccount: (acc: Omit<UserAccount, 'id' | 'createdAt'>) => Promise<UserAccount>;
  updateUserAccount: (id: string, updates: Partial<UserAccount>) => Promise<void>;
  deleteUserAccount: (id: string) => Promise<void>;
  resetFirebaseData: () => Promise<void>;

  // Bank Accounts Management
  addBankAccount: (acc: Omit<BankAccount, 'id' | 'createdAt'>) => Promise<BankAccount>;
  updateBankAccount: (id: string, updates: Partial<BankAccount>) => Promise<void>;
  deleteBankAccount: (id: string) => Promise<void>;

  // Transaction Categories (Master Kategori)
  transactionCategories: TransactionCategory[];
  addTransactionCategory: (cat: Omit<TransactionCategory, 'id'>) => Promise<TransactionCategory>;
  updateTransactionCategory: (id: string, updates: Partial<TransactionCategory>) => Promise<void>;
  deleteTransactionCategory: (id: string) => Promise<void>;

  // Design Upload Helper
  uploadDriveFile: (fileName: string, base64Data: string, mimeType?: string) => Promise<DesignAttachment>;

  // Project CRUD & Business logic
  addProject: (newProj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  convertQuotationToSO: (projectId: string) => void;
  
  // Payments
  recordDPPayment: (projectId: string, amount: number, account: string, date: string, notes?: string, attachmentUrl?: string) => void;
  recordFinalPayment: (projectId: string, amount: number, account: string, date: string, notes?: string, attachmentUrl?: string) => void;

  // SPK
  createSPK: (spkData: Omit<SPK, 'id' | 'spkNo' | 'createdAt'>) => SPK;
  updateSPK: (spkId: string, updates: Partial<SPK>) => Promise<void>;
  deleteSPK: (spkId: string) => Promise<void>;
  updateSPKStatus: (spkId: string, status: 'Pending' | 'In Progress' | 'Completed') => void;
  recordSPKPayment: (spkId: string, amount: number, account: string, date: string, notes?: string, attachmentUrl?: string) => void;

  // CRM & Vendor
  addCustomer: (cust: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  addVendor: (vendor: Omit<Vendor, 'id'>) => Vendor;
  updateVendor: (id: string, updates: Partial<Vendor>) => Promise<void>;
  deleteVendor: (id: string) => Promise<void>;

  // BOM & Purchasing
  addBOMItem: (item: Omit<BOMItem, 'id'>) => void;
  updateBOMItem: (id: string, updates: Partial<BOMItem>) => void;
  deleteBOMItem: (id: string) => void;
  markBOMPurchased: (id: string, actualPricePerUnit: number, supplier: string, attachmentUrl?: string, account?: string) => void;
  fulfillBOMFromStock: (id: string, customSupplier?: string) => void;

  // Inventory
  addInventoryMovement: (
    materialName: string,
    category: string,
    unit: string,
    type: 'IN' | 'OUT',
    qty: number,
    unitPrice: number,
    projectId?: string,
    projectName?: string,
    notes?: string,
    options?: {
      isPurchase?: boolean;
      paymentAccount?: string;
      supplier?: string;
      sourceType?: 'PEMBELIAN_KAS' | 'STOK_OPNAME' | 'SISA_PRODUKSI' | 'STOK_AWAL' | 'PENGGUNAAN_PROJECT' | 'PENYESUAIAN';
    }
  ) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;

  // Finance
  addFinanceTransaction: (tx: Omit<FinanceTransaction, 'id'>) => void;
  updateFinanceTransaction: (id: string, updates: Partial<FinanceTransaction>) => Promise<void>;
  deleteFinanceTransaction: (id: string) => Promise<void>;
  recordTransfer: (fromAccount: string, toAccount: string, amount: number, date: string, notes?: string, attachmentUrl?: string) => void;
  getAccountBalance: (accountName: string) => number;

  // Kanban Workflow
  updateProjectKanbanStage: (projectId: string, stageId: string) => void;
  addKanbanStage: (name: string, color: string) => void;
  updateKanbanStage: (stageId: string, updates: Partial<KanbanStage>) => void;
  deleteKanbanStage: (stageId: string) => void;
  reorderKanbanStages: (newStagesOrder: KanbanStage[]) => Promise<void>;

  // Profit Analysis Calculator
  getProjectProfitReport: (projectId: string) => ProjectProfitReport;
  getAllProjectsProfitReports: () => ProjectProfitReport[];

  // Project Financial Summary & Database Audit
  getProjectFinancialSummary: (projectId: string) => ProjectFinancialSummary;
  getAllProjectsFinancialSummaries: () => ProjectFinancialSummary[];
  auditAndRepairFinancialData: () => Promise<DatabaseAuditResult>;
  syncProjectPayments: (projectId: string) => Promise<void>;
}

function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) return data as unknown as T;
  if (typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  const cleanObj: any = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      cleanObj[key] = sanitizeForFirestore(value);
    }
  }
  return cleanObj;
}

const ERPContext = createContext<ERPContextType | undefined>(undefined);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clean old local storage cache as requested by user
  useEffect(() => {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(k => {
        if (k.startsWith('SAVZ_ERP_DATA_V1_')) {
          localStorage.removeItem(k);
        }
      });
    } catch (e) {
      console.error('Error clearing local storage cache', e);
    }
  }, []);

  const [projects, setProjects] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [productsMaster, setProductsMaster] = useState<ProductMaster[]>([]);
  const [bomItems, setBomItems] = useState<BOMItem[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [spks, setSpks] = useState<SPK[]>([]);
  const [financeTransactions, setFinanceTransactions] = useState<FinanceTransaction[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [fixedAssets, setFixedAssets] = useState<FixedAsset[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [transactionCategories, setTransactionCategories] = useState<TransactionCategory[]>([]);
  const [kanbanStages, setKanbanStages] = useState<KanbanStage[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [customerSessions, setCustomerSessions] = useState<CustomerChatSession[]>([]);

  const [currentUser, setCurrentState] = useState<UserAccount | null>(() => {
    try {
      const saved = sessionStorage.getItem('SAVZ_ERP_CURRENT_USER');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error parsing session user', e);
    }
    return null; // Always require login when opening a new tab/shared link
  });

  const setCurrentUser = (user: UserAccount | null) => {
    setCurrentState(user);
    try {
      if (user) {
        sessionStorage.setItem('SAVZ_ERP_CURRENT_USER', JSON.stringify(user));
      } else {
        sessionStorage.removeItem('SAVZ_ERP_CURRENT_USER');
      }
    } catch (e) {
      console.error('Error saving session user', e);
    }
  };

  const [userRole, setUserRole] = useState<UserRole>('Owner');
  const [activeVendorId, setActiveVendorId] = useState<string>('vendor-jahit-a');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFirebaseOnline, setIsFirebaseOnline] = useState<boolean>(true);

  const [companyProfile, setCompanyProfileState] = useState<CompanyProfile>(() => getCompanyProfile());

  useEffect(() => {
    const handleProfileUpdate = (e: any) => {
      if (e.detail) {
        setCompanyProfileState(e.detail);
      } else {
        setCompanyProfileState(getCompanyProfile());
      }
    };
    window.addEventListener('savz_company_profile_updated', handleProfileUpdate);
    return () => {
      window.removeEventListener('savz_company_profile_updated', handleProfileUpdate);
    };
  }, []);

  const updateCompanyProfile = (newProfile: CompanyProfile) => {
    saveCompanyProfile(newProfile);
    setCompanyProfileState(newProfile);
  };

  const logoutUser = () => {
    setCurrentUser(null);
  };

  // Keep userRole and activeVendorId in sync with currentUser
  useEffect(() => {
    if (currentUser) {
      setUserRole(currentUser.role);
      if (currentUser.vendorId) {
        setActiveVendorId(currentUser.vendorId);
      }
    }
  }, [currentUser]);

  // Firebase Realtime Sync Effect
  useEffect(() => {
    let unsubscribes: (() => void)[] = [];

    const setupCollectionSync = <T extends { id: string }>(
      collName: string,
      initialDataArray: T[],
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const collRef = collection(db, collName);
      const metaRef = doc(db, '_metadata', collName);

      const unsub = onSnapshot(collRef, async (snapshot) => {
        setIsFirebaseOnline(true);
        if (snapshot.empty) {
          try {
            const metaSnap = await getDoc(metaRef);
            if (!metaSnap.exists() && initialDataArray.length > 0) {
              // First time seeding this collection in Firestore
              const batch = writeBatch(db);
              initialDataArray.forEach((item) => {
                const docRef = doc(db, collName, item.id);
                batch.set(docRef, item);
              });
              batch.set(metaRef, { seededAt: new Date().toISOString() });
              await batch.commit();
            } else {
              // Already seeded previously, user deliberately deleted all items!
              setter([]);
            }
          } catch (e) {
            console.warn(`Error checking metadata for ${collName}:`, e);
            setter(prev => prev.length === 0 ? initialDataArray : prev);
          }
        } else {
          const items: T[] = snapshot.docs.map(d => d.data() as T);
          setter(items);
          try {
            const metaSnap = await getDoc(metaRef);
            if (!metaSnap.exists()) {
              await setDoc(metaRef, { seededAt: new Date().toISOString() });
            }
          } catch (e) {
            // Ignore metadata write error
          }
        }
      }, (err) => {
        console.warn(`Firestore snapshot offline/unavailable for ${collName}:`, err?.message || err);
        setIsFirebaseOnline(false);
        setter(prev => prev.length === 0 ? initialDataArray : prev);
      });
      unsubscribes.push(unsub);
    };

    setupCollectionSync('projects', initialProjects, setProjects);
    setupCollectionSync('customers', initialCustomers, setCustomers);
    setupCollectionSync('vendors', initialVendors, setVendors);
    setupCollectionSync('productsMaster', initialProductsMaster, setProductsMaster);
    setupCollectionSync('bomItems', initialBOMItems, setBomItems);
    setupCollectionSync('inventory', initialInventory, setInventory);
    setupCollectionSync('spks', initialSPKs, setSpks);
    setupCollectionSync('financeTransactions', initialFinanceTransactions, setFinanceTransactions);
    setupCollectionSync('bankAccounts', initialBankAccounts, setBankAccounts);
    setupCollectionSync('fixedAssets', initialFixedAssets, setFixedAssets);
    setupCollectionSync('debts', initialDebts, setDebts);
    setupCollectionSync('transactionCategories', initialTransactionCategories, setTransactionCategories);
    setupCollectionSync('kanbanStages', initialKanbanStages, setKanbanStages);
    setupCollectionSync('users', initialUsers, setUsers);
    setupCollectionSync('chatMessages', initialChatMessages, setChatMessages);
    setupCollectionSync('customerSessions', [], setCustomerSessions);

    // Sync appSettings/fonnte across all connected devices in real time
    const unsubFonnte = onSnapshot(doc(db, 'appSettings', 'fonnte'), (docSnap) => {
      if (docSnap.exists()) {
        const fonnteData = docSnap.data();
        try {
          localStorage.setItem('savz_fonnte_settings', JSON.stringify(fonnteData));
        } catch (e) {
          console.error('Error caching Fonnte settings from Firestore:', e);
        }
      }
    }, (err) => console.warn('Firestore fonnte settings listener offline:', err));
    unsubscribes.push(unsubFonnte);

    // Sync appSettings/companyProfile across all connected devices in real time
    const unsubProfile = onSnapshot(doc(db, 'appSettings', 'companyProfile'), (docSnap) => {
      if (docSnap.exists()) {
        const profData = docSnap.data() as CompanyProfile;
        try {
          localStorage.setItem('savz_company_profile_config', JSON.stringify(profData));
          setCompanyProfileState(profData);
        } catch (e) {
          console.error('Error caching company profile from Firestore:', e);
        }
      }
    }, (err) => console.warn('Firestore company profile listener offline:', err));
    unsubscribes.push(unsubProfile);

    return () => {
      unsubscribes.forEach(u => u());
    };
  }, []);

  // One-time auto-correction for Bank SMBC balance if initialBalance caused doubling to 240,000
  useEffect(() => {
    if (bankAccounts.length === 0) return;

    const smbcBank = bankAccounts.find(b => b.name.toLowerCase().includes('smbc') || b.id === 'bank-smbc-1');
    if (!smbcBank) return;

    const currentSmbcBalance = getAccountBalance(smbcBank.name);

    if (smbcBank.initialBalance === 70000 && currentSmbcBalance === 240000) {
      // 1. Reset initialBalance to 0
      updateBankAccount(smbcBank.id, { initialBalance: 0 });
      // 2. Add correction transaction of 100,000 so total live balance becomes 70,000
      addFinanceTransaction({
        date: new Date().toISOString().split('T')[0],
        type: 'EXPENSE_OPERATIONAL',
        category: 'Penyesuaian Saldo Kas / Bank',
        amount: 100000,
        account: smbcBank.name,
        notes: 'Koreksi penyesuaian saldo Bank SMBC dari Rp 240.000 menjadi Rp 70.000',
        paymentStatus: 'Lunas',
      });
    } else if (smbcBank.initialBalance === 70000 && currentSmbcBalance > 70000) {
      const excess = currentSmbcBalance - 70000;
      updateBankAccount(smbcBank.id, { initialBalance: 0 });
      if (excess > 0) {
        addFinanceTransaction({
          date: new Date().toISOString().split('T')[0],
          type: 'EXPENSE_OPERATIONAL',
          category: 'Penyesuaian Saldo Kas / Bank',
          amount: excess,
          account: smbcBank.name,
          notes: 'Koreksi penyesuaian saldo Bank SMBC menjadi Rp 70.000',
          paymentStatus: 'Lunas',
        });
      }
    }
  }, [bankAccounts, financeTransactions]);

  // Auto-heal project financial integrity on load/sync
  useEffect(() => {
    if (projects.length === 0 || financeTransactions.length === 0) return;

    projects.forEach(proj => {
      const projNormName = proj.projectName?.trim().toLowerCase() || '';
      const projTxs = financeTransactions.filter(t => 
        t.projectId === proj.id || 
        (t.projectName && t.projectName.trim().toLowerCase() === projNormName && projNormName !== '')
      );

      const dpTxs = projTxs.filter(t => 
        t.type === 'INCOME_DP' || 
        (t.category && (t.category.toLowerCase().includes('dp customer') || t.category.toLowerCase().includes('pemasukan dp') || t.category.toLowerCase() === 'dp'))
      );

      const finalTxs = projTxs.filter(t => 
        t.type === 'INCOME_PELUNASAN' || 
        (t.category && (t.category.toLowerCase().includes('pelunasan customer') || t.category.toLowerCase().includes('pemasukan pelunasan') || t.category.toLowerCase() === 'pelunasan'))
      );

      if (dpTxs.length > 0 || finalTxs.length > 0) {
        const sumDP = dpTxs.reduce((s, t) => s + (t.amount || 0), 0);
        const sumFinal = finalTxs.reduce((s, t) => s + (t.amount || 0), 0);

        if ((proj.paidDP || 0) !== sumDP || (proj.paidFinal || 0) !== sumFinal) {
          console.log(`Auto-healing project ${proj.projectName}: DP ${(proj.paidDP || 0)} -> ${sumDP}, Final ${(proj.paidFinal || 0)} -> ${sumFinal}`);
          updateDoc(doc(db, 'projects', proj.id), sanitizeForFirestore({
            paidDP: sumDP,
            paidFinal: sumFinal
          })).catch(e => console.warn('Auto-heal write error:', e));
          
          setProjects(prev => prev.map(p => p.id === proj.id ? { ...p, paidDP: sumDP, paidFinal: sumFinal } : p));
        }
      }
    });
  }, [projects.length, financeTransactions]);

  // Live Chat Helper
  const addChatMessage = async (msgData: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> => {
    const id = 'msg-' + Date.now();
    const newMsg: ChatMessage = {
      ...msgData,
      id,
      timestamp: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'chatMessages', id), sanitizeForFirestore(newMsg));
    } catch (e) {
      console.error('Error adding chat message to Firestore:', e);
    }
    return newMsg;
  };

  const deleteChatMessage = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'chatMessages', id));
    } catch (e) {
      console.error('Error deleting chat message from Firestore:', e);
    }
  };

  const clearChannelMessages = async (channelId: string) => {
    try {
      const msgsToDelete = chatMessages.filter(m => m.channelId === channelId);
      await Promise.all(msgsToDelete.map(m => deleteDoc(doc(db, 'chatMessages', m.id))));
    } catch (e) {
      console.error('Error clearing channel messages from Firestore:', e);
    }
  };

  const saveCustomerSession = async (session: CustomerChatSession) => {
    try {
      await setDoc(doc(db, 'customerSessions', session.id), sanitizeForFirestore(session), { merge: true });
    } catch (e) {
      console.error('Error saving customer session:', e);
    }
  };

  const updateCustomerSessionStatus = async (sessionId: string, status: 'OPEN' | 'CLOSED', closedBy?: string) => {
    try {
      const updates: Partial<CustomerChatSession> = {
        status,
        updatedAt: new Date().toISOString(),
        ...(status === 'CLOSED' ? { closedBy, closedAt: new Date().toISOString() } : {})
      };
      await setDoc(doc(db, 'customerSessions', sessionId), sanitizeForFirestore(updates), { merge: true });
    } catch (e) {
      console.error('Error updating customer session status:', e);
    }
  };

  const deleteCustomerSession = async (sessionId: string) => {
    try {
      await deleteDoc(doc(db, 'customerSessions', sessionId));
    } catch (e) {
      console.error('Error deleting customer session doc:', e);
    }
    await clearChannelMessages(sessionId);
  };

  // Reset & re-seed Firebase Database
  const resetFirebaseData = async () => {
    const collectionsToClear = [
      'projects',
      'customers',
      'vendors',
      'productsMaster',
      'bomItems',
      'inventory',
      'spks',
      'financeTransactions',
      'bankAccounts',
      'fixedAssets',
      'debts',
      '_metadata'
    ];

    // 1. Hard delete all production, financial, SPK, inventory, customer, and vendor collections
    for (const colName of collectionsToClear) {
      const snap = await getDocs(collection(db, colName));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }

    // 2. Reset kanban stages to default 7 stages
    const snapKanban = await getDocs(collection(db, 'kanbanStages'));
    const batchKanban = writeBatch(db);
    snapKanban.docs.forEach(d => batchKanban.delete(d.ref));
    initialKanbanStages.forEach((stg) => {
      batchKanban.set(doc(db, 'kanbanStages', stg.id), stg);
    });
    await batchKanban.commit();

    // 3. Reset users collection to ONLY 1 Owner account
    const soleOwnerUser: UserAccount = {
      id: 'user-owner-1',
      name: 'Owner SAVZ.OFC',
      email: 'savz.ofc@gmail.com',
      password: 'admin',
      role: 'Owner',
      phone: '08123456789',
      status: 'Active',
      createdAt: new Date().toISOString().split('T')[0],
    };

    const snapUsers = await getDocs(collection(db, 'users'));
    const batchUsers = writeBatch(db);
    snapUsers.docs.forEach(d => batchUsers.delete(d.ref));
    batchUsers.set(doc(db, 'users', soleOwnerUser.id), soleOwnerUser);
    await batchUsers.commit();

    // 4. Reset local active state immediately to 0 items
    setProjects([]);
    setCustomers([]);
    setVendors([]);
    setProductsMaster([]);
    setBomItems([]);
    setInventory([]);
    setSpks([]);
    setFinanceTransactions([]);
    setCurrentUser(soleOwnerUser);
    setUserRole('Owner');
    setActiveVendorId('');
  };

  // Direct Attachment Upload Helper
  const processAttachmentsForStorage = async (attachments?: DesignAttachment[]): Promise<DesignAttachment[]> => {
    if (!attachments || attachments.length === 0) return [];
    const processed = await Promise.all(
      attachments.map(async (att) => {
        if (att.fileUrl && att.fileUrl.startsWith('data:image')) {
          const compressed = await compressBase64Image(att.fileUrl, 1200, 1200, 0.7);
          return { ...att, fileUrl: compressed };
        }
        return att;
      })
    );
    return processed;
  };

  const uploadDriveFile = async (fileName: string, base64Data: string, mimeType?: string): Promise<DesignAttachment> => {
    let compressedUrl = base64Data;
    if (base64Data && base64Data.startsWith('data:image')) {
      compressedUrl = await compressBase64Image(base64Data, 1200, 1200, 0.7);
    }
    return {
      id: 'att-' + Date.now(),
      type: 'PNG_FINAL',
      fileName,
      fileUrl: compressedUrl,
      uploadedAt: new Date().toLocaleString('id-ID'),
    };
  };

  // User Accounts CRUD in Firestore
  const addUserAccount = async (accData: Omit<UserAccount, 'id' | 'createdAt'>): Promise<UserAccount> => {
    const id = 'user-' + Date.now();
    const newAcc: UserAccount = {
      ...accData,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
    await setDoc(doc(db, 'users', id), sanitizeForFirestore(newAcc));
    return newAcc;
  };

  const updateUserAccount = async (id: string, updates: Partial<UserAccount>) => {
    await updateDoc(doc(db, 'users', id), sanitizeForFirestore(updates));
  };

  const deleteUserAccount = async (id: string) => {
    await deleteDoc(doc(db, 'users', id));
  };

  // Bank Account CRUD in Firestore
  const addBankAccount = async (accData: Omit<BankAccount, 'id' | 'createdAt'>): Promise<BankAccount> => {
    const id = 'bank-' + Date.now();
    const newAcc: BankAccount = {
      ...accData,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
    await setDoc(doc(db, 'bankAccounts', id), sanitizeForFirestore(newAcc));
    return newAcc;
  };

  const updateBankAccount = async (id: string, updates: Partial<BankAccount>) => {
    await updateDoc(doc(db, 'bankAccounts', id), sanitizeForFirestore(updates));
  };

  const deleteBankAccount = async (id: string) => {
    await deleteDoc(doc(db, 'bankAccounts', id));
  };

  // Project CRUD with Firestore
  const addProject = (data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project => {
    const id = 'proj-' + Date.now();
    const now = new Date().toISOString();
    const newProj: Project = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };

    (async () => {
      try {
        let cleanProj = { ...newProj };
        if (cleanProj.attachments && cleanProj.attachments.length > 0) {
          cleanProj.attachments = await processAttachmentsForStorage(cleanProj.attachments);
        }
        await setDoc(doc(db, 'projects', id), sanitizeForFirestore(cleanProj));
      } catch (e) {
        console.error('Firestore addProject error:', e);
      }
    })();

    if (data.customerId) {
      const cust = customers.find(c => c.id === data.customerId);
      if (cust) {
        updateDoc(doc(db, 'customers', data.customerId), sanitizeForFirestore({
          totalOrders: (cust as any).totalOrders ? (cust as any).totalOrders + 1 : 1,
          totalSpent: (cust as any).totalSpent ? (cust as any).totalSpent + data.totalSellingPrice : data.totalSellingPrice
        })).catch(e => console.error('Firestore customer update error:', e));
      }
    }

    return newProj;
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    (async () => {
      try {
        let cleanUpdates = { ...updates, updatedAt: new Date().toISOString() };
        if (cleanUpdates.attachments && cleanUpdates.attachments.length > 0) {
          cleanUpdates.attachments = await processAttachmentsForStorage(cleanUpdates.attachments);
        }
        await updateDoc(doc(db, 'projects', id), sanitizeForFirestore(cleanUpdates));

        // Auto-sync related SPKs if items, projectName, deadline, or attachments changed
        if (updates.items || updates.projectName || updates.deadline || updates.attachments) {
          const linkedSpks = spks.filter(s => s.projectId === id);
          for (const spk of linkedSpks) {
            let spkUpdates: Partial<SPK> = {};
            if (updates.projectName) spkUpdates.projectName = updates.projectName;
            if (updates.deadline) spkUpdates.deadline = updates.deadline;
            if (updates.attachments) spkUpdates.attachments = updates.attachments;

            if (updates.items && updates.items.length > 0) {
              const updatedSpkItems = spk.items.map((spkItem, idx) => {
                const projMatch = updates.items?.find(p => p.productName === spkItem.productName) || updates.items?.[idx];
                if (projMatch) {
                  return {
                    ...spkItem,
                    productName: projMatch.productName,
                    material: projMatch.material,
                    color: projMatch.color,
                    furing: projMatch.furing,
                    sizes: projMatch.sizes || {},
                    qty: projMatch.qty || spkItem.qty,
                    sablonType: projMatch.sablonType,
                    embroideryType: projMatch.embroideryType,
                    notes: projMatch.notes
                  };
                }
                return spkItem;
              });
              spkUpdates.items = updatedSpkItems;
            }

            const tempFullSpk: SPK = {
              ...spk,
              ...spkUpdates
            };
            spkUpdates.pdfUrl = getSPKShareableUrl(tempFullSpk);

            await updateDoc(doc(db, 'spks', spk.id), sanitizeForFirestore(spkUpdates));
          }
        }
      } catch (e) {
        console.error('Firestore updateProject error:', e);
      }
    })();
  };

  const deleteProject = (id: string) => {
    deleteDoc(doc(db, 'projects', id));
    bomItems.filter(b => b.projectId === id).forEach(b => deleteDoc(doc(db, 'bomItems', b.id)));
    spks.filter(s => s.projectId === id).forEach(s => deleteDoc(doc(db, 'spks', s.id)));
    financeTransactions.filter(f => f.projectId === id).forEach(f => deleteDoc(doc(db, 'financeTransactions', f.id)));
  };

  const convertQuotationToSO = (projectId: string) => {
    const soNumber = 'SO/' + new Date().getFullYear() + '/' + String(new Date().getMonth() + 1).padStart(2, '0') + '/' + String(Math.floor(100 + Math.random() * 900));
    updateProject(projectId, {
      salesOrderNo: soNumber,
      status: 'Deal',
      kanbanStageId: 'stage-backlog'
    });
  };

  // Payments
  const recordDPPayment = (projectId: string, amount: number, account: 'Kas' | 'Bank BRI' | 'Bank BCA' | 'E-Wallet', date: string, notes?: string, attachmentUrl?: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;

    const dpInvNo = proj.dpInvoiceNo || ('INV-DP/' + new Date().getFullYear() + '/' + String(new Date().getMonth() + 1).padStart(2, '0') + '/' + String(Math.floor(100 + Math.random() * 900)));
    
    // Find current DP transactions sum
    const projNormName = proj.projectName?.trim().toLowerCase() || '';
    const currentDPTxs = financeTransactions.filter(t => 
      (t.projectId === projectId || (t.projectName && t.projectName.trim().toLowerCase() === projNormName && projNormName !== '')) &&
      (t.type === 'INCOME_DP' || (t.category && (t.category.toLowerCase().includes('dp customer') || t.category.toLowerCase().includes('pemasukan dp') || t.category.toLowerCase() === 'dp')))
    );
    const existingDPSum = currentDPTxs.length > 0 ? currentDPTxs.reduce((s, t) => s + (t.amount || 0), 0) : (proj.paidDP || 0);
    const newTotalDP = existingDPSum + amount;

    updateProject(projectId, {
      paidDP: newTotalDP,
      dpInvoiceNo: dpInvNo,
      dpInvoiceDate: date,
      status: 'Invoice DP',
      kanbanStageId: proj.kanbanStageId === 'stage-backlog' ? 'stage-material' : proj.kanbanStageId
    });

    addFinanceTransaction({
      date,
      projectId,
      projectName: proj.projectName,
      type: 'INCOME_DP',
      category: 'DP Customer',
      amount,
      account,
      notes: notes || `Pembayaran DP Customer (${proj.projectName})`,
      paymentStatus: 'Lunas',
      attachmentUrl,
    });
  };

  const recordFinalPayment = (projectId: string, amount: number, account: 'Kas' | 'Bank BRI' | 'Bank BCA' | 'E-Wallet', date: string, notes?: string, attachmentUrl?: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;

    const finalInvNo = proj.finalInvoiceNo || ('INV-FULL/' + new Date().getFullYear() + '/' + String(new Date().getMonth() + 1).padStart(2, '0') + '/' + String(Math.floor(100 + Math.random() * 900)));

    const projNormName = proj.projectName?.trim().toLowerCase() || '';
    const currentFinalTxs = financeTransactions.filter(t => 
      (t.projectId === projectId || (t.projectName && t.projectName.trim().toLowerCase() === projNormName && projNormName !== '')) &&
      (t.type === 'INCOME_PELUNASAN' || (t.category && (t.category.toLowerCase().includes('pelunasan customer') || t.category.toLowerCase().includes('pemasukan pelunasan') || t.category.toLowerCase() === 'pelunasan')))
    );
    const existingFinalSum = currentFinalTxs.length > 0 ? currentFinalTxs.reduce((s, t) => s + (t.amount || 0), 0) : (proj.paidFinal || 0);
    const newTotalFinal = existingFinalSum + amount;

    updateProject(projectId, {
      paidFinal: newTotalFinal,
      finalInvoiceNo: finalInvNo,
      finalInvoiceDate: date,
      status: 'Closed',
    });

    addFinanceTransaction({
      date,
      projectId,
      projectName: proj.projectName,
      type: 'INCOME_PELUNASAN',
      category: 'Pelunasan Customer',
      amount,
      account,
      notes: notes || `Pembayaran Pelunasan Customer (${proj.projectName})`,
      paymentStatus: 'Lunas',
      attachmentUrl,
    });
  };

  // SPK Creation
  const createSPK = (data: Omit<SPK, 'id' | 'spkNo' | 'createdAt'>): SPK => {
    const id = 'spk-' + Date.now();
    const spkNo = 'SPK/' + new Date().getFullYear() + '/' + String(new Date().getMonth() + 1).padStart(2, '0') + '/' + String(Math.floor(100 + Math.random() * 900));
    const now = new Date().toISOString();

    let tempSPK: SPK = {
      ...data,
      id,
      spkNo,
      createdAt: now,
    };

    // Auto-generate PDF link
    try {
      if (!tempSPK.pdfUrl) {
        tempSPK.pdfUrl = getSPKShareableUrl(tempSPK);
      }
    } catch (e) {
      console.warn('PDF URL generation error on createSPK:', e);
    }

    (async () => {
      try {
        let firestoreSPK = { ...tempSPK };
        delete firestoreSPK.pdfDataUri; // Do not store heavy PDF base64 string in Firestore
        if (firestoreSPK.attachments && firestoreSPK.attachments.length > 0) {
          firestoreSPK.attachments = await processAttachmentsForStorage(firestoreSPK.attachments);
        }
        await setDoc(doc(db, 'spks', id), sanitizeForFirestore(firestoreSPK));
      } catch (e) {
        console.error('Firestore createSPK error:', e);
      }
    })();

    if (data.vendorType === 'Jahit') {
      updateProject(data.projectId, { vendorJahitId: data.vendorId });
    } else if (data.vendorType === 'Bordir') {
      updateProject(data.projectId, { vendorBordirId: data.vendorId });
    }

    return tempSPK;
  };

  const updateSPK = async (spkId: string, updates: Partial<SPK>) => {
    const current = spks.find(s => s.id === spkId);
    if (!current) return;
    const updatedSPK = { ...current, ...updates };
    try {
      if (!updatedSPK.pdfUrl) {
        updatedSPK.pdfUrl = getSPKShareableUrl(updatedSPK);
      }
    } catch (e) {
      console.warn('PDF URL update error:', e);
    }
    let firestoreSPK = { ...updatedSPK };
    delete firestoreSPK.pdfDataUri;
    await updateDoc(doc(db, 'spks', spkId), sanitizeForFirestore(firestoreSPK));
  };

  const deleteSPK = async (spkId: string) => {
    await deleteDoc(doc(db, 'spks', spkId));
  };

  const updateSPKStatus = (spkId: string, status: 'Pending' | 'In Progress' | 'Completed') => {
    updateDoc(doc(db, 'spks', spkId), sanitizeForFirestore({ status }));

    if (status === 'Completed') {
      const currentSPK = spks.find(s => s.id === spkId);
      if (currentSPK) {
        const projSPKs = spks.filter(s => s.projectId === currentSPK.projectId);
        // Check if ALL SPKs for this project are now Completed (or this is the last one being completed)
        const allCompleted = projSPKs.every(s => s.id === spkId || s.status === 'Completed');
        if (allCompleted) {
          updateProject(currentSPK.projectId, { kanbanStageId: 'stage-done', status: 'Closed' });
        }
      }
    }
  };

  const recordSPKPayment = (
    spkId: string,
    amount: number,
    account: 'Kas' | 'Bank BRI' | 'Bank BCA' | 'E-Wallet',
    date: string,
    notes?: string,
    attachmentUrl?: string
  ) => {
    const targetSPK = spks.find(s => s.id === spkId);
    if (!targetSPK) return;

    const currentPaid = targetSPK.paidAmount || 0;
    const newPaidAmount = currentPaid + amount;
    const totalBudget = targetSPK.totalBudget || 0;

    let newPaymentStatus: 'Belum Dibayar' | 'DP / Sebagian' | 'Lunas' = 'Belum Dibayar';
    if (newPaidAmount >= totalBudget && totalBudget > 0) {
      newPaymentStatus = 'Lunas';
    } else if (newPaidAmount > 0) {
      newPaymentStatus = 'DP / Sebagian';
    }

    updateDoc(doc(db, 'spks', spkId), sanitizeForFirestore({
      paidAmount: newPaidAmount,
      paymentStatus: newPaymentStatus
    }));

    let expenseType: FinanceTransaction['type'] = 'EXPENSE_VENDOR_JAHIT';
    if (targetSPK.vendorType === 'Bordir') expenseType = 'EXPENSE_VENDOR_BORDIR';
    else if (targetSPK.vendorType === 'Sablon' || targetSPK.vendorType === 'Lainnya') expenseType = 'EXPENSE_SABLON';

    addFinanceTransaction({
      date: date || new Date().toISOString().split('T')[0],
      projectId: targetSPK.projectId,
      projectName: targetSPK.projectName,
      type: expenseType,
      category: 'Upah Vendor',
      amount,
      account,
      notes: notes || `Pembayaran Ongkos Vendor SPK ${targetSPK.spkNo} (${targetSPK.vendorName})`,
      paymentStatus: 'Lunas',
      attachmentUrl,
    });
  };

  // CRM & Vendor
  const addCustomer = (cust: Omit<Customer, 'id' | 'createdAt'>): Customer => {
    const id = 'cust-' + Date.now();
    const newCust: Customer = {
      ...cust,
      id,
      createdAt: new Date().toISOString(),
    };
    setDoc(doc(db, 'customers', id), sanitizeForFirestore(newCust));
    return newCust;
  };

  const addVendor = (vendor: Omit<Vendor, 'id'>): Vendor => {
    const id = 'vendor-' + Date.now();
    const newVendor: Vendor = { ...vendor, id };
    setDoc(doc(db, 'vendors', id), sanitizeForFirestore(newVendor));
    return newVendor;
  };

  const updateVendor = async (id: string, updates: Partial<Vendor>) => {
    await updateDoc(doc(db, 'vendors', id), sanitizeForFirestore(updates));
  };

  const deleteVendor = async (id: string) => {
    await deleteDoc(doc(db, 'vendors', id));
  };

  // BOM & Purchasing
  const addBOMItem = (item: Omit<BOMItem, 'id'>) => {
    const id = 'bom-' + Date.now();
    const newBOM: BOMItem = {
      ...item,
      id,
    };
    setDoc(doc(db, 'bomItems', id), sanitizeForFirestore(newBOM));
  };

  const updateBOMItem = (id: string, updates: Partial<BOMItem>) => {
    updateDoc(doc(db, 'bomItems', id), sanitizeForFirestore(updates));
  };

  const deleteBOMItem = (id: string) => {
    deleteDoc(doc(db, 'bomItems', id));
  };

  const markBOMPurchased = (id: string, actualPricePerUnit: number, supplier: string, attachmentUrl?: string, account?: string) => {
    const target = bomItems.find(b => b.id === id);
    if (!target) return;

    const actualTotalCost = actualPricePerUnit * target.qty;
    const dateNow = new Date().toISOString().split('T')[0];

    updateDoc(doc(db, 'bomItems', id), sanitizeForFirestore({
      actualUnitPrice: actualPricePerUnit,
      actualTotalCost,
      supplier,
      source: 'PEMBELIAN_SUPPLIER',
      purchased: true,
      purchaseDate: dateNow,
    }));

    addFinanceTransaction({
      date: dateNow,
      projectId: target.projectId,
      projectName: target.projectName,
      type: 'EXPENSE_MATERIAL',
      category: 'Pembelian Material',
      amount: actualTotalCost,
      account: account || 'Bank BCA Utama',
      notes: `Pembelian Material (BOM): ${target.materialName} (${target.qty} ${target.unit})`,
      paymentStatus: 'Lunas',
      attachmentUrl,
    });

    addInventoryMovement(
      target.materialName,
      target.category,
      target.unit,
      'IN',
      target.qty,
      actualPricePerUnit,
      target.projectId,
      target.projectName,
      `Pembelian BOM untuk ${target.projectName}`
    );
  };

  const fulfillBOMFromStock = (id: string, customSupplier?: string) => {
    const target = bomItems.find(b => b.id === id);
    if (!target) return;

    // Find inventory item
    const invItem = inventory.find(
      i => i.materialName.toLowerCase().trim() === target.materialName.toLowerCase().trim()
    );

    const pricePerUnit = invItem ? invItem.avgUnitPrice : target.estimatedUnitPrice;
    const actualTotalCost = pricePerUnit * target.qty;
    const dateNow = new Date().toISOString().split('T')[0];

    updateDoc(doc(db, 'bomItems', id), sanitizeForFirestore({
      actualUnitPrice: pricePerUnit,
      actualTotalCost,
      supplier: customSupplier || 'Stok Internal Gudang',
      source: 'STOK_GUDANG',
      purchased: true,
      purchaseDate: dateNow,
    }));

    // Record OUT movement from inventory
    addInventoryMovement(
      target.materialName,
      target.category,
      target.unit,
      'OUT',
      target.qty,
      pricePerUnit,
      target.projectId,
      target.projectName,
      `Pengambilan Stok Internal Gudang untuk BOM Project: ${target.projectName}`
    );

    // Record expense for HPP calculation with account 'Stok Gudang (Aset)' (doesn't reduce cash balance)
    addFinanceTransaction({
      date: dateNow,
      projectId: target.projectId,
      projectName: target.projectName,
      type: 'EXPENSE_MATERIAL',
      category: 'Pembelian Material',
      amount: actualTotalCost,
      account: 'Stok Gudang (Aset)',
      notes: `Alokasi Stok Internal Gudang: ${target.materialName} (${target.qty} ${target.unit})`,
      paymentStatus: 'Lunas',
    });
  };

  // Inventory Management
  const addInventoryMovement = (
    materialName: string,
    category: string,
    unit: string,
    type: 'IN' | 'OUT',
    qty: number,
    unitPrice: number,
    projectId?: string,
    projectName?: string,
    notes?: string,
    options?: {
      isPurchase?: boolean;
      paymentAccount?: string;
      supplier?: string;
      sourceType?: 'PEMBELIAN_KAS' | 'STOK_OPNAME' | 'SISA_PRODUKSI' | 'STOK_AWAL' | 'PENGGUNAAN_PROJECT' | 'PENYESUAIAN';
    }
  ) => {
    const date = new Date().toISOString().split('T')[0];
    const isPurchase = options?.isPurchase ?? false;
    const paymentAccount = options?.paymentAccount || 'Bank BCA Utama';
    const supplier = options?.supplier || '';
    const totalCost = Math.round(qty * unitPrice);

    const defaultSourceType: 'PEMBELIAN_KAS' | 'STOK_OPNAME' | 'SISA_PRODUKSI' | 'STOK_AWAL' | 'PENGGUNAAN_PROJECT' | 'PENYESUAIAN' = type === 'IN' 
      ? (isPurchase ? 'PEMBELIAN_KAS' : 'STOK_OPNAME')
      : (projectId ? 'PENGGUNAAN_PROJECT' : 'PENYESUAIAN');
    const sourceType = options?.sourceType || defaultSourceType;

    const movement: InventoryMovement = {
      id: 'mov-' + Date.now(),
      date,
      type,
      qty,
      unitPrice,
      projectId,
      projectName,
      notes: notes || (type === 'IN' 
        ? (isPurchase ? `Pembelian Material (${supplier || 'Supplier'})` : 'Stok Masuk / Opname') 
        : (projectName ? `Dipakai Produksi ${projectName}` : 'Stok Keluar')),
      sourceType,
      isPurchase,
      paymentAccount: isPurchase ? paymentAccount : undefined,
      supplier: supplier || undefined,
      totalCost,
    };

    // If it's a purchase (Beli Baru), create an expense in Finance to deduct Bank / Kas Balance!
    if (type === 'IN' && isPurchase && totalCost > 0) {
      addFinanceTransaction({
        date,
        projectId,
        projectName,
        type: 'EXPENSE_MATERIAL',
        category: 'Pembelian Material',
        amount: totalCost,
        account: paymentAccount,
        notes: notes || `Pembelian Stok Material: ${materialName} (${qty} ${unit}) - ${supplier ? 'Supplier: ' + supplier : 'Beli Stok'}`,
        paymentStatus: 'Lunas',
      });
    }

    const existingIndex = inventory.findIndex(
      i => i.materialName.toLowerCase().trim() === materialName.toLowerCase().trim()
    );

    if (existingIndex >= 0) {
      const item = inventory[existingIndex];
      const rawStock = type === 'IN' ? item.currentStock + qty : Math.max(0, item.currentStock - qty);
      const newStock = Math.round(rawStock * 100) / 100;
      let newAvgPrice = item.avgUnitPrice;
      if (type === 'IN' && newStock > 0) {
        newAvgPrice = ((item.currentStock * item.avgUnitPrice) + (qty * unitPrice)) / newStock;
      }

      updateDoc(doc(db, 'inventory', item.id), sanitizeForFirestore({
        currentStock: newStock,
        avgUnitPrice: Math.round(newAvgPrice),
        totalStockValue: Math.round(newStock * newAvgPrice),
        history: [movement, ...(item.history || [])]
      }));
    } else {
      const id = 'inv-' + Date.now();
      const cleanQty = Math.round(qty * 100) / 100;
      const newItem: InventoryItem = {
        id,
        materialName,
        category,
        unit,
        currentStock: type === 'IN' ? cleanQty : 0,
        avgUnitPrice: unitPrice,
        totalStockValue: type === 'IN' ? cleanQty * unitPrice : 0,
        history: [movement],
      };
      setDoc(doc(db, 'inventory', id), sanitizeForFirestore(newItem));
    }
  };

  const updateInventoryItem = async (id: string, updates: Partial<InventoryItem>) => {
    setInventory(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, ...updates };
      if (updates.currentStock !== undefined || updates.avgUnitPrice !== undefined) {
        updated.totalStockValue = Math.round(updated.currentStock * updated.avgUnitPrice);
      }
      return updated;
    }));
    try {
      const payload: any = sanitizeForFirestore(updates);
      if (updates.currentStock !== undefined || updates.avgUnitPrice !== undefined) {
        const item = inventory.find(i => i.id === id);
        const stock = updates.currentStock !== undefined ? updates.currentStock : (item?.currentStock || 0);
        const price = updates.avgUnitPrice !== undefined ? updates.avgUnitPrice : (item?.avgUnitPrice || 0);
        payload.totalStockValue = Math.round(stock * price);
      }
      await updateDoc(doc(db, 'inventory', id), payload);
    } catch (e) {
      console.error('Error updating inventory item in Firestore:', e);
    }
  };

  const deleteInventoryItem = async (id: string) => {
    setInventory(prev => prev.filter(item => item.id !== id));
    try {
      await deleteDoc(doc(db, 'inventory', id));
    } catch (e) {
      console.error('Error deleting inventory item from Firestore:', e);
    }
  };

  // Project Payments Synchronization Helper
  const syncProjectPaymentsWithTransactions = async (projectId: string, currentTransactions?: FinanceTransaction[]) => {
    const txList = currentTransactions || financeTransactions;
    const targetProj = projects.find(p => p.id === projectId);
    if (!targetProj) return;

    const projNormName = targetProj.projectName?.trim().toLowerCase() || '';

    const projectTxList = txList.filter(t => 
      t.projectId === projectId || 
      (t.projectName && t.projectName.trim().toLowerCase() === projNormName && projNormName !== '')
    );

    const dpTxList = projectTxList.filter(t => 
      t.type === 'INCOME_DP' || 
      (t.category && (t.category.toLowerCase().includes('dp customer') || t.category.toLowerCase().includes('pemasukan dp') || t.category.toLowerCase() === 'dp'))
    );

    const finalTxList = projectTxList.filter(t => 
      t.type === 'INCOME_PELUNASAN' || 
      (t.category && (t.category.toLowerCase().includes('pelunasan customer') || t.category.toLowerCase().includes('pemasukan pelunasan') || t.category.toLowerCase() === 'pelunasan'))
    );

    const sumDP = dpTxList.reduce((sum, t) => sum + (t.amount || 0), 0);
    const sumFinal = finalTxList.reduce((sum, t) => sum + (t.amount || 0), 0);

    // If there are recorded transactions, the sum is the truth!
    if (dpTxList.length > 0 || finalTxList.length > 0) {
      if (targetProj.paidDP !== sumDP || targetProj.paidFinal !== sumFinal) {
        setProjects(prev => prev.map(p => p.id === projectId ? { ...p, paidDP: sumDP, paidFinal: sumFinal } : p));
        try {
          await updateDoc(doc(db, 'projects', projectId), sanitizeForFirestore({
            paidDP: sumDP,
            paidFinal: sumFinal
          }));
        } catch (e) {
          console.error('Error auto-syncing project payments in Firestore:', e);
        }
      }
    }
  };

  const syncProjectPayments = async (projectId: string) => {
    await syncProjectPaymentsWithTransactions(projectId, financeTransactions);
  };

  // Finance
  const addFinanceTransaction = (tx: Omit<FinanceTransaction, 'id'>) => {
    const id = 'tx-' + Date.now();
    const newTx: FinanceTransaction = { ...tx, id };
    const updatedList = [newTx, ...financeTransactions.filter(t => t.id !== id)];
    setFinanceTransactions(updatedList);
    setDoc(doc(db, 'financeTransactions', id), sanitizeForFirestore(newTx));

    if (tx.projectId) {
      syncProjectPaymentsWithTransactions(tx.projectId, updatedList);
    }
  };

  const updateFinanceTransaction = async (id: string, updates: Partial<FinanceTransaction>) => {
    const existingTx = financeTransactions.find(t => t.id === id);
    const updatedTransactions = financeTransactions.map(t => {
      if (t.id !== id) return t;
      const updated = { ...t, ...updates };
      if (updates.projectId === '' || updates.projectId === undefined) {
        delete updated.projectId;
        delete updated.projectName;
      }
      return updated;
    });
    setFinanceTransactions(updatedTransactions);
    try {
      const payload: any = sanitizeForFirestore(updates);
      if (updates.projectId === '' || updates.projectId === undefined) {
        payload.projectId = deleteField();
        payload.projectName = deleteField();
      }
      await updateDoc(doc(db, 'financeTransactions', id), payload);

      // Auto-sync project payments if this transaction affects a project
      const affectedProjectIds = new Set<string>();
      if (existingTx?.projectId) affectedProjectIds.add(existingTx.projectId);
      if (updates.projectId) affectedProjectIds.add(updates.projectId);

      for (const pId of affectedProjectIds) {
        await syncProjectPaymentsWithTransactions(pId, updatedTransactions);
      }
    } catch (e) {
      console.error('Error updating finance transaction in Firestore:', e);
    }
  };

  const deleteFinanceTransaction = async (id: string) => {
    const existingTx = financeTransactions.find(t => t.id === id);
    const updatedTransactions = financeTransactions.filter(t => t.id !== id);
    setFinanceTransactions(updatedTransactions);
    try {
      await deleteDoc(doc(db, 'financeTransactions', id));
      if (existingTx?.projectId) {
        await syncProjectPaymentsWithTransactions(existingTx.projectId, updatedTransactions);
      }
    } catch (e) {
      console.error('Error deleting finance transaction from Firestore:', e);
    }
  };

  // Fixed Assets Management (Mesin & Peralatan)
  const addFixedAsset = async (
    asset: Omit<FixedAsset, 'id'>, 
    recordTransaction: boolean = false, 
    paymentAccount?: string
  ): Promise<FixedAsset> => {
    const id = 'fa-' + Date.now();
    const newAsset: FixedAsset = { ...asset, id, createdAt: new Date().toISOString() };
    setFixedAssets(prev => [newAsset, ...prev]);
    try {
      await setDoc(doc(db, 'fixedAssets', id), sanitizeForFirestore(newAsset));
    } catch (e) {
      console.error('Error adding fixed asset to Firestore:', e);
    }

    if (recordTransaction && paymentAccount && asset.purchasePrice > 0) {
      addFinanceTransaction({
        date: asset.purchaseDate || new Date().toISOString().split('T')[0],
        type: 'EXPENSE_OPERATIONAL',
        category: 'Pembelian Aset / Mesin Production',
        amount: asset.purchasePrice,
        account: paymentAccount,
        notes: `Pembelian Aset Tetap: ${asset.name} (${asset.category})`,
        paymentStatus: 'Lunas',
      });
    }

    return newAsset;
  };

  const updateFixedAsset = async (id: string, updates: Partial<FixedAsset>) => {
    setFixedAssets(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
    try {
      await updateDoc(doc(db, 'fixedAssets', id), sanitizeForFirestore(updates));
    } catch (e) {
      console.error('Error updating fixed asset in Firestore:', e);
    }
  };

  const deleteFixedAsset = async (id: string) => {
    setFixedAssets(prev => prev.filter(f => f.id !== id));
    try {
      await deleteDoc(doc(db, 'fixedAssets', id));
    } catch (e) {
      console.error('Error deleting fixed asset from Firestore:', e);
    }
  };

  // Debt & Loan Management (Hutang, Piutang, Pinjaman Pemilik)
  const addDebt = async (
    debt: Omit<DebtItem, 'id' | 'paidAmount' | 'remainingAmount' | 'status'>,
    recordCashInjection: boolean = true,
    depositAccount?: string
  ): Promise<DebtItem> => {
    const id = 'debt-' + Date.now();
    const newDebt: DebtItem = {
      ...debt,
      id,
      paidAmount: 0,
      remainingAmount: debt.initialAmount,
      status: 'Belum Lunas',
      createdAt: new Date().toISOString()
    };

    setDebts(prev => [newDebt, ...prev]);
    try {
      await setDoc(doc(db, 'debts', id), sanitizeForFirestore(newDebt));
    } catch (e) {
      console.error('Error adding debt to Firestore:', e);
    }

    if (recordCashInjection && depositAccount && debt.initialAmount > 0) {
      addFinanceTransaction({
        date: new Date().toISOString().split('T')[0],
        type: 'INCOME_DP',
        category: debt.type === 'HUTANG_PEMILIK' ? 'Suntikan Modal / Investasi Owner' : 'Pencairan Pinjaman / Utang Usaha',
        amount: debt.initialAmount,
        account: depositAccount,
        notes: `Pencairan ${debt.title} (${debt.counterparty})`,
        paymentStatus: 'Lunas',
      });
    }

    return newDebt;
  };

  const recordDebtPayment = async (
    debtId: string, 
    amount: number, 
    accountName: string, 
    date: string, 
    notes?: string
  ) => {
    const target = debts.find(d => d.id === debtId);
    if (!target) return;

    const newPaid = target.paidAmount + amount;
    const newRemaining = Math.max(0, target.initialAmount - newPaid);
    const newStatus = newRemaining === 0 ? 'Lunas' : 'Belum Lunas';

    const updates = {
      paidAmount: newPaid,
      remainingAmount: newRemaining,
      status: newStatus as 'Belum Lunas' | 'Lunas'
    };

    setDebts(prev => prev.map(d => d.id === debtId ? { ...d, ...updates } : d));
    try {
      await updateDoc(doc(db, 'debts', debtId), sanitizeForFirestore(updates));
    } catch (e) {
      console.error('Error updating debt payment in Firestore:', e);
    }

    // Record expense transaction (or income if it was piutang receiving money)
    const isPiutang = target.type === 'PIUTANG_CUSTOMER' || target.type === 'PIUTANG_LAINNYA';
    addFinanceTransaction({
      date: date || new Date().toISOString().split('T')[0],
      type: isPiutang ? 'INCOME_PELUNASAN' : 'EXPENSE_OPERATIONAL',
      category: isPiutang ? 'Penerimaan Piutang' : 'Pembayaran Hutang / Pinjaman',
      amount,
      account: accountName,
      notes: notes || `${isPiutang ? 'Penerimaan Piutang' : 'Pembayaran Hutang'}: ${target.title} (${target.counterparty})`,
      paymentStatus: 'Lunas',
    });
  };

  const deleteDebt = async (id: string) => {
    setDebts(prev => prev.filter(d => d.id !== id));
    try {
      await deleteDoc(doc(db, 'debts', id));
    } catch (e) {
      console.error('Error deleting debt from Firestore:', e);
    }
  };

  // Master Kategori Transaksi CRUD
  const addTransactionCategory = async (cat: Omit<TransactionCategory, 'id'>): Promise<TransactionCategory> => {
    const id = 'cat-' + Date.now();
    const newCat: TransactionCategory = { ...cat, id };
    setTransactionCategories(prev => [...prev.filter(c => c.id !== id), newCat]);
    try {
      await setDoc(doc(db, 'transactionCategories', id), sanitizeForFirestore(newCat));
    } catch (e) {
      console.error('Error adding category to Firestore:', e);
    }
    return newCat;
  };

  const updateTransactionCategory = async (id: string, updates: Partial<TransactionCategory>) => {
    setTransactionCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    try {
      await updateDoc(doc(db, 'transactionCategories', id), sanitizeForFirestore(updates));
    } catch (e) {
      console.error('Error updating category in Firestore:', e);
    }
  };

  const deleteTransactionCategory = async (id: string) => {
    setTransactionCategories(prev => prev.filter(c => c.id !== id));
    try {
      await deleteDoc(doc(db, 'transactionCategories', id));
    } catch (e) {
      console.error('Error deleting category from Firestore:', e);
    }
  };

  const recordTransfer = (
    fromAccount: string,
    toAccount: string,
    amount: number,
    date: string,
    notes?: string,
    attachmentUrl?: string
  ) => {
    addFinanceTransaction({
      date: date || new Date().toISOString().split('T')[0],
      type: 'TRANSFER',
      category: 'Transfer Antar Rekening / Pindah Dompet',
      amount,
      account: fromAccount,
      toAccount,
      notes: notes || `Transfer / Pindah Dompet dari ${fromAccount} ke ${toAccount}`,
      paymentStatus: 'Lunas',
      attachmentUrl,
    });
  };

  // Kanban Workflow
  const updateProjectKanbanStage = (projectId: string, stageId: string) => {
    const proj = projects.find(p => p.id === projectId);
    const targetStage = kanbanStages.find(s => s.id === stageId);
    const nowIso = new Date().toISOString();

    let newLogs: ProgressLog[] | undefined = undefined;
    if (proj && targetStage) {
      const stageName = targetStage.name;
      const newEntry: ProgressLog = {
        id: `log-${Date.now()}`,
        timestamp: nowIso,
        title: `Tahap: ${stageName}`,
        status: stageId === 'stage-done' ? 'DELIVERED' : 'IN_PRODUCTION',
        locationOrDept: stageName,
        message: `Status pengerjaan pesanan telah diperbarui ke tahap ${stageName}.`,
        createdBy: userRole || 'Petugas Workstation',
        trackingNo: proj.projectNo || proj.quotationNo
      };
      newLogs = [newEntry, ...(proj.progressLogs || [])];
    }

    if (stageId === 'stage-done') {
      updateProject(projectId, { 
        kanbanStageId: stageId, 
        status: 'Closed',
        ...(newLogs ? { progressLogs: newLogs } : {})
      });
      const projSPKs = spks.filter(s => s.projectId === projectId);
      projSPKs.forEach(s => {
        if (s.status !== 'Completed') {
          updateSPKStatus(s.id, 'Completed');
        }
      });
    } else {
      updateProject(projectId, { 
        kanbanStageId: stageId,
        ...(newLogs ? { progressLogs: newLogs } : {})
      });
    }
  };

  const addKanbanStage = (name: string, color: string) => {
    const id = 'stage-' + Date.now();
    const newStage: KanbanStage = {
      id,
      name,
      color,
      order: kanbanStages.length + 1,
    };
    setDoc(doc(db, 'kanbanStages', id), sanitizeForFirestore(newStage));
  };

  const updateKanbanStage = (stageId: string, updates: Partial<KanbanStage>) => {
    const stageRef = doc(db, 'kanbanStages', stageId);
    updateDoc(stageRef, sanitizeForFirestore(updates));
  };

  const deleteKanbanStage = (stageId: string) => {
    deleteDoc(doc(db, 'kanbanStages', stageId));
  };

  const reorderKanbanStages = async (newStagesOrder: KanbanStage[]) => {
    const batch = writeBatch(db);
    newStagesOrder.forEach((stg, idx) => {
      const ref = doc(db, 'kanbanStages', stg.id);
      batch.update(ref, { order: idx + 1 });
    });
    await batch.commit();
  };

  // Profit Analysis Calculator
  const getProjectProfitReport = (projectId: string): ProjectProfitReport => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) {
      return {
        projectId: '',
        projectName: 'Unknown Project',
        customerName: '-',
        sellingPrice: 0,
        costMaterial: 0,
        costLabor: 0,
        costOverhead: 0,
        totalActualHPP: 0,
        actualProfit: 0,
        marginPercent: 0,
        status: 'Break Even',
        paidIncome: 0,
        outstandingIncome: 0,
      };
    }

    const projTransactions = financeTransactions.filter(f => f.projectId === projectId);
    const projSPKs = spks.filter(s => s.projectId === projectId);
    const projBOMs = bomItems.filter(b => b.projectId === projectId);

    // 1. BBB (Material Cost): max between direct material transactions and BOM items total
    const txMaterialCost = projTransactions
      .filter(t => t.type === 'EXPENSE_MATERIAL')
      .reduce((sum, t) => sum + t.amount, 0);

    const bomMaterialCost = projBOMs.reduce((sum, b) => {
      const unitPrice = b.purchased ? (b.actualUnitPrice || b.estimatedUnitPrice) : b.estimatedUnitPrice;
      return sum + (b.purchased ? (b.actualTotalCost || (b.qty * unitPrice)) : (b.qty * unitPrice));
    }, 0);

    let costMaterial = Math.max(txMaterialCost, bomMaterialCost);

    // 2. BTKL (Labor / Vendor Cost): max between vendor transactions and SPK budgets
    const costLaborFromTx = projTransactions
      .filter(t => t.type === 'EXPENSE_VENDOR_JAHIT' || t.type === 'EXPENSE_VENDOR_BORDIR' || t.type === 'EXPENSE_SABLON')
      .reduce((sum, t) => sum + t.amount, 0);

    const spkVendorBudgets = projSPKs.reduce((sum, s) => {
      if (s.totalBudget && s.totalBudget > 0) return sum + s.totalBudget;
      if (s.ratePerPcs && s.items) {
        const totalQty = s.items.reduce((qSum, item) => qSum + item.qty, 0);
        return sum + (s.ratePerPcs * totalQty);
      }
      return sum;
    }, 0);

    let costLabor = Math.max(spkVendorBudgets, costLaborFromTx);

    // 3. BOP (Overhead Cost)
    const costOverhead = projTransactions
      .filter(t => t.type === 'EXPENSE_PACKAGING' || t.type === 'EXPENSE_ONGKIR' || t.type === 'EXPENSE_OPERATIONAL')
      .reduce((sum, t) => sum + t.amount, 0);

    // Total Selling Price
    const sellingPrice = proj.totalSellingPrice || proj.items?.reduce((s, i) => s + (i.totalPrice || (i.qty * i.unitPrice)), 0) || 0;

    const totalActualHPP = costMaterial + costLabor + costOverhead;
    const actualProfit = sellingPrice - totalActualHPP;
    const marginPercent = sellingPrice > 0 ? Math.round((actualProfit / sellingPrice) * 100) : 0;

    let status: 'Untung' | 'Break Even' | 'Boncos' = 'Break Even';
    if (actualProfit > 0) status = 'Untung';
    else if (actualProfit < 0) status = 'Boncos';

    const paidIncome = (proj.paidDP || 0) + (proj.paidFinal || 0);
    const outstandingIncome = Math.max(0, sellingPrice - paidIncome);

    return {
      projectId: proj.id,
      projectName: proj.projectName,
      customerName: proj.customerName,
      date: proj.date || '',
      notes: proj.notes || '',
      sellingPrice,
      costMaterial,
      costLabor,
      costOverhead,
      totalActualHPP,
      actualProfit,
      marginPercent,
      status,
      paidIncome,
      outstandingIncome,
    };
  };

  const getAccountBalance = (accountName: string): number => {
    if (!accountName) return 0;
    const targetName = accountName.trim().toLowerCase();

    const bankObj = bankAccounts.find(b => b.name.trim().toLowerCase() === targetName);
    let balance = bankObj ? (bankObj.initialBalance || 0) : 0;

    financeTransactions.forEach(t => {
      const isIncome = isIncomeTransaction(t, transactionCategories);
      const isTransfer = t.type === 'TRANSFER' || t.category?.toLowerCase().includes('transfer') || t.category?.toLowerCase().includes('pindah dompet');

      const tAccount = t.account ? t.account.trim().toLowerCase() : '';
      const tToAccount = t.toAccount ? t.toAccount.trim().toLowerCase() : '';

      if (isTransfer) {
        if (tAccount === targetName) balance -= (t.amount || 0);
        if (tToAccount === targetName) balance += (t.amount || 0);
      } else if (isIncome) {
        if (tAccount === targetName) balance += (t.amount || 0);
      } else {
        if (tAccount === targetName) balance -= (t.amount || 0);
      }
    });

    return balance;
  };

  const getAllProjectsProfitReports = (): ProjectProfitReport[] => {
    return projects.map(p => getProjectProfitReport(p.id));
  };

  // Project Financial Summary & Database Audit
  const getProjectFinancialSummary = (projectId: string): ProjectFinancialSummary => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) {
      return {
        projectId: '',
        projectName: 'Unknown Project',
        customerName: '-',
        totalSellingPrice: 0,
        totalDPPaid: 0,
        totalFinalPaid: 0,
        totalPaid: 0,
        remainingBalance: 0,
        isLunas: false,
        statusText: 'Belum Bayar',
        dpTransactions: [],
        finalTransactions: [],
        allTransactions: [],
        hasAnomalies: false,
      };
    }

    const projNormName = proj.projectName?.trim().toLowerCase() || '';

    // Transactions associated with project
    const projectTxList = financeTransactions.filter(t => 
      t.projectId === projectId || 
      (t.projectName && t.projectName.trim().toLowerCase() === projNormName && projNormName !== '')
    );

    const dpTxList = projectTxList.filter(t => 
      t.type === 'INCOME_DP' || 
      (t.category && (t.category.toLowerCase().includes('dp customer') || t.category.toLowerCase().includes('pemasukan dp') || t.category.toLowerCase() === 'dp'))
    );

    const finalTxList = projectTxList.filter(t => 
      t.type === 'INCOME_PELUNASAN' || 
      (t.category && (t.category.toLowerCase().includes('pelunasan customer') || t.category.toLowerCase().includes('pemasukan pelunasan') || t.category.toLowerCase() === 'pelunasan'))
    );

    const sumTxDP = dpTxList.reduce((sum, t) => sum + (t.amount || 0), 0);
    const sumTxFinal = finalTxList.reduce((sum, t) => sum + (t.amount || 0), 0);

    // If transactions exist, they are source of truth. Otherwise fallback to project fields
    const totalDPPaid = (dpTxList.length > 0 || sumTxDP > 0) ? sumTxDP : (proj.paidDP || 0);
    const totalFinalPaid = (finalTxList.length > 0 || sumTxFinal > 0) ? sumTxFinal : (proj.paidFinal || 0);

    const totalSelling = proj.totalSellingPrice || proj.items?.reduce((s, i) => s + (i.totalPrice || (i.qty * i.unitPrice)), 0) || 0;
    const totalPaid = totalDPPaid + totalFinalPaid;
    const remainingBalance = Math.max(0, totalSelling - totalPaid);
    const isLunas = totalPaid >= totalSelling && totalSelling > 0;

    let statusText: 'Belum Bayar' | 'DP Sebagian' | 'Lunas' | 'Lebih Bayar' = 'Belum Bayar';
    if (totalPaid > totalSelling && totalSelling > 0) statusText = 'Lebih Bayar';
    else if (isLunas) statusText = 'Lunas';
    else if (totalPaid > 0) statusText = 'DP Sebagian';

    let hasAnomalies = false;
    let anomalyReason = '';
    if (totalPaid > totalSelling && totalSelling > 0) {
      hasAnomalies = true;
      anomalyReason = `Total pembayaran (Rp ${totalPaid.toLocaleString('id-ID')}) melebihi nilai kontrak order (Rp ${totalSelling.toLocaleString('id-ID')}). Cek apakah ada input dobel/salah.`;
    }
    if ((proj.paidDP || 0) !== totalDPPaid || (proj.paidFinal || 0) !== totalFinalPaid) {
      hasAnomalies = true;
      anomalyReason = (anomalyReason ? anomalyReason + ' | ' : '') + 'Data DP/Pelunasan tersimpan berbeda dengan akumulasi riwayat transaksi.';
    }

    return {
      projectId: proj.id,
      projectName: proj.projectName,
      customerName: proj.customerName,
      totalSellingPrice: totalSelling,
      totalDPPaid,
      totalFinalPaid,
      totalPaid,
      remainingBalance,
      isLunas,
      statusText,
      dpTransactions: dpTxList,
      finalTransactions: finalTxList,
      allTransactions: projectTxList,
      hasAnomalies,
      anomalyReason
    };
  };

  const getAllProjectsFinancialSummaries = (): ProjectFinancialSummary[] => {
    return projects.map(p => getProjectFinancialSummary(p.id));
  };

  const auditAndRepairFinancialData = async (): Promise<DatabaseAuditResult> => {
    let fixedProjectsCount = 0;
    let fixedTransactionsCount = 0;
    const details: string[] = [];

    const nowStr = new Date().toLocaleString('id-ID');

    for (const proj of projects) {
      const summary = getProjectFinancialSummary(proj.id);
      let needsFix = false;
      const updates: Partial<Project> = {};

      if ((proj.paidDP || 0) !== summary.totalDPPaid) {
        updates.paidDP = summary.totalDPPaid;
        needsFix = true;
      }

      if ((proj.paidFinal || 0) !== summary.totalFinalPaid) {
        updates.paidFinal = summary.totalFinalPaid;
        needsFix = true;
      }

      if (needsFix) {
        fixedProjectsCount++;
        details.push(
          `Project "${proj.projectName}": Sinkronisasi berhasil. DP diperbarui dari Rp ${(proj.paidDP || 0).toLocaleString('id-ID')} -> Rp ${summary.totalDPPaid.toLocaleString('id-ID')}, Pelunasan dari Rp ${(proj.paidFinal || 0).toLocaleString('id-ID')} -> Rp ${summary.totalFinalPaid.toLocaleString('id-ID')}. Sisa Tagihan: Rp ${summary.remainingBalance.toLocaleString('id-ID')}.`
        );

        setProjects(prev => prev.map(p => p.id === proj.id ? { ...p, ...updates } : p));
        try {
          await updateDoc(doc(db, 'projects', proj.id), sanitizeForFirestore(updates));
        } catch (e) {
          console.error(`Error updating project ${proj.id} during audit:`, e);
        }
      }
    }

    if (details.length === 0) {
      details.push('Semua data project dan transaksi keuangan sudah 100% sinkron dan normal.');
    }

    return {
      fixedProjectsCount,
      fixedTransactionsCount,
      details,
      timestamp: nowStr
    };
  };

  return (
    <ERPContext.Provider
      value={{
        projects,
        customers,
        vendors,
        productsMaster,
        bomItems,
        inventory,
        spks,
        financeTransactions,
        bankAccounts,
        fixedAssets,
        debts,
        transactionCategories,
        kanbanStages: [...kanbanStages].sort((a, b) => (a.order || 0) - (b.order || 0)),
        users,
        chatMessages,
        addChatMessage,
        deleteChatMessage,
        clearChannelMessages,
        customerSessions,
        saveCustomerSession,
        updateCustomerSessionStatus,
        deleteCustomerSession,
        currentUser,
        setCurrentUser,
        logoutUser,
        userRole,
        setUserRole,
        activeVendorId,
        setActiveVendorId,
        searchQuery,
        setSearchQuery,
        isFirebaseOnline,
        companyProfile,
        updateCompanyProfile,

        addFixedAsset,
        updateFixedAsset,
        deleteFixedAsset,

        addDebt,
        recordDebtPayment,
        deleteDebt,

        addUserAccount,
        updateUserAccount,
        deleteUserAccount,
        resetFirebaseData,

        addBankAccount,
        updateBankAccount,
        deleteBankAccount,

        addTransactionCategory,
        updateTransactionCategory,
        deleteTransactionCategory,

        uploadDriveFile,

        addProject,
        updateProject,
        deleteProject,
        convertQuotationToSO,
        recordDPPayment,
        recordFinalPayment,

        createSPK,
        updateSPK,
        deleteSPK,
        updateSPKStatus,
        recordSPKPayment,

        addCustomer,
        addVendor,
        updateVendor,
        deleteVendor,

        addBOMItem,
        updateBOMItem,
        deleteBOMItem,
        markBOMPurchased,
        fulfillBOMFromStock,

        addInventoryMovement,
        updateInventoryItem,
        deleteInventoryItem,

        addFinanceTransaction,
        updateFinanceTransaction,
        deleteFinanceTransaction,
        recordTransfer,
        getAccountBalance,

        updateProjectKanbanStage,
        addKanbanStage,
        updateKanbanStage,
        deleteKanbanStage,
        reorderKanbanStages,

        getProjectProfitReport,
        getAllProjectsProfitReports,

        getProjectFinancialSummary,
        getAllProjectsFinancialSummaries,
        auditAndRepairFinancialData,
        syncProjectPayments,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export const useERP = () => {
  const context = useContext(ERPContext);
  if (!context) {
    throw new Error('useERP must be used within an ERPProvider');
  }
  return context;
};
