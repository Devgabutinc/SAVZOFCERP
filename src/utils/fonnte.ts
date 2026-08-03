import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SPKItem } from '../types';

export interface FonnteSettings {
  token: string;
  autoSendClientProgress: boolean; // Auto WA to client on Kanban move
  autoSendVendorSPK: boolean;
  autoVendorDailyReminder: boolean; // Global master switch for daily vendor H-1 reminders
  vendorAutoNotifyMap?: Record<string, boolean>; // vendorId -> boolean toggle
}

const DEFAULT_SETTINGS: FonnteSettings = {
  token: '',
  autoSendClientProgress: true,
  autoSendVendorSPK: true,
  autoVendorDailyReminder: true,
  vendorAutoNotifyMap: {}
};

export const getFonnteSettings = (): FonnteSettings => {
  try {
    const saved = localStorage.getItem('savz_fonnte_settings');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error reading Fonnte settings:', e);
  }
  return DEFAULT_SETTINGS;
};

export const saveFonnteSettings = (settings: FonnteSettings): void => {
  try {
    localStorage.setItem('savz_fonnte_settings', JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('savz_fonnte_settings_updated', { detail: settings }));
    // Sync to Firestore for multi-device availability
    setDoc(doc(db, 'appSettings', 'fonnte'), settings).catch(err => {
      console.error('Error syncing Fonnte settings to Firestore:', err);
    });
  } catch (e) {
    console.error('Error saving Fonnte settings:', e);
  }
};

/**
  * Cleans phone number to format acceptable by Fonnte & WhatsApp (e.g. 08123... or 628123...)
  */
export const cleanPhoneNumber = (phone: string): string => {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('62')) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
};

/**
  * Converts phone number to international 62 format for wa.me links
  */
export const formatPhoneForWAMe = (phone: string): string => {
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  }
  return cleaned;
};

/**
  * Opens direct WhatsApp link in browser as fallback
  */
export const openWhatsAppFallback = (phone: string, message: string): void => {
  const formattedPhone = formatPhoneForWAMe(phone);
  const encodedMsg = encodeURIComponent(message);
  const waUrl = `https://wa.me/${formattedPhone}?text=${encodedMsg}`;
  window.open(waUrl, '_blank');
};

/**
  * Send WhatsApp message via Fonnte Gateway API (https://api.fonnte.com/send)
  */
export const sendFonnteWA = async ({
  target,
  message,
  url,
  filename
}: {
  target: string;
  message: string;
  url?: string;
  filename?: string;
}): Promise<{ success: boolean; message: string; data?: any }> => {
  const settings = getFonnteSettings();
  const token = settings.token?.trim();

  if (!token) {
    return {
      success: false,
      message: 'Token API Fonnte belum dikonfigurasi. Silakan masukkan Token Fonnte di Pengaturan WA.'
    };
  }

  const cleanTarget = cleanPhoneNumber(target);
  if (!cleanTarget) {
    return {
      success: false,
      message: 'Nomor telepon tujuan tidak valid.'
    };
  }

  try {
    const formData = new FormData();
    formData.append('target', cleanTarget);
    formData.append('message', message);
    if (url) formData.append('url', url);
    if (filename) formData.append('filename', filename);

    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token
      },
      body: formData
    });

    const result = await response.json();

    if (result.status === true || result.status === 'true' || result.detail === 'success') {
      return {
        success: true,
        message: 'Pesan WhatsApp berhasil terkirim via Fonnte!',
        data: result
      };
    } else {
      return {
        success: false,
        message: result.reason || result.message || 'Gagal mengirim WhatsApp via Fonnte.',
        data: result
      };
    }
  } catch (error: any) {
    console.error('Fonnte API fetch error:', error);
    return {
      success: false,
      message: 'Gagal terhubung ke API Fonnte. Periksa koneksi internet / token Fonnte Anda.'
    };
  }
};

export interface ClientProgressWAParams {
  projectName: string;
  customerName: string;
  customerPhone: string;
  deadline?: string;
  projectNo?: string;
  quotationNo?: string;
  trackingUrl?: string;
}

/**
 * Formats client progress WhatsApp message exactly according to SAVZ.OFC standard
 */
export const formatClientProgressWAMessage = (
  project: ClientProgressWAParams,
  stageName: string,
  customNotes?: string
): string => {
  const code = project.projectNo || project.quotationNo;
  const projectCode = code ? `${project.projectName} - #${code}` : project.projectName;
  const catatan = customNotes?.trim() || 'Masuk Antrian Produksi';
  const trackingText = project.trackingUrl 
    ? `\n\nPantau progres produksi di sini :\n${project.trackingUrl}` 
    : '';

  return `UPDATE PROGRESS PESANAN - SAVZ.OFC
-------------------------------------------
Halo Kak ${project.customerName || 'Pelanggan'} 👋

Kami ingin menginformasikan update terbaru untuk produksi pesanan Anda:

📌 Project: ${projectCode}
📊 Status Saat Ini: ${stageName}
📅 Target Selesai: ${project.deadline || 'Sesuai Jadwal'}
📝 Catatan: ${catatan}

Tim produksi kami sedang mengerjakan pesanan Anda dengan presisi tinggi & standar kualitas terbaik.
${trackingText}

Terima kasih telah mempercayakan produksi Anda di SAVZ.OFC! 🙏`;
};

/**
  * Helper to format and send progress updates to client
  */
export const sendClientProgressWA = async (
  project: ClientProgressWAParams,
  stageName: string,
  customNotes?: string,
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const message = formatClientProgressWAMessage(project, stageName, customNotes);

  const res = await sendFonnteWA({
    target: project.customerPhone,
    message
  });

  if (!res.success && allowFallback && project.customerPhone) {
    // Only open direct WA link if user explicitly requested fallback (e.g. clicking manual send button)
    openWhatsAppFallback(project.customerPhone, message);
  }

  return res;
};

/**
  * Helper to format and send SPK document to Vendor
  */
export const sendVendorSPKWA = async (
  spk: {
    spkNo: string;
    projectName: string;
    vendorName: string;
    vendorType?: string;
    deadline: string;
    notes?: string;
    pdfUrl?: string;
    items?: SPKItem[];
  },
  vendorPhone: string,
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const shareLink = spk.pdfUrl || `${window.location.origin}${window.location.pathname}?spk=${encodeURIComponent(spk.spkNo)}`;

  let itemsDetailText = '';
  if (spk.items && spk.items.length > 0) {
    itemsDetailText = spk.items.map((it, idx) => {
      const sizeEntries = Object.entries(it.sizes || {}).filter(([_, q]) => Number(q) > 0);
      const sizeBreakdown = sizeEntries.length > 0
        ? sizeEntries.map(([s, q]) => `${s}: ${q}`).join(' | ')
        : (it.notes || 'Custom Size / Free Size');

      const furingStr = it.furing ? 'Ada Furing (YES)' : 'Tanpa Furing (NO)';
      const colorStr = it.color ? ` | Warna: ${it.color}` : '';
      const notesStr = it.notes ? `\n   📝 Catatan Item: ${it.notes}` : '';

      return `${idx + 1}. *${it.productName}* (${it.qty} pcs)
   • Bahan: ${it.material}${colorStr}
   • Furing: *${furingStr}*
   • Ukuran / Sizes: *${sizeBreakdown}*
   • Sablon: ${it.sablonType || '-'} | Bordir: ${it.embroideryType || '-'}${notesStr}`;
    }).join('\n\n');
  }

  const message = 
`*SURAT PERINTAH KERJA (SPK) - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${spk.vendorName}* (${spk.vendorType || 'Produksi'}) 👋

Berikut diterbitkan Surat Perintah Kerja (SPK) resmi dari SAVZ.OFC:

📋 *No. SPK:* ${spk.spkNo}
📦 *Project:* ${spk.projectName}
⏰ *Target Deadline:* ${spk.deadline}

👕 *RINCIAN SPESIFIKASI & UKURAN PESANAN:*
${itemsDetailText || '- Sesuai lampiran dokumen PDF'}

📝 *Instruksi Work Order:* ${spk.notes || 'Kerjakan presisi sesuai toleransi standar SAVZ.OFC.'}

📄 *Lihat / Download SPK Resmi:*
${shareLink}

Mohon segera diproses dan dikerjakan sesuai spesifikasi. Terima kasih!`;

  const res = await sendFonnteWA({
    target: vendorPhone,
    message,
    url: spk.pdfUrl,
    filename: `SPK_${spk.spkNo.replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`
  });

  if (!res.success && allowFallback && vendorPhone) {
    openWhatsAppFallback(vendorPhone, message);
  }

  return res;
};

export interface VendorDailyScheduleItem {
  spkNo: string;
  projectName: string;
  deadline: string;
  status: string;
  processBreakdown?: string;
  daysRemaining?: number;
  notes?: string;
}

/**
 * Extracts vendor daily schedule & sub-deadline matriks tasks from both SPKs and Projects
 */
export const getVendorDailyScheduleTasks = (
  vendorName: string,
  vendorType: string,
  spks: any[],
  projects: any[],
  kanbanStages: any[]
): VendorDailyScheduleItem[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const vendorNorm = (vendorName || '').trim().toLowerCase();
  const typeNorm = (vendorType || '').trim().toLowerCase();

  const isJahit = typeNorm.includes('jahit') || typeNorm.includes('konveksi');
  const isBordir = typeNorm.includes('bordir');
  const isSablon = typeNorm.includes('sablon');

  // Filter SPKs specifically assigned to this vendor
  const vendorSpks = (spks || []).filter(s =>
    (s.vendorName?.trim().toLowerCase() === vendorNorm || s.vendorType?.toLowerCase() === typeNorm) &&
    s.status !== 'Completed'
  );

  const itemsMap = new Map<string, {
    spkNo: string;
    projectName: string;
    deadline: string;
    status: string;
    processParts: string[];
    daysRemaining: number;
    notes: string;
  }>();

  // 1. Parse SPKs
  vendorSpks.forEach(s => {
    let daysRemaining = 99;
    if (s.deadline) {
      const dDate = new Date(s.deadline);
      dDate.setHours(0, 0, 0, 0);
      daysRemaining = Math.ceil((dDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }

    const key = s.spkNo || s.projectName;
    itemsMap.set(key, {
      spkNo: s.spkNo || 'SPK',
      projectName: s.projectName,
      deadline: s.deadline || 'Tanpa Deadline',
      status: s.status || 'Active',
      processParts: [],
      daysRemaining,
      notes: s.notes || ''
    });
  });

  // 2. Parse Projects & Master Schedule Sub-Deadlines
  (projects || []).forEach(proj => {
    if (proj.kanbanStageId === 'stage-done') return;

    const matchedSpk = vendorSpks.find(s => s.projectId === proj.id || s.projectName === proj.projectName);
    const isAssigned = !!matchedSpk;

    const stageDeadlines = proj.stageDeadlines || {};
    const relevantProcessParts: string[] = [];
    let minSubDays = 99;
    let minSubDeadlineStr = proj.deadline || '';

    (kanbanStages || []).forEach(stg => {
      const stgNameLower = (stg.name || '').toLowerCase();
      let matchesRole = false;

      if (isJahit && (stgNameLower.includes('potong') || stgNameLower.includes('jahit'))) {
        matchesRole = true;
      } else if (isBordir && stgNameLower.includes('bordir')) {
        matchesRole = true;
      } else if (isSablon && stgNameLower.includes('sablon')) {
        matchesRole = true;
      } else if (isAssigned) {
        matchesRole = true;
      }

      if (matchesRole && stageDeadlines[stg.id]) {
        const subStr = stageDeadlines[stg.id];
        const subDate = new Date(subStr);
        subDate.setHours(0, 0, 0, 0);
        const diff = Math.ceil((subDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (diff < minSubDays) {
          minSubDays = diff;
          minSubDeadlineStr = subStr;
        }

        relevantProcessParts.push(`${stg.name} [Target: ${subStr}]`);
      }
    });

    if (isAssigned || relevantProcessParts.length > 0) {
      const key = matchedSpk?.spkNo || proj.projectNo || proj.quotationNo || proj.projectName;
      const existing = itemsMap.get(key);

      const stageObj = (kanbanStages || []).find((s: any) => s.id === proj.kanbanStageId);
      const stageStatus = stageObj ? stageObj.name : 'In Production';

      let daysRemaining = existing ? existing.daysRemaining : 99;
      if (minSubDays < daysRemaining) {
        daysRemaining = minSubDays;
      }

      const finalDeadline = minSubDeadlineStr || proj.deadline || existing?.deadline || 'Tanpa Deadline';

      itemsMap.set(key, {
        spkNo: key,
        projectName: proj.projectName,
        deadline: finalDeadline,
        status: stageStatus,
        processParts: relevantProcessParts,
        daysRemaining: daysRemaining === 99 ? 0 : daysRemaining,
        notes: proj.notes || existing?.notes || ''
      });
    }
  });

  return Array.from(itemsMap.values()).map(item => ({
    spkNo: item.spkNo,
    projectName: item.projectName,
    deadline: item.deadline,
    status: item.status,
    processBreakdown: item.processParts.length > 0 ? item.processParts.join(' | ') : undefined,
    daysRemaining: item.daysRemaining,
    notes: item.notes
  }));
};

/**
 * Format Vendor Daily Schedule & H-1 Deadline Reminder Message
 */
export const formatVendorH1ReminderWAMessage = (
  vendorName: string,
  vendorType: string,
  activeSpks: VendorDailyScheduleItem[]
): string => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  if (!activeSpks || activeSpks.length === 0) {
    return `*DAILY SCHEDULE & SUB-DEADLINE REMINDER - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${vendorName}* (${vendorType}) 👋
Tanggal: ${dateStr}

Saat ini tidak ada SPK / antrian matriks pekerjaan berjalan untuk divisi Anda (${vendorType}).

Terima kasih atas kerja samanya! 🙏`;
  }

  const spkListText = activeSpks.map((spk, idx) => {
    let tag = '';
    if (spk.daysRemaining !== undefined) {
      if (spk.daysRemaining < 0) tag = ' ⚠️ *OVERDUE / TERLAMBAT*';
      else if (spk.daysRemaining === 0) tag = ' 🚨 *DEADLINE HARI INI!*';
      else if (spk.daysRemaining === 1) tag = ' ⏳ *DEADLINE BESOK (H-1)*';
      else tag = ` (${spk.daysRemaining} hari lagi)`;
    }

    const processInfo = spk.processBreakdown ? `\n   • Schedule Divisi: ${spk.processBreakdown}` : '';

    return `${idx + 1}. *${spk.projectName}* [${spk.spkNo}]${processInfo}
   • Target Deadline: ${spk.deadline}${tag}
   • Status Kanban: ${spk.status}
   • Catatan Instruksi: ${spk.notes || '-'}`;
  }).join('\n\n');

  return `*DAILY SCHEDULE & SUB-DEADLINE REMINDER (00:00 WIB) - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${vendorName}* (${vendorType}) 👋
Hari/Tgl: ${dateStr}

Berikut adalah ringkasan matriks jadwal & sub-deadline pekerjaan untuk divisi Anda (${vendorType}):

${spkListText}

-------------------------------------------
⚡ Mohon dipastikan proses pengerjaan (Potong / Jahit / Bordir / Sablon) berjalan tepat waktu & sesuai toleransi QC SAVZ.OFC.
Jika ada kendala bahan / teknis, mohon segera hubungi Admin Produksi.

Terima kasih atas dedikasi dan kerja samanya! 🙏`;
};

/**
 * Send Vendor Daily Schedule / H-1 Deadline WA
 */
export const sendVendorScheduleReminderWA = async (
  vendorName: string,
  vendorType: string,
  vendorPhone: string,
  activeSpks: VendorDailyScheduleItem[],
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const message = formatVendorH1ReminderWAMessage(vendorName, vendorType, activeSpks);

  const res = await sendFonnteWA({
    target: vendorPhone,
    message
  });

  if (!res.success && allowFallback && vendorPhone) {
    openWhatsAppFallback(vendorPhone, message);
  }

  return res;
};

/**
 * Runs automated broadcast for all vendors configured ON
 */
export const runAutomatedDailyVendorBroadcast = async (
  vendors: any[],
  spks: any[],
  projects: any[],
  kanbanStages: any[]
): Promise<Array<{ vendorName: string; status: 'SUCCESS' | 'SKIPPED' | 'FAILED'; message: string; spkCount: number }>> => {
  const settings = getFonnteSettings();
  if (!settings.autoVendorDailyReminder) return [];
  if (!settings.token?.trim()) return [];

  const logs: Array<{ vendorName: string; status: 'SUCCESS' | 'SKIPPED' | 'FAILED'; message: string; spkCount: number }> = [];

  for (const vendor of vendors) {
    const isVendorOn = vendor.autoNotificationEnabled !== false;
    if (!isVendorOn) {
      logs.push({
        vendorName: vendor.name,
        status: 'SKIPPED',
        message: 'Dilewati: Status Auto-WA vendor di-set OFF',
        spkCount: 0
      });
      continue;
    }

    const tasks = getVendorDailyScheduleTasks(vendor.name, vendor.type, spks, projects, kanbanStages);
    if (tasks.length === 0) {
      logs.push({
        vendorName: vendor.name,
        status: 'SKIPPED',
        message: 'Dilewati: Tidak ada jadwal sub-deadline aktif',
        spkCount: 0
      });
      continue;
    }

    try {
      const res = await sendVendorScheduleReminderWA(vendor.name, vendor.type, vendor.phone, tasks);
      if (res.success) {
        logs.push({
          vendorName: vendor.name,
          status: 'SUCCESS',
          message: `Terkirim WA Daily Schedule Fonnte (${tasks.length} item)`,
          spkCount: tasks.length
        });
      } else {
        logs.push({
          vendorName: vendor.name,
          status: 'FAILED',
          message: `Gagal: ${res.message}`,
          spkCount: tasks.length
        });
      }
    } catch (err: any) {
      logs.push({
        vendorName: vendor.name,
        status: 'FAILED',
        message: `Error: ${err?.message || 'Gagal koneksi WA'}`,
        spkCount: tasks.length
      });
    }
  }

  return logs;
};

